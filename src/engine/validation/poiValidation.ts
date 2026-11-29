import type { BoundingBox2D, Obstacle, POI, POICategory } from '../../types/index.ts';
import { isPositionBlocked } from '../collision/gridCollision.ts';

export const VALID_POI_CATEGORIES: POICategory[] = [
  'reception',
  'workspace',
  'meeting',
  'conference',
  'lab',
  'infrastructure',
  'pantry',
  'restroom',
  'emergency',
  'transit',
  'custom',
];

export const DEFAULT_FLOOR_BOUNDS: BoundingBox2D = {
  minX: -16.0,
  maxX: 16.0,
  minZ: -14.0,
  maxZ: 14.0,
};

export interface POIValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  sanitized?: POI;
}

export interface POIBatchValidationResult {
  validPois: POI[];
  errors: string[];
  rejectedCount: number;
}

/**
 * Validates a single POI record against domain constraints:
 * - Stable, non-empty unique ID
 * - Valid non-empty string name
 * - Supported category
 * - Finite 3D coordinates within active floor boundaries
 * - Integer floor identifier (e.g. 1, 2, 3)
 * - Obstacle collision check (warns if inside a wall/furniture)
 */
export function validatePOI(
  raw: unknown,
  existingPois: POI[] = [],
  floorBounds: BoundingBox2D = DEFAULT_FLOOR_BOUNDS,
  obstacles: Obstacle[] = []
): POIValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['POI record must be a non-null object.'], warnings };
  }

  const p = raw as Record<string, unknown>;

  // 1. ID check
  if (!p.id || typeof p.id !== 'string' || p.id.trim().length === 0) {
    errors.push('POI ID is required and must be a non-empty string.');
  } else {
    const isDuplicate = existingPois.some((existing) => existing.id === p.id);
    if (isDuplicate) {
      errors.push(`Duplicate POI ID: "${p.id}" already exists.`);
    }
  }

  // 2. Name check
  if (!p.name || typeof p.name !== 'string' || p.name.trim().length === 0) {
    errors.push('POI name is required and must be a non-empty string.');
  }

  // 3. Category check
  if (!p.category || typeof p.category !== 'string' || !VALID_POI_CATEGORIES.includes(p.category as POICategory)) {
    errors.push(`Invalid category "${p.category}". Must be one of: ${VALID_POI_CATEGORIES.join(', ')}.`);
  }

  // 4. Floor check
  let floor = Number(p.floor);
  if (!Number.isInteger(floor) || floor < 1 || floor > 10) {
    errors.push(`Floor must be a positive integer (received: ${p.floor}).`);
    floor = 3;
  }

  // 5. Position check
  if (!p.position || typeof p.position !== 'object') {
    errors.push('POI position object with {x, y, z} coordinates is required.');
  } else {
    const pos = p.position as Record<string, unknown>;
    const x = Number(pos.x);
    const y = Number(pos.y ?? 0.1);
    const z = Number(pos.z);

    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      errors.push(`Coordinates must be finite numbers (received: x=${pos.x}, y=${pos.y}, z=${pos.z}).`);
    } else {
      // Check floor bounds
      if (x < floorBounds.minX || x > floorBounds.maxX || z < floorBounds.minZ || z > floorBounds.maxZ) {
        errors.push(
          `Coordinates (${x}, ${z}) are outside active floor boundaries [${floorBounds.minX}..${floorBounds.maxX}, ${floorBounds.minZ}..${floorBounds.maxZ}].`
        );
      }

      // Check collision with physical obstacles
      if (obstacles.length > 0) {
        const { blocked, collidingObstacle } = isPositionBlocked(x, z, obstacles, 0.2);
        if (blocked && collidingObstacle) {
          warnings.push(
            `POI position (${x}, ${z}) intersects physical obstacle "${collidingObstacle.name}" (${collidingObstacle.type}). Pathfinding may require entry threshold snapping.`
          );
        }
      }
    }
  }

  // 6. Optional collections normalization
  const tags: string[] = Array.isArray(p.tags)
    ? p.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
    : [];

  const aliases: string[] = Array.isArray(p.aliases)
    ? p.aliases.map((a) => String(a).trim()).filter(Boolean)
    : [];

  const roomCode: string | undefined = typeof p.roomCode === 'string' && p.roomCode.trim()
    ? p.roomCode.trim().toUpperCase()
    : undefined;

  const description: string = typeof p.description === 'string' && p.description.trim()
    ? p.description.trim()
    : 'Designated indoor point of interest.';

  const source: POI['source'] =
    p.source === 'cad_import' || p.source === 'cv_detection' || p.source === 'demo_seed'
      ? p.source
      : 'manual_pin';

  const accessible: boolean = typeof p.accessible === 'boolean' ? p.accessible : true;

  const occupancyStatus: POI['occupancyStatus'] =
    p.occupancyStatus === 'available' ||
    p.occupancyStatus === 'in_use' ||
    p.occupancyStatus === 'reserved'
      ? p.occupancyStatus
      : 'available';

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  const pos = p.position as { x: number; y?: number; z: number };
  const sanitized: POI = {
    id: String(p.id).trim(),
    name: String(p.name).trim(),
    category: p.category as POICategory,
    description,
    position: {
      x: Number(pos.x),
      y: Number(pos.y ?? 0.1),
      z: Number(pos.z),
    },
    floor,
    roomCode,
    source,
    tags,
    aliases,
    accessible,
    occupancyStatus,
  };

  return { valid: true, errors: [], warnings, sanitized };
}

/**
 * Validates a batch array of POIs (e.g. from JSON file import).
 * Deduplicates by ID, skips invalid entries, and returns detailed diagnostic reports.
 */
export function validatePOIList(
  data: unknown,
  existingPois: POI[] = [],
  floorBounds: BoundingBox2D = DEFAULT_FLOOR_BOUNDS
): POIBatchValidationResult {
  if (!Array.isArray(data)) {
    return {
      validPois: [],
      errors: ['Import payload must be a JSON array of POI objects.'],
      rejectedCount: 0,
    };
  }

  const validPois: POI[] = [];
  const errors: string[] = [];
  const seenIds = new Set<string>(existingPois.map((p) => p.id));
  let rejectedCount = 0;

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    // Check for ID uniqueness within current batch
    if (item && typeof item === 'object' && 'id' in item) {
      const id = String((item as { id: unknown }).id);
      if (seenIds.has(id)) {
        errors.push(`Item #${i + 1} (${(item as { name?: string }).name || id}): Skipped duplicate ID "${id}".`);
        rejectedCount++;
        continue;
      }
    }

    const result = validatePOI(item, [], floorBounds);
    if (result.valid && result.sanitized) {
      validPois.push(result.sanitized);
      seenIds.add(result.sanitized.id);
    } else {
      rejectedCount++;
      const name = item && typeof item === 'object' && 'name' in item ? String((item as { name: unknown }).name) : `#${i + 1}`;
      errors.push(`Item ${name}: ${result.errors.join('; ')}`);
    }
  }

  return { validPois, errors, rejectedCount };
}
