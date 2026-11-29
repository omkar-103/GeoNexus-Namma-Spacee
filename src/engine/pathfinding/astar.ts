import type { BoundingBox2D, Doorway, Obstacle, PathStep, RouteResult, Vector3D } from '../../types/index.ts';
import { hasLineOfSight, isPositionBlocked } from '../collision/gridCollision.ts';
import { validateRouteGeometry } from '../validation/routeValidator.ts';

export interface GridConfig {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cellSize: number; // e.g. 0.4 meters
}

export class IndoorAStarRouter {
  private config: GridConfig;
  private width: number;
  private height: number;
  private occupancyGrid: Uint8Array; // 0 = walkable, 1 = blocked
  private obstacles: Obstacle[] = [];
  private doorways: Doorway[] = [];

  constructor(config: GridConfig) {
    this.config = config;
    this.width = Math.ceil((config.maxX - config.minX) / config.cellSize);
    this.height = Math.ceil((config.maxZ - config.minZ) / config.cellSize);
    this.occupancyGrid = new Uint8Array(this.width * this.height);
  }

  public setObstacles(
    obstacles: Obstacle[],
    doorways: Doorway[] = []
  ) {
    this.obstacles = obstacles;
    this.doorways = doorways;
    this.occupancyGrid.fill(0);

    // 1. Rasterize obstacles into occupancy grid with standard clearance
    for (let gz = 0; gz < this.height; gz++) {
      for (let gx = 0; gx < this.width; gx++) {
        const worldPos = this.gridToWorld(gx, gz);
        const { blocked } = isPositionBlocked(worldPos.x, worldPos.z, obstacles, 0.35);
        if (blocked) {
          this.occupancyGrid[gz * this.width + gx] = 1;
        }
      }
    }

    // 2. Carve open doorways so paths can freely navigate through doors
    for (const door of doorways) {
      if (door.isOpen) {
        const center = this.worldToGrid(door.position.x, door.position.z);
        // Constrain carving strictly to doorway width aperture (half-width radius)
        const radiusCells = Math.max(1, Math.ceil((door.width * 0.5) / this.config.cellSize));
        for (let dz = -radiusCells; dz <= radiusCells; dz++) {
          for (let dx = -radiusCells; dx <= radiusCells; dx++) {
            const gx = center.gx + dx;
            const gz = center.gz + dz;
            if (this.isInBounds(gx, gz)) {
              this.occupancyGrid[gz * this.width + gx] = 0;
            }
          }
        }
      }
    }
  }

  public worldToGrid(x: number, z: number): { gx: number; gz: number } {
    const gx = Math.floor((x - this.config.minX) / this.config.cellSize);
    const gz = Math.floor((z - this.config.minZ) / this.config.cellSize);
    return {
      gx: Math.max(0, Math.min(this.width - 1, gx)),
      gz: Math.max(0, Math.min(this.height - 1, gz)),
    };
  }

  public gridToWorld(gx: number, gz: number): { x: number; z: number } {
    return {
      x: this.config.minX + (gx + 0.5) * this.config.cellSize,
      z: this.config.minZ + (gz + 0.5) * this.config.cellSize,
    };
  }

  public isInBounds(gx: number, gz: number): boolean {
    return gx >= 0 && gx < this.width && gz >= 0 && gz < this.height;
  }

  public isCellBlocked(gx: number, gz: number): boolean {
    if (!this.isInBounds(gx, gz)) return true;
    return this.occupancyGrid[gz * this.width + gx] === 1;
  }

