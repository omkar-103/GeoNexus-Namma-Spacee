import type { POI, Vector3D } from '../../types/index.ts';

const SYNONYM_MAP: Record<string, string[]> = {
  pantry: ['tea', 'coffee', 'water', 'cafeteria', 'snack', 'drink', 'beverage', 'kitchen', 'chai', 'refreshment', 'canteen'],
  conference: ['conf', 'boardroom', 'all-hands', 'presentation', 'meeting room', 'large meeting', 'executive', 'telepresence'],
  meeting: ['huddle', '1-on-1', 'discussion', 'sync', 'room a', 'room b', 'collab', 'sprint'],
  lab: ['prototype', 'hardware', 'testing', '3d printer', 'electronics', 'workshop', 'maker', 'robotics', 'iot', 'fabrication'],
  restroom: ['washroom', 'toilet', 'loo', 'wc', 'bathroom', 'urinal', 'restrooms', 'toilets'],
  emergency: ['exit', 'fire', 'stairs', 'evacuation', 'escape', 'stairwell', 'muster', 'safety'],
  infrastructure: ['server', 'rack', 'data center', 'network', 'datacenter', 'it', 'noc', 'telecom'],
  reception: ['lobby', 'entrance', 'front desk', 'security', 'welcome', 'check-in', 'concierge', 'visitor', 'gates', 'turnstiles'],
  transit: ['lift', 'elevator', 'stairs', 'lobby', 'corridor', 'concourse', 'escalator'],
  workspace: ['desk', 'bay', 'cubicle', 'open office', 'seating', 'engineering', 'devs', 'workstations', 'squad', 'benches'],
};

export interface POISearchMatch {
  poi: POI;
  score: number;
  matchedField: 'name' | 'roomCode' | 'alias' | 'tag' | 'synonym' | 'category' | 'description';
  distanceMeters?: number;
}

export interface SearchOptions {
  userPosition?: Vector3D;
  userFloor?: number;
  categoryFilter?: string;
  floorFilter?: number | 'all';
}

/**
 * High-precision semantic spatial search engine for indoor POIs.
 * Supports:
 * - Exact and partial name search
 * - Room code indexing (e.g. "CR-310", "MR-302", "310", "LAB-320")
 * - Alias/synonym matching (e.g. "chai" -> Pantry, "boardroom" -> Conference)
 * - Searchable tags and category filtering
 * - Multi-floor filtering ('all' or specific floor level)
 * - Floor-aware distance ordering
 */
