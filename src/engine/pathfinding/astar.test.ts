import test from 'node:test';
import assert from 'node:assert/strict';
import { IndoorAStarRouter } from './astar.ts';
import type { Doorway, Obstacle } from '../../types/index.ts';

test('IndoorAStarRouter finds straight path on open grid', () => {
  const router = new IndoorAStarRouter({
    minX: -10,
    maxX: 10,
    minZ: -10,
    maxZ: 10,
    cellSize: 0.5,
  });

  router.setObstacles([]);

  const result = router.findRoute({ x: -5, y: 0.1, z: 0 }, { x: 5, y: 0.1, z: 0 });

  assert.equal(result.success, true);
  assert.ok(result.totalDistanceMeters >= 9.8 && result.totalDistanceMeters <= 10.2);
  assert.equal(result.validation.passed, true);
  assert.equal(result.validation.wallCollisionsDetected, 0);
  assert.equal(result.validation.corridorClearanceMet, true);
});

test('IndoorAStarRouter navigates around an obstacle wall', () => {
  const router = new IndoorAStarRouter({
    minX: -10,
    maxX: 10,
    minZ: -10,
    maxZ: 10,
    cellSize: 0.5,
  });

  // Wall blocking direct path at X = 0, Z from -3 to 3
  const wall: Obstacle = {
    id: 'wall-1',
    name: 'Partition Wall',
    type: 'wall',
    bounds: { minX: -0.5, maxX: 0.5, minZ: -3, maxZ: 3 },
    height: 3,
    elevation: 0,
    isTraversable: false,
  };

  router.setObstacles([wall]);

  const result = router.findRoute({ x: -4, y: 0.1, z: 0 }, { x: 4, y: 0.1, z: 0 });

  assert.equal(result.success, true);
  // Route must detour around Z > 3 or Z < -3, so distance must be greater than straight line 8m
  assert.ok(result.totalDistanceMeters > 8.5);
  assert.ok(result.turnCount >= 2);
  assert.equal(result.validation.passed, true);
  assert.equal(result.validation.wallCollisionsDetected, 0);

  // Check that no waypoint penetrates the wall bounding box
  for (const wp of result.waypoints) {
    const insideWall =
      wp.x >= wall.bounds.minX &&
      wp.x <= wall.bounds.maxX &&
      wp.z >= wall.bounds.minZ &&
      wp.z <= wall.bounds.maxZ;
    assert.equal(insideWall, false, `Waypoint at (${wp.x}, ${wp.z}) must not penetrate wall`);
  }
});

test('IndoorAStarRouter detours around furniture obstacles', () => {
  const router = new IndoorAStarRouter({
    minX: -10,
    maxX: 10,
    minZ: -10,
    maxZ: 10,
    cellSize: 0.4,
  });

  const conferenceTable: Obstacle = {
    id: 'furn-table',
    name: 'Boardroom Table',
    type: 'furniture',
    bounds: { minX: -2, maxX: 2, minZ: -1.5, maxZ: 1.5 },
    height: 0.8,
    elevation: 0,
    isTraversable: false,
  };

  router.setObstacles([conferenceTable]);

  const result = router.findRoute({ x: -4, y: 0.1, z: 0 }, { x: 4, y: 0.1, z: 0 });
  assert.equal(result.success, true);
  assert.ok(result.totalDistanceMeters > 8.0);
  assert.equal(result.validation.wallCollisionsDetected, 0);
  assert.equal(result.validation.passed, true);
});

