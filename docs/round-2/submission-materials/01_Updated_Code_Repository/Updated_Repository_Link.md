# GeoNexus — Namma Space | Updated Code Repository Link
**Techfest 2026–27 | IIT Bombay — Round 2 Submission Deliverable A**

---

## 1. Repository Access Coordinates

| Item | Details |
| :--- | :--- |
| **Repository URL** | [https://github.com/omkar-103/GeoNexus-Namma-Spacee.git](https://github.com/omkar-103/GeoNexus-Namma-Spacee.git) |
| **Target Branch** | `round-2-poi-navigation` |
| **Base Branch** | `main` |
| **Commit Reference** | Round 2 POI Labeling, Semantic Search & Obstacle-Aware Navigation |
| **License** | Open Source / Educational Academic Use |

---

## 2. Round 2 Core Implementation Modules

- **POI Runtime Validation & Safe Operations:** `src/engine/validation/poiValidation.ts`
  Enforces coordinate finiteness, floor boundaries, ID uniqueness, and obstacle collision warnings.
- **Semantic Spatial Search Engine:** `src/engine/spatial-index/poiIndex.ts`
  Multi-token matching, room-code priority indexing, synonym resolution, and multi-floor filtering.
- **Obstacle-Aware Indoor A* Router:** `src/engine/pathfinding/astar.ts`
  0.40m spatial occupancy grid, diagonal corner-cutting prevention, aperture doorway carving, and grid-sampled string-pulling smoothing.
- **Independent Route Geometry Validator:** `src/engine/validation/routeValidator.ts`
  Exhaustive spatial collision verification, 0.35m corridor clearance testing, and doorway traversal auditing.
- **3D Spatial Viewer & Tactical Roaming:** `src/components/viewer/SpatialViewer.tsx`
  Orbit, Top-Down Plan, and First-Person (WASD + mouse look) camera modes, camera fly-to framing, 30fps tactical minimap, and route simulation.
- **POI Catalog & Management:** `src/components/poi/PoiManager.tsx`
  Active-floor POI creation, coordinate pick workflow, category filtering, and JSON import/export.

---

## 3. Local Setup & Reproduction Instructions

### Prerequisites
- Node.js `v20.0.0+` (tested on Node `v24.15.0`)
- npm `10+` or `11+`

### Installation & Execution
```bash
# 1. Clone the repository
git clone https://github.com/omkar-103/GeoNexus-Namma-Spacee.git
cd GeoNexus-Namma-Spacee

# 2. Switch to Round 2 implementation branch
git checkout round-2-poi-navigation

# 3. Install project dependencies
npm install --legacy-peer-deps

# 4. Run TypeScript compilation check (0 errors)
npm run lint

# 5. Run native Node automated test suite (25 tests passing)
npm test

# 6. Build production bundle
npm run build

# 7. Start local preview server
npm run preview
# Access web app at: http://localhost:3000 (or http://localhost:3001)
```
