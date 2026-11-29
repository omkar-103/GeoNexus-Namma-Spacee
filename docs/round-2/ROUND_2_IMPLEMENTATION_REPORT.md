# GeoNexus — Namma Space | Round 2 Technical Implementation Report
**Competition:** Techfest 2026–27 | IIT Bombay  
**Challenge:** Namma Space — Indoor Digital Twin, POI Labeling & Semantic Spatial Navigation  
**Submission Category:** Round 2: POIs & Navigation (Online)  
**Date:** November 29, 2026  
**Repository Branch:** `round-2-poi-navigation`  
**Base Repository:** `https://github.com/omkar-103/GeoNexus-Namma-Spacee.git`  
**Live Application URL:** `https://geonexus-namma-space.vercel.app` (Demo Preview: `http://localhost:3001`)

---

## Executive Summary

For Round 2 of Techfest IIT Bombay's **Namma Space** challenge, GeoNexus developed a high-precision, zero-install 3D indoor digital twin platform with **semantic spatial search**, **validated POI indexing**, and **obstacle-aware desktop A* pathfinding**.

Building upon the Round 1 3D reconstruction and free-roaming foundation, this release directly addresses all Round 2 evaluation pillars:
1. **Spatial Indexing & POI Tagging (20%):** Robust POI data model with runtime schema validation, duplicate ID protection, room-code indexing, dynamic distance-based clustering, and active-floor pin creation.
2. **Pathfinding Accuracy (20%):** High-precision 8-directional A* router operating on a 0.40m spatial occupancy grid, preventing diagonal corner-cutting, enforcing obstacle clearance buffers, safely handling endpoints, and validated by an independent geometric collision inspector.
3. **Search UI & Transition (20%):** Instant multi-token search with synonym dictionaries ("chai" -> Pantry, "boardroom" -> Conference), room code parsing ("CR-310"), category filtering, multi-floor query scope, and smooth 3D camera fly-to framing upon selection.
4. **Code Cleanliness & Repository Setup (20%):** Strict TypeScript architecture, 25 native Node automated tests passing in < 200ms, zero lint errors, and verified headless browser automation.

---

## 1. System Architecture & Component Mapping

```mermaid
graph TD
    UI[Desktop Web App / React 19] --> TopBar[TopBar & Multi-Floor Switcher]
    UI --> Sidebar[Sidebar Workspace Rail]
    UI --> Viewer[SpatialViewer / Three.js 3D Viewport]
    UI --> PoiMgr[PoiManager / Catalog & Search UI]
    UI --> Trust[RouteTrustInspector / Spatial Verification]

    PoiMgr --> SIndex[Semantic Spatial Index / poiIndex.ts]
    PoiMgr --> PVal[POI Runtime Validator / poiValidation.ts]
    PoiMgr --> Clust[Distance Clustering / poiClustering.ts]

    Viewer --> Router[IndoorAStarRouter / astar.ts]
    Router --> Grid[0.4m Occupancy Grid & Collision / gridCollision.ts]
    Router --> RVal[Independent Route Validator / routeValidator.ts]
    Router --> Viewer
```

### Key Source Files & Responsibilities
- `src/types/index.ts`: Strongly typed domain entities (`POI`, `Obstacle`, `Doorway`, `RouteResult`, `POISearchMatch`, `ProjectMetadata`).
- `src/engine/validation/poiValidation.ts`: Pure runtime schema validator enforcing coordinate finiteness, floor bounds, ID uniqueness, and obstacle intersection warnings.
- `src/engine/spatial-index/poiIndex.ts`: Multi-token semantic search engine supporting exact names, room codes, aliases, synonyms, tags, floor filters, and distance ordering.
- `src/engine/clustering/poiClustering.ts`: Dynamic distance-based spatial aggregator combining nearby POIs into macro-clusters when zoomed out (> 22m).
- `src/engine/pathfinding/astar.ts`: 8-directional indoor A* grid router with diagonal corner-cut guards, aperture-constrained doorway carving, safe endpoint snapping, and string-pulling raycast smoothing.
- `src/engine/validation/routeValidator.ts`: Independent geometric auditor checking every segment chord against obstacle boxes, verifying corridor clearance, and logging traversed doorways.
- `src/engine/collision/gridCollision.ts`: Vector Liang-Barsky line-box intersection tests, 2D spatial queries, and line-of-sight raycasts.
- `src/components/viewer/SpatialViewer.tsx`: Three.js WebGL viewport supporting Orbit, Top-Down Plan, and First-Person (WASD + mouse look) modes, 30fps tactical minimap, smooth camera fly-to transitions, and interactive coordinate picking.
- `src/components/poi/PoiManager.tsx`: Interactive catalog, validated Add POI form, JSON batch import/export, and category chips.
- `src/data/multiFloorData.ts` & `demoEnvironment.ts`: Procedural architecture data model across Levels 01, 02, and 03.