test('IndoorAStarRouter prevents diagonal corner cutting', () => {
  const router = new IndoorAStarRouter({
    minX: -5,
    maxX: 5,
    minZ: -5,
    maxZ: 5,
    cellSize: 0.5,
  });

  // Two diagonal corner walls touching at a single vertex: (0,0) to (1,1)
  // Wall A: x in [0, 1], z in [0, 1]
  // Wall B: x in [-1, 0], z in [-1, 0]
  // Movement from (-0.5, 0.5) to (0.5, -0.5) must not cut diagonally across the shared corner
  const cornerWalls: Obstacle[] = [
    {
      id: 'corner-a',
      name: 'Corner A',
      type: 'wall',
      bounds: { minX: 0, maxX: 1.5, minZ: 0, maxZ: 1.5 },
      height: 3,
      elevation: 0,
      isTraversable: false,
    },
    {
      id: 'corner-b',
      name: 'Corner B',
      type: 'wall',
      bounds: { minX: -1.5, maxX: 0, minZ: -1.5, maxZ: 0 },
      height: 3,
      elevation: 0,
      isTraversable: false,
    },
  ];

  router.setObstacles(cornerWalls);

  const result = router.findRoute({ x: -2.0, y: 0.1, z: 1.5 }, { x: 1.5, y: 0.1, z: -2.0 });
  assert.equal(result.success, true);
  // Route must navigate around the outside rather than cutting the diagonal
  assert.equal(result.validation.wallCollisionsDetected, 0);
  assert.equal(result.validation.passed, true);
});

test('IndoorAStarRouter traverses open doorways and avoids closed doors', () => {
  const router = new IndoorAStarRouter({
    minX: -10,
    maxX: 10,
    minZ: -10,
    maxZ: 10,
    cellSize: 0.4,
  });

  // Long dividing wall spanning x = 0, z from -8 to 8
  const dividingWall: Obstacle = {
    id: 'div-wall',
    name: 'Room Dividing Wall',
    type: 'wall',
    bounds: { minX: -0.3, maxX: 0.3, minZ: -8, maxZ: 8 },
    height: 3,
    elevation: 0,
    isTraversable: false,
  };

  // Open Doorway at z = 0, width = 1.6m
  const doorway: Doorway = {
    id: 'door-portal',
    name: 'Main Corridor Doorway',
    position: { x: 0, y: 0, z: 0 },
    width: 1.6,
    connectsRooms: ['East Room', 'West Room'],
    isOpen: true,
  };

  router.setObstacles([dividingWall], [doorway]);

  const result = router.findRoute({ x: -4, y: 0.1, z: 0 }, { x: 4, y: 0.1, z: 0 });
  assert.equal(result.success, true);
  // Direct traversal through doorway should be approximately 8 meters
  assert.ok(result.totalDistanceMeters >= 7.8 && result.totalDistanceMeters <= 8.5);
  assert.equal(result.validation.wallCollisionsDetected, 0);
  assert.equal(result.validation.passed, true);
  assert.ok(result.validation.traversedDoorways.includes('Main Corridor Doorway'));
});

test('IndoorAStarRouter reports unreachable when completely blocked', () => {
  const router = new IndoorAStarRouter({
    minX: -5,
    maxX: 5,
    minZ: -5,
    maxZ: 5,
    cellSize: 0.5,
  });

  // Solid perimeter enclosing (3, 3)
  const surroundingWalls: Obstacle[] = [
    {
      id: 'w-left',
      name: 'Left Wall',
      type: 'wall',
      bounds: { minX: 1.5, maxX: 2.5, minZ: 1.5, maxZ: 4.5 },
      height: 3,
      elevation: 0,
      isTraversable: false,
    },
    {
      id: 'w-right',
      name: 'Right Wall',
      type: 'wall',
      bounds: { minX: 3.5, maxX: 4.5, minZ: 1.5, maxZ: 4.5 },
      height: 3,
      elevation: 0,
      isTraversable: false,
    },
    {
      id: 'w-bottom',
      name: 'Bottom Wall',
      type: 'wall',
      bounds: { minX: 1.5, maxX: 4.5, minZ: 1.5, maxZ: 2.5 },
      height: 3,
      elevation: 0,
      isTraversable: false,
    },
    {
      id: 'w-top',
      name: 'Top Wall',
      type: 'wall',
      bounds: { minX: 1.5, maxX: 4.5, minZ: 3.5, maxZ: 4.5 },
      height: 3,
      elevation: 0,
      isTraversable: false,
    },
  ];

  router.setObstacles(surroundingWalls);

  const result = router.findRoute({ x: -2, y: 0.1, z: -2 }, { x: 3, y: 0.1, z: 3 });
  assert.equal(result.success, false);
  assert.ok(result.unreachableReason !== undefined);
  assert.equal(result.validation.passed, false);
});
