import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRouteGeometry } from './routeValidator.ts';
import type { Doorway, Obstacle, Vector3D } from '../../types/index.ts';

const WALL_OBS: Obstacle = {
  id: 'obs-wall',
  name: 'Brick Wall',
  type: 'wall',
  bounds: { minX: -1, maxX: 1, minZ: -4, maxZ: 4 },
  height: 3,
  elevation: 0,
  isTraversable: false,
};

test('validateRouteGeometry passes for clear safe corridor paths', () => {
  const safePath: Vector3D[] = [
    { x: -5, y: 0.1, z: 6 },
    { x: 0, y: 0.1, z: 6 },
    { x: 5, y: 0.1, z: 6 },
  ];

  const report = validateRouteGeometry(safePath, [WALL_OBS]);
  assert.equal(report.passed, true);
  assert.equal(report.wallCollisionsDetected, 0);
  assert.equal(report.corridorClearanceMet, true);
});

test('validateRouteGeometry detects segment intersections with obstacles', () => {
  // Line segment directly crossing through the wall at x = 0, z = 0
  const penetratingPath: Vector3D[] = [
    { x: -5, y: 0.1, z: 0 },
    { x: 5, y: 0.1, z: 0 },
  ];

  const report = validateRouteGeometry(penetratingPath, [WALL_OBS]);
  assert.equal(report.passed, false);
  assert.ok(report.wallCollisionsDetected > 0);
  assert.ok(report.notes.some((n) => n.includes('Brick Wall')));
});

test('validateRouteGeometry permits passage through open doorway thresholds', () => {
  const penetratingPath: Vector3D[] = [
    { x: -4, y: 0.1, z: 0 },
    { x: 4, y: 0.1, z: 0 },
  ];

  const door: Doorway = {
    id: 'door-1',
    name: 'Open Archway',
    position: { x: 0, y: 0, z: 0 },
    width: 2.0,
    connectsRooms: ['A', 'B'],
    isOpen: true,
  };

  const report = validateRouteGeometry(penetratingPath, [WALL_OBS], [door]);
  assert.equal(report.passed, true);
  assert.equal(report.wallCollisionsDetected, 0);
  assert.ok(report.traversedDoorways.includes('Open Archway'));
});

test('validateRouteGeometry detects out-of-bounds path samples', () => {
  const outOfBoundsPath: Vector3D[] = [
    { x: 0, y: 0.1, z: 0 },
    { x: 25, y: 0.1, z: 0 }, // Outside floor maxX = 16
  ];

  const report = validateRouteGeometry(outOfBoundsPath, [], [], { minX: -16, maxX: 16, minZ: -14, maxZ: 14 });
  assert.equal(report.passed, false);
  assert.equal(report.corridorClearanceMet, false);
  assert.ok(report.notes.some((n) => n.includes('exceeds active floor boundaries')));
});