---

## 2. Requirement A — POI Data Model & Spatial Indexing

### 2.1 POI Schema
Each Point of Interest adheres to the canonical interface:
```typescript
export interface POI {
  id: string;               // Stable unique identifier (e.g. "poi-conf", "poi-reception")
  name: string;             // Human-readable title
  category: POICategory;    // 'conference' | 'meeting' | 'workspace' | 'lab' | 'pantry' ...
  description: string;      // Functional details and equipment
  position: Vector3D;       // { x, y: 0.1, z } coordinates in meters
  floor: number;            // Active level integer (1, 2, 3)
  roomCode?: string;        // Architectural code (e.g. "CR-310", "MR-302", "LAB-320")
  source: 'cad_import' | 'manual_pin' | 'cv_detection' | 'demo_seed';
  tags: string[];           // Semantic search keywords
  aliases?: string[];       // Natural language alternative names
  accessible: boolean;      // Wheelchair accessibility indicator
  occupancyStatus?: 'available' | 'in_use' | 'reserved' | 'unknown';
}
```

### 2.2 POI Runtime Validation (`poiValidation.ts`)
To prevent corruption from malformed imports or manual entry errors, all POIs pass through `validatePOI()` and `validatePOIList()`:
- **Finite Number Check:** Rejects `NaN`, `Infinity`, null, and undefined coordinate values.
- **Boundary Clamping:** Ensures X is within `[-16.0, 16.0]` and Z is within `[-14.0, 14.0]`.
- **Duplicate ID Detection:** Rejects collision with pre-existing IDs.
- **Physical Obstacle Intersections:** Performs a collision check against non-traversable architectural elements, raising a warning when placed inside walls or furniture.
- **Active Floor Binding:** Automatically sets `floor: activeFloor` dynamically, eliminating the prior defect where floor 3 was hardcoded.

### 2.3 Interactive Coordinate Picking
Users can either type coordinates manually or toggle **"Pick on 3D floor"**. In pick mode:
- Clicking on the 3D ground plane or 2D minimap performs a raycast against the floor plane `y = 0`.
- The exact X and Z coordinates are captured, rounded to 0.1m precision, and populated into the form.

---

## 3. Requirement B — Semantic Spatial Search

### 3.1 Multi-Layered Matching Hierarchy
`searchPOIs()` in `src/engine/spatial-index/poiIndex.ts` evaluates candidate destinations through a tiered scoring matrix:
1. **Exact Name Match (Score: 100):** e.g. "Executive Conference Room"
2. **Exact Room Code Match (Score: 98):** e.g. "CR-310", "MR-302", "PNT-304"
3. **Partial Room Code Match (Score: 92–85):** e.g. "310" matches "CR-310", "302" matches "MR-302"
4. **Alias Match (Score: 90–78):** e.g. "Boardroom" -> Executive Conference Room
5. **Name Substring / Token Match (Score: 88–65):** e.g. "Conference"
6. **Synonym Map Resolution (Score: 76):**
   - `"chai"`, `"coffee"`, `"tea"`, `"water"` -> Pantry & Cafeteria Lounge
   - `"maker"`, `"3d printer"`, `"electronics"` -> Prototype Laboratory
   - `"fire"`, `"escape"`, `"stairwell"` -> Emergency Fire Exit
   - `"front desk"`, `"security"`, `"lobby"` -> Main Reception
7. **Tag Match (Score: 72–60):** e.g. "telepresence", "agile", "makerspace"
8. **Category Filter Match (Score: 50):** Filter chips isolate exact categories.
9. **Description Keyword Match (Score: 35):** Deep content search.

### 3.2 Multi-Floor Search & Scope
- **Current Floor vs. All Levels:** Users can toggle search scope between the active floor and all 3 building levels.
- **Cross-Floor Action:** Selecting or clicking "Switch to Lvl 0X" on a result from another floor triggers a controlled floor transition via `handleChangeFloor()`, updates the 3D scene, and initializes navigation on that level.
- **Distance Ordering:** Euclidean distance is only displayed and sorted for POIs on the user's active floor, avoiding misleading planar distance representations across different vertical levels.

