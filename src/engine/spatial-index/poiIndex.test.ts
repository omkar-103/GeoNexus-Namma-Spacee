import test from 'node:test';
import assert from 'node:assert/strict';
import { searchPOIs } from './poiIndex.ts';
import type { POI } from '../../types/index.ts';

const SAMPLE_POIS: POI[] = [
  {
    id: 'poi-conf',
    name: 'Executive Conference Room',
    category: 'conference',
    description: 'High-tech boardroom with video wall and seating for 16.',
    position: { x: 8, y: 0.1, z: -4 },
    floor: 3,
    roomCode: 'CR-310',
    source: 'demo_seed',
    tags: ['meeting', 'presentation', 'boardroom'],
    aliases: ['Boardroom', 'Main Conf'],
    accessible: true,
  },
  {
    id: 'poi-pantry',
    name: 'Pantry & Cafeteria',
    category: 'pantry',
    description: 'Espresso machine, refrigerator, hot snacks, and water station.',
    position: { x: -6, y: 0.1, z: 8 },
    floor: 3,
    roomCode: 'PNT-304',
    source: 'demo_seed',
    tags: ['kitchen', 'tea', 'coffee', 'snacks', 'chai'],
    aliases: ['Chai Point', 'Kitchenette'],
    accessible: true,
  },
  {
    id: 'poi-lab',
    name: 'Prototype Laboratory',
    category: 'lab',
    description: 'Hardware workbench, 3D printers, and soldering stations.',
    position: { x: 10, y: 0.1, z: 6 },
    floor: 3,
    roomCode: 'LAB-320',
    source: 'demo_seed',
    tags: ['electronics', 'hardware', 'makerspace'],
    aliases: ['Maker Lab', 'Hardware Bay'],
    accessible: true,
  },
  {
    id: 'poi-exit',
    name: 'Emergency Exit Staircase',
    category: 'emergency',
    description: 'Fire exit with crash bar door directly to ground level.',
    position: { x: -12, y: 0.1, z: -10 },
    floor: 3,
    roomCode: 'EXT-399',
    source: 'demo_seed',
    tags: ['evacuation', 'fire', 'safety'],
    aliases: ['Fire Exit', 'Stairwell B'],
    accessible: false,
  },
  {
    id: 'poi-ground-lobby',
    name: 'Ground Floor Security Lobby',
    category: 'reception',
    description: 'Turnstiles and visitor verification on level 1.',
    position: { x: 0, y: 0.1, z: 0 },
    floor: 1,
    roomCode: 'SEC-101',
    source: 'demo_seed',
    tags: ['entrance', 'security'],
    aliases: ['Main Gates'],
    accessible: true,
  },
];

test('searchPOIs matches exact and partial names', () => {
  const confMatches = searchPOIs(SAMPLE_POIS, 'Conference Room');
  assert.ok(confMatches.length > 0);
  assert.equal(confMatches[0].poi.id, 'poi-conf');
  assert.equal(confMatches[0].matchedField, 'name');
});

test('searchPOIs indexes and matches room codes with high priority', () => {
  // Exact room code
  const exactCodeMatches = searchPOIs(SAMPLE_POIS, 'CR-310');
  assert.ok(exactCodeMatches.length > 0);
  assert.equal(exactCodeMatches[0].poi.id, 'poi-conf');
  assert.equal(exactCodeMatches[0].matchedField, 'roomCode');

  // Numeric portion of room code "310"
  const partialCodeMatches = searchPOIs(SAMPLE_POIS, '310');
  assert.ok(partialCodeMatches.length > 0);
  assert.equal(partialCodeMatches[0].poi.id, 'poi-conf');
  assert.equal(partialCodeMatches[0].matchedField, 'roomCode');

  // Lab room code "LAB-320"
  const labCodeMatches = searchPOIs(SAMPLE_POIS, 'LAB-320');
  assert.ok(labCodeMatches.length > 0);
  assert.equal(labCodeMatches[0].poi.id, 'poi-lab');
});

test('searchPOIs handles synonyms like tea/coffee for Pantry', () => {
  const teaMatches = searchPOIs(SAMPLE_POIS, 'tea');
  assert.ok(teaMatches.length > 0);
  assert.equal(teaMatches[0].poi.id, 'poi-pantry');

  const chaiMatches = searchPOIs(SAMPLE_POIS, 'chai');
  assert.ok(chaiMatches.length > 0);
  assert.equal(chaiMatches[0].poi.id, 'poi-pantry');
});

test('searchPOIs handles lab abbreviations and aliases', () => {
  const labMatches = searchPOIs(SAMPLE_POIS, 'lab');
  assert.ok(labMatches.length > 0);
  assert.equal(labMatches[0].poi.id, 'poi-lab');

  const makerMatches = searchPOIs(SAMPLE_POIS, 'Maker Lab');
  assert.ok(makerMatches.length > 0);
  assert.equal(makerMatches[0].poi.id, 'poi-lab');
  assert.equal(makerMatches[0].matchedField, 'alias');
});

test('searchPOIs filters by category correctly', () => {
  const pantryOnly = searchPOIs(SAMPLE_POIS, '', undefined, 'pantry');
  assert.equal(pantryOnly.length, 1);
  assert.equal(pantryOnly[0].poi.id, 'poi-pantry');
});

test('searchPOIs isolates by floor filter or returns all floors when specified', () => {
  // Filter for Floor 1 only
  const floor1Matches = searchPOIs(SAMPLE_POIS, '', { floorFilter: 1 });
  assert.equal(floor1Matches.length, 1);
  assert.equal(floor1Matches[0].poi.id, 'poi-ground-lobby');

  // Filter for Floor 3 only
  const floor3Matches = searchPOIs(SAMPLE_POIS, '', { floorFilter: 3 });
  assert.equal(floor3Matches.length, 4);
  assert.ok(floor3Matches.every((m) => m.poi.floor === 3));

  // Global search across all floors
  const allMatches = searchPOIs(SAMPLE_POIS, '', { floorFilter: 'all' });
  assert.equal(allMatches.length, 5);
});

test('searchPOIs orders results by relevance score and proximity distance', () => {
  // Query "room" matches Conference Room and description/tags
  const matches = searchPOIs(SAMPLE_POIS, 'room', {
    userPosition: { x: 7, y: 0.1, z: -3 },
    userFloor: 3,
  });

  assert.ok(matches.length > 0);
  // Executive Conference Room should rank top due to name substring and proximity
  assert.equal(matches[0].poi.id, 'poi-conf');
  assert.ok(matches[0].distanceMeters !== undefined && matches[0].distanceMeters < 5);
});
