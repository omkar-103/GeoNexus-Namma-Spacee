import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePOI, validatePOIList } from './poiValidation.ts';
import type { Obstacle, POI } from '../../types/index.ts';

const SAMPLE_OBSTACLES: Obstacle[] = [
  {
    id: 'wall-1',
    name: 'North Boundary Wall',
    type: 'wall',
    bounds: { minX: -15, maxX: 15, minZ: 10, maxZ: 11 },
    height: 3,
    elevation: 0,
    isTraversable: false,
  },
];

test('validatePOI accepts valid POI within floor boundaries', () => {
  const raw = {
    id: 'poi-test-valid',
    name: 'Research Lab',
    category: 'lab',
    description: 'Hardware experimentation bench',
    position: { x: 5, y: 0.1, z: 2 },
    floor: 3,
    roomCode: 'LAB-301',
    tags: ['electronics', 'hardware'],
    aliases: ['Makerspace'],
    accessible: true,
  };

  const result = validatePOI(raw, [], { minX: -16, maxX: 16, minZ: -14, maxZ: 14 }, SAMPLE_OBSTACLES);
  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.ok(result.sanitized !== undefined);
  assert.equal(result.sanitized.id, 'poi-test-valid');
  assert.equal(result.sanitized.floor, 3);
  assert.equal(result.sanitized.roomCode, 'LAB-301');
});

test('validatePOI rejects invalid/non-finite coordinates and out-of-bounds positions', () => {
  // NaN coordinates
  const nanPoi = {
    id: 'poi-nan',
    name: 'Corrupt Point',
    category: 'meeting',
    position: { x: NaN, y: 0.1, z: 5 },
    floor: 3,
  };
  const nanResult = validatePOI(nanPoi);
  assert.equal(nanResult.valid, false);
  assert.ok(nanResult.errors.some((e) => e.includes('finite numbers')));

  // Out of bounds coordinates (e.g. x = 99m)
  const oobPoi = {
    id: 'poi-oob',
    name: 'Outside Space',
    category: 'meeting',
    position: { x: 99, y: 0.1, z: 5 },
    floor: 3,
  };
  const oobResult = validatePOI(oobPoi);
  assert.equal(oobResult.valid, false);
  assert.ok(oobResult.errors.some((e) => e.includes('outside active floor boundaries')));
});

test('validatePOI rejects duplicate ID and unsupported category', () => {
  const existing: POI[] = [
    {
      id: 'poi-duplicate',
      name: 'Existing Conference',
      category: 'conference',
      description: 'Room',
      position: { x: 0, y: 0.1, z: 0 },
      floor: 1,
      source: 'demo_seed',
      tags: [],
      accessible: true,
    },
  ];

  const dupPoi = {
    id: 'poi-duplicate',
    name: 'New Room Same ID',
    category: 'invalid_category_xyz',
    position: { x: 2, y: 0.1, z: 2 },
    floor: 1,
  };

  const result = validatePOI(dupPoi, existing);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('Duplicate POI ID')));
  assert.ok(result.errors.some((e) => e.includes('Invalid category')));
});

test('validatePOI warns when placed inside a physical obstacle', () => {
  const wallBlockedPoi = {
    id: 'poi-inside-wall',
    name: 'Trapped Desk',
    category: 'workspace',
    position: { x: 0, y: 0.1, z: 10.5 }, // Inside SAMPLE_OBSTACLES wall at z in [10..11]
    floor: 3,
  };

  const result = validatePOI(wallBlockedPoi, [], { minX: -16, maxX: 16, minZ: -14, maxZ: 14 }, SAMPLE_OBSTACLES);
  assert.equal(result.valid, true); // Still parsed but raises warning
  assert.ok(result.warnings.length > 0);
  assert.ok(result.warnings[0].includes('intersects physical obstacle'));
});

test('validatePOIList correctly parses and sanitizes batch imports', () => {
  const batch = [
    {
      id: 'batch-1',
      name: 'Valid Suite',
      category: 'conference',
      position: { x: -4, y: 0.1, z: 3 },
      floor: 2,
    },
    {
      id: 'batch-corrupt',
      name: 'Broken',
      category: 'lab',
      position: { x: Infinity, y: 0.1, z: 0 },
      floor: 2,
    },
    {
      id: 'batch-1', // Duplicate ID within batch
      name: 'Duplicate Suite',
      category: 'conference',
      position: { x: 4, y: 0.1, z: 3 },
      floor: 2,
    },
  ];

  const result = validatePOIList(batch);
  assert.equal(result.validPois.length, 1);
  assert.equal(result.rejectedCount, 2);
  assert.equal(result.validPois[0].id, 'batch-1');
});