  /**
   * Finds the nearest walkable cell within a search radius.
   * Includes line-of-sight verification to prevent snapping across solid walls into adjacent rooms.
   */
  public findNearestWalkable(gx: number, gz: number, maxRadius = 3): { gx: number; gz: number } | null {
    if (!this.isCellBlocked(gx, gz)) return { gx, gz };

    const centerWorld = this.gridToWorld(gx, gz);
    let bestDist = Infinity;
    let bestCell: { gx: number; gz: number } | null = null;

    // Search outward rings
    for (let r = 1; r <= maxRadius; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) === r || Math.abs(dz) === r) {
            const nx = gx + dx;
            const nz = gz + dz;
            if (this.isInBounds(nx, nz) && !this.isCellBlocked(nx, nz)) {
              const candidateWorld = this.gridToWorld(nx, nz);
              // Line-of-sight check prevents snapping through walls into different rooms
              if (hasLineOfSight(centerWorld, candidateWorld, this.obstacles, 0.05)) {
                const d = dx * dx + dz * dz;
                if (d < bestDist) {
                  bestDist = d;
                  bestCell = { gx: nx, gz: nz };
                }
              }
            }
          }
        }
      }
      if (bestCell) return bestCell;
    }

    // Secondary fallback: return closest unblocked cell if line of sight is obstructed
    for (let r = 1; r <= maxRadius; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = gx + dx;
          const nz = gz + dz;
          if (this.isInBounds(nx, nz) && !this.isCellBlocked(nx, nz)) {
            return { gx: nx, gz: nz };
          }
        }
      }
    }
    return null;
  }

  /**
   * Computes A* obstacle-aware path
   */
  public findRoute(start: Vector3D, end: Vector3D): RouteResult {
    const startGrid = this.worldToGrid(start.x, start.z);
    const endGrid = this.worldToGrid(end.x, end.z);

    const walkableStart = this.findNearestWalkable(startGrid.gx, startGrid.gz);
    const walkableEnd = this.findNearestWalkable(endGrid.gx, endGrid.gz);

    if (!walkableStart) {
      return {
        success: false,
        path: [],
        totalDistanceMeters: 0,
        estimatedDurationSeconds: 0,
        turnCount: 0,
        steps: [],
        waypoints: [],
        nodesEvaluated: 0,
        gridCellsChecked: 0,
        algorithm: 'A* Grid',
        validation: {
          passed: false,
          wallCollisionsDetected: 1,
          corridorClearanceMet: false,
          traversedDoorways: [],
          isOptimalCost: false,
          notes: ['Start location is completely enclosed inside an impassable obstacle or outside boundary.'],
        },
        unreachableReason: 'Start point is trapped in an impassable obstacle.',
      };
    }

    if (!walkableEnd) {
      return {
        success: false,
        path: [],
        totalDistanceMeters: 0,
        estimatedDurationSeconds: 0,
        turnCount: 0,
        steps: [],
        waypoints: [],
        nodesEvaluated: 0,
        gridCellsChecked: 0,
        algorithm: 'A* Grid',
        validation: {
          passed: false,
          wallCollisionsDetected: 1,
          corridorClearanceMet: false,
          traversedDoorways: [],
          isOptimalCost: false,
          notes: ['Destination is completely enclosed or blocked by closed doors/walls.'],
        },
        unreachableReason: 'Destination is unreachable due to closed barriers or impassable boundaries.',
      };
    }

    // Min-heap or sorted priority queue simulation for A*
    const startIndex = walkableStart.gz * this.width + walkableStart.gx;
    const targetIndex = walkableEnd.gz * this.width + walkableEnd.gx;

    const gScore = new Float32Array(this.width * this.height).fill(Infinity);
    const fScore = new Float32Array(this.width * this.height).fill(Infinity);
    const cameFrom = new Int32Array(this.width * this.height).fill(-1);
    const closedSet = new Uint8Array(this.width * this.height);

    gScore[startIndex] = 0;
    fScore[startIndex] = this.heuristic(walkableStart.gx, walkableStart.gz, walkableEnd.gx, walkableEnd.gz);

    // Simple open list
    const openSet: number[] = [startIndex];
    let nodesEvaluated = 0;

    // Movement vectors: 8 directions
    const SQRT2 = Math.SQRT2;
    const neighbors = [
      { dx: 1, dz: 0, cost: 1.0 },
      { dx: -1, dz: 0, cost: 1.0 },
      { dx: 0, dz: 1, cost: 1.0 },
      { dx: 0, dz: -1, cost: 1.0 },
      { dx: 1, dz: 1, cost: SQRT2 },
      { dx: -1, dz: 1, cost: SQRT2 },
      { dx: 1, dz: -1, cost: SQRT2 },
      { dx: -1, dz: -1, cost: SQRT2 },
    ];

    let foundTarget = false;

    while (openSet.length > 0) {
      // Find lowest fScore
      let bestIndex = 0;
      let lowestF = fScore[openSet[0]];
      for (let i = 1; i < openSet.length; i++) {
        if (fScore[openSet[i]] < lowestF) {
          lowestF = fScore[openSet[i]];
          bestIndex = i;
        }
      }

      const current = openSet.splice(bestIndex, 1)[0];
      nodesEvaluated++;

      if (current === targetIndex) {
        foundTarget = true;
        break;
      }

      closedSet[current] = 1;
      const curX = current % this.width;
      const curZ = Math.floor(current / this.width);

      for (const { dx, dz, cost } of neighbors) {
        const nx = curX + dx;
        const nz = curZ + dz;

        if (!this.isInBounds(nx, nz)) continue;
        const neighborIdx = nz * this.width + nx;

        if (closedSet[neighborIdx] || this.occupancyGrid[neighborIdx] === 1) continue;

        // Prevent corner cutting across two adjacent diagonal walls
        if (dx !== 0 && dz !== 0) {
          if (
            this.occupancyGrid[curZ * this.width + nx] === 1 ||
            this.occupancyGrid[nz * this.width + curX] === 1
          ) {
            continue;
          }
        }

        const tentativeG = gScore[current] + cost * this.config.cellSize;
        if (tentativeG < gScore[neighborIdx]) {
          cameFrom[neighborIdx] = current;
          gScore[neighborIdx] = tentativeG;
          fScore[neighborIdx] = tentativeG + this.heuristic(nx, nz, walkableEnd.gx, walkableEnd.gz) * this.config.cellSize;

          if (!openSet.includes(neighborIdx)) {
            openSet.push(neighborIdx);
          }
        }
      }
    }

    if (!foundTarget) {
      return {
        success: false,
        path: [],
        totalDistanceMeters: 0,
        estimatedDurationSeconds: 0,
        turnCount: 0,
        steps: [],
        waypoints: [],
        nodesEvaluated,
        gridCellsChecked: nodesEvaluated,
        algorithm: 'A* Grid',
        validation: {
          passed: false,
          wallCollisionsDetected: 1,
          corridorClearanceMet: false,
          traversedDoorways: [],
          isOptimalCost: false,
          notes: ['No continuous walkable corridor exists between start and destination.'],
        },
        unreachableReason: 'No clear path exists. Destination is partitioned off by architectural walls or locked barriers.',
      };
    }

    // Reconstruct raw grid path
    const rawPath: Vector3D[] = [];
    let curr = targetIndex;
    while (curr !== -1) {
      const cx = curr % this.width;
      const cz = Math.floor(curr / this.width);
      const w = this.gridToWorld(cx, cz);
      rawPath.push({ x: w.x, y: 0.1, z: w.z });
      curr = cameFrom[curr];
    }
    rawPath.reverse();

    // Safe Endpoint Anchoring:
    // Only connect directly to raw start/end if start/end is NOT blocked by an obstacle
    const startBlocked = isPositionBlocked(start.x, start.z, this.obstacles, 0.25).blocked;
    if (!startBlocked) {
      rawPath[0] = { x: start.x, y: 0.1, z: start.z };
    }

    const endBlocked = isPositionBlocked(end.x, end.z, this.obstacles, 0.25).blocked;
    if (!endBlocked) {
      rawPath[rawPath.length - 1] = { x: end.x, y: 0.1, z: end.z };
    }

    // String-pulling / Raycast path smoothing
    const smoothedPath = this.smoothPath(rawPath);

    // Compute metrics
    let totalDistance = 0;
    for (let i = 0; i < smoothedPath.length - 1; i++) {
      const dx = smoothedPath[i + 1].x - smoothedPath[i].x;
      const dz = smoothedPath[i + 1].z - smoothedPath[i].z;
      totalDistance += Math.sqrt(dx * dx + dz * dz);
    }

    const WALKING_SPEED_MPS = 1.3; // Standard average indoor walking pace
    const estimatedDuration = Math.round(totalDistance / WALKING_SPEED_MPS);

    // Generate turn-by-turn guidance and turns count
    const { steps, turnCount } = this.generateSteps(smoothedPath);

    // Run Independent Geometric Route Validation
    const validationReport = validateRouteGeometry(
      smoothedPath,
      this.obstacles,
      this.doorways,
      { minX: this.config.minX, maxX: this.config.maxX, minZ: this.config.minZ, maxZ: this.config.maxZ },
      0.35
    );

    validationReport.notes.unshift(
      `A* evaluated ${nodesEvaluated} spatial grid cells (resolution ${this.config.cellSize}m).`,
      `Smoothed path from ${rawPath.length} grid samples to ${smoothedPath.length} waypoints.`
    );

    return {
      success: true,
      path: smoothedPath,
      totalDistanceMeters: Math.round(totalDistance * 10) / 10,
      estimatedDurationSeconds: estimatedDuration,
      turnCount,
      steps,
      waypoints: smoothedPath,
      nodesEvaluated,
      gridCellsChecked: nodesEvaluated,
      algorithm: 'A* Grid',
      validation: validationReport,
    };
  }

  private heuristic(x1: number, z1: number, x2: number, z2: number): number {
    // Octile distance heuristic
    const dx = Math.abs(x1 - x2);
    const dz = Math.abs(z1 - z2);
    const F = Math.SQRT2 - 1;
    return dx < dz ? F * dx + dz : F * dz + dx;
  }

  /**
   * Line-of-sight raycast string-pulling algorithm.
   * Cross-checks both obstacle bounding boxes AND occupancy grid cells along each chord.
   */
  private smoothPath(path: Vector3D[]): Vector3D[] {
    if (path.length <= 2) return path;

    const result: Vector3D[] = [path[0]];
    let currentIdx = 0;

    while (currentIdx < path.length - 1) {
      let farthestVisible = currentIdx + 1;

      // Greedily look ahead for the farthest node with clear line of sight
      for (let nextIdx = path.length - 1; nextIdx > currentIdx + 1; nextIdx--) {
        const p1 = path[currentIdx];
        const p2 = path[nextIdx];

        // 1. Line of sight check against obstacle bounding boxes
        if (hasLineOfSight(p1, p2, this.obstacles, 0.25)) {
          // 2. Line of sight check against grid occupancy cells
          if (this.isLineWalkableOnGrid(p1.x, p1.z, p2.x, p2.z)) {
            farthestVisible = nextIdx;
            break;
          }
        }
      }

      result.push(path[farthestVisible]);
      currentIdx = farthestVisible;
    }

    return result;
  }

  /**
   * Samples a line segment on the occupancy grid to guarantee no blocked cell is cut
   */
  private isLineWalkableOnGrid(x1: number, z1: number, x2: number, z2: number): boolean {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(3, Math.ceil(dist / (this.config.cellSize * 0.5)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      const g = this.worldToGrid(x, z);
      if (this.isCellBlocked(g.gx, g.gz)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Generates readable turn-by-turn navigation instructions
   */
  private generateSteps(path: Vector3D[]): { steps: PathStep[]; turnCount: number } {
    const steps: PathStep[] = [];
    if (path.length < 2) return { steps, turnCount: 0 };

    let turnCount = 0;

    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];
      const dx = p2.x - p1.x;
      const dz = p2.z - p1.z;
      const dist = Math.round(Math.sqrt(dx * dx + dz * dz) * 10) / 10;

      let direction: PathStep['direction'] = 'straight';
      let instruction = `Proceed straight for ${dist}m`;

      if (i === 0) {
        instruction = `Head towards corridor for ${dist}m`;
      } else {
        const p0 = path[i - 1];
        const v1x = p1.x - p0.x;
        const v1z = p1.z - p0.z;
        const v2x = p2.x - p1.x;
        const v2z = p2.z - p1.z;

        // Angle between incoming and outgoing vector
        const angle1 = Math.atan2(v1z, v1x);
        const angle2 = Math.atan2(v2z, v2x);
        let diff = angle2 - angle1;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;

        const deg = (diff * 180) / Math.PI;

        if (Math.abs(deg) > 20) {
          turnCount++;
          if (deg > 60) {
            direction = 'turn_right';
            instruction = `Turn right and continue ${dist}m`;
          } else if (deg > 20) {
            direction = 'slight_right';
            instruction = `Bear slightly right for ${dist}m`;
          } else if (deg < -60) {
            direction = 'turn_left';
            instruction = `Turn left and continue ${dist}m`;
          } else {
            direction = 'slight_left';
            instruction = `Bear slightly left for ${dist}m`;
          }
        }
      }

      if (i === path.length - 2) {
        instruction += ` to reach your destination`;
      }

      steps.push({
        instruction,
        direction,
        distanceMeters: dist,
        startPoint: p1,
        endPoint: p2,
      });
    }

    return { steps, turnCount };
  }
}