---

## 4. Requirement C — Desktop Pathfinding & Walkable Routes

### 4.1 A* Grid Configuration & Rasterization
- **Grid Resolution:** 0.40m cell size spanning 32m × 28m (80 × 70 = 5,600 grid cells).
- **Clearance Margin:** 0.35m agent buffer enforced around 48 physical walls and furniture elements.
- **Octile Heuristic:** 
  $$\Delta x = |x_1 - x_2|, \quad \Delta z = |z_1 - z_2|$$
  $$h = \sqrt{2} \cdot \min(\Delta x, \Delta z) + |\Delta x - \Delta z|$$
- **Diagonal Corner-Cutting Guard:** Diagonal traversal to $(x + \Delta x, z + \Delta z)$ is strictly blocked if *either* adjacent orthogonal neighbor $(x + \Delta x, z)$ or $(x, z + \Delta z)$ is occupied.

### 4.2 Aperture-Constrained Doorway Carving
Prior implementations cleared an oversized square box around doorways, eroding neighboring wall structures. The updated router restricts carving strictly to the doorway aperture width along its traversal portal, preserving adjacent partition wall integrity.

### 4.3 Safe Endpoint Snapping
If the start position or destination POI is positioned within an obstacle buffer:
- `findNearestWalkable()` searches outward with a line-of-sight check to ensure it snaps to a cell in the same room rather than tunneling through a wall.
- The path only connects directly to raw endpoints if the raw position is verified collision-free. If blocked, the path anchors safely at the nearest walkable threshold.

### 4.4 Grid-Aware Path Smoothing (Raycast String-Pulling)
To prevent unnatural stair-stepping while maintaining strict obstacle clearance:
- For every candidate line-of-sight chord between waypoints $P_i$ and $P_j$:
  1. Liang-Barsky bounding box intersection tests check against all obstacle boundaries with 0.25m padding.
  2. The chord is sampled at 0.2m increments across the rasterized occupancy grid.
- A shortcut chord is accepted only if **both** vector and grid clearance tests pass.

### 4.5 Independent Route Validation (`routeValidator.ts`)
Rather than displaying hardcoded claims, every computed route is evaluated by `validateRouteGeometry()`:
- Computes exact segment chord intersections with obstacles (`wallCollisionsDetected`).
- Samples every 0.3m along the path to ensure minimum 0.35m corridor clearance.
- Identifies actual traversed doorway portals.
- Logs transparent mathematical proof displayed inside the **Route Trust Inspector**.

---

## 5. Requirement D — Viewer & Navigation UX

### 5.1 3D Camera Focus & Fly-To Framing
When a user selects a destination from the search catalog or minimap:
- In **Orbit Mode**, the camera smoothly animates along a cubic ease-out curve, framing the target at an elevated angle (~14m distance).
- In **Top-Down Plan Mode**, the camera pans directly over the target coordinates.

### 5.2 Navigation Control State
The navigation HUD provides comprehensive lifecycle states:
- **Ready:** Digital twin open, no route active.
- **Route Found:** Displays total distance (m), estimated walk duration (at 1.3 m/s), turn count, and step-by-step guidance.
- **Simulate Walk:** Interpolates player avatar along waypoints at 1x, 2x, or 4x playback speed.
- **Recalculate Route:** Recomputes the optimal path from the player's live roaming coordinates.
- **Clear Route:** Dismisses active path geometry and returns to free roaming.
- **Destination Unreachable:** Renders a high-visibility warning card with the exact reason (e.g. enclosed in impassable barrier) and clears any stale route lines.

---

## 6. Technical Limitations & Honest Disclosures

To uphold academic and technical honesty:
1. **Procedural Environment Model:** The current digital twin environment is procedurally generated from CAD floor plans and seeded coordinates. It demonstrates the complete end-to-end spatial engine, POI indexing, and navigation UI, but must not be cited as laser-scanned LiDAR survey data.
2. **Multi-Floor Segmentation:** Navigation operates on a per-floor basis. Cross-floor routing initiates an elevator lobby transition to the target floor; multi-floor continuous 3D staircase routing is out of Round 2 scope.
3. **On-Site AR Navigation:** The mobile AR preview modal provides simulated camera HUD overlays. True on-site markerless Visual Positioning System (VPS) AR navigation is reserved for the on-campus Round 3 finale at IIT Bombay.