export function searchPOIs(
  pois: POI[],
  query: string,
  userPositionOrOptions?: Vector3D | SearchOptions,
  legacyCategoryFilter?: string
): POISearchMatch[] {
  // Support both new options object and legacy signature: (pois, query, userPosition, categoryFilter)
  let userPosition: Vector3D | undefined;
  let userFloor: number | undefined;
  let categoryFilter: string | undefined = legacyCategoryFilter;
  let floorFilter: number | 'all' | undefined;

  if (userPositionOrOptions && 'x' in userPositionOrOptions && typeof userPositionOrOptions.x === 'number') {
    userPosition = userPositionOrOptions as Vector3D;
  } else if (userPositionOrOptions && typeof userPositionOrOptions === 'object') {
    const opts = userPositionOrOptions as SearchOptions;
    userPosition = opts.userPosition;
    userFloor = opts.userFloor;
    categoryFilter = opts.categoryFilter ?? categoryFilter;
    floorFilter = opts.floorFilter;
  }

  const cleanQuery = query.trim().toLowerCase();
  const tokens = cleanQuery.split(/[\s,/-]+/).filter(Boolean);

  const results: POISearchMatch[] = [];

  for (const poi of pois) {
    // 1. Floor filter check
    if (floorFilter !== undefined && floorFilter !== 'all' && poi.floor !== floorFilter) {
      continue;
    }

    // 2. Category filter check
    if (categoryFilter && categoryFilter !== 'all' && poi.category !== categoryFilter) {
      continue;
    }

    // Distance calculation: only compute if on same floor or userFloor is omitted
    const isSameFloor = userFloor === undefined || userFloor === poi.floor;
    const distanceMeters = userPosition && isSameFloor
      ? calculateDistance(userPosition, poi.position)
      : undefined;

    // Empty query matches all filtered items
    if (tokens.length === 0) {
      results.push({
        poi,
        score: 1.0,
        matchedField: categoryFilter && categoryFilter !== 'all' ? 'category' : 'name',
        distanceMeters,
      });
      continue;
    }

    let maxScore = 0;
    let bestMatchedField: POISearchMatch['matchedField'] = 'name';

    const nameLower = poi.name.toLowerCase();
    const descLower = poi.description.toLowerCase();
    const aliases = (poi.aliases || []).map((a) => a.toLowerCase());
    const tags = (poi.tags || []).map((t) => t.toLowerCase());
    const roomCodeLower = (poi.roomCode || '').toLowerCase();

    // 1. Exact name match (Highest relevance)
    if (nameLower === cleanQuery) {
      maxScore = Math.max(maxScore, 100);
      bestMatchedField = 'name';
    }

    // 2. Room Code Match (Very high relevance)
    if (roomCodeLower) {
      if (roomCodeLower === cleanQuery) {
        if (maxScore < 98) {
          maxScore = 98;
          bestMatchedField = 'roomCode';
        }
      } else if (cleanQuery.length >= 2 && roomCodeLower.includes(cleanQuery)) {
        if (maxScore < 92) {
          maxScore = 92;
          bestMatchedField = 'roomCode';
        }
      } else if (tokens.some((tok) => tok.length >= 2 && roomCodeLower.includes(tok))) {
        if (maxScore < 85) {
          maxScore = 85;
          bestMatchedField = 'roomCode';
        }
      }
    }

    // 3. Alias match
    for (const alias of aliases) {
      if (alias === cleanQuery) {
        if (maxScore < 90) {
          maxScore = 90;
          bestMatchedField = 'alias';
        }
      } else if (cleanQuery.length >= 3 && alias.includes(cleanQuery)) {
        if (maxScore < 78) {
          maxScore = 78;
          bestMatchedField = 'alias';
        }
      }
    }

    // 4. Name prefix or substring match
    if (nameLower.startsWith(cleanQuery)) {
      if (maxScore < 88) {
        maxScore = 88;
        bestMatchedField = 'name';
      }
    } else if (nameLower.includes(cleanQuery)) {
      if (maxScore < 80) {
        maxScore = 80;
        bestMatchedField = 'name';
      }
    } else if (tokens.every((tok) => nameLower.includes(tok))) {
      // All tokens present in name
      if (maxScore < 82) {
        maxScore = 82;
        bestMatchedField = 'name';
      }
    } else if (tokens.some((tok) => nameLower.includes(tok))) {
      // Partial token in name
      if (maxScore < 65) {
        maxScore = 65;
        bestMatchedField = 'name';
      }
    }

    // 5. Synonym dictionary matching
    for (const [key, synonyms] of Object.entries(SYNONYM_MAP)) {
      const poiRelevant =
        poi.category === key ||
        nameLower.includes(key) ||
        tags.some((t) => t.includes(key)) ||
        aliases.some((a) => a.includes(key));

      if (poiRelevant) {
        for (const syn of synonyms) {
          if (tokens.some((token) => syn === token || syn.includes(token) || token.includes(syn))) {
            if (maxScore < 76) {
              maxScore = 76;
              bestMatchedField = 'synonym';
            }
          }
        }
      }
    }

    // 6. Tag matches
    for (const tag of tags) {
      if (tag === cleanQuery) {
        if (maxScore < 72) {
          maxScore = 72;
          bestMatchedField = 'tag';
        }
      } else if (tokens.some((tok) => tag.includes(tok))) {
        if (maxScore < 60) {
          maxScore = 60;
          bestMatchedField = 'tag';
        }
      }
    }

    // 7. Category match
    if (poi.category.toLowerCase().includes(cleanQuery)) {
      if (maxScore < 50) {
        maxScore = 50;
        bestMatchedField = 'category';
      }
    }

    // 8. Description match
    if (tokens.some((tok) => tok.length >= 3 && descLower.includes(tok))) {
      if (maxScore < 35) {
        maxScore = 35;
        bestMatchedField = 'description';
      }
    }

    if (maxScore > 0) {
      results.push({
        poi,
        score: maxScore,
        matchedField: bestMatchedField,
        distanceMeters,
      });
    }
  }

  // Sort by score desc, then distance asc, then alphabetical name
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.distanceMeters !== undefined && b.distanceMeters !== undefined) {
      return a.distanceMeters - b.distanceMeters;
    }
    if (a.distanceMeters !== undefined) return -1;
    if (b.distanceMeters !== undefined) return 1;
    return a.poi.name.localeCompare(b.poi.name);
  });

  return results;
}

export function calculateDistance(a: Vector3D, b: Vector3D): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.round(Math.sqrt(dx * dx + dz * dz) * 10) / 10;
}
