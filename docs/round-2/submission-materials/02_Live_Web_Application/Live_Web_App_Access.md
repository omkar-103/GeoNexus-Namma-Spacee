# GeoNexus — Namma Space | Live Web Application Access
**Techfest 2026–27 | IIT Bombay — Round 2 Submission Deliverable B**

---

## 1. Live Deployment Coordinates

| Property | Details |
| :--- | :--- |
| **Production Web URL** | [https://geonexus-namma-space.vercel.app](https://geonexus-namma-space.vercel.app) |
| **Platform / Host** | Vercel Global Edge Network (Zero-install, browser-based) |
| **Local Preview Port** | `http://localhost:3000` / `http://localhost:3001` |
| **Recommended Browser** | Google Chrome, Chromium, or Microsoft Edge (Desktop) |
| **Minimum Hardware** | Any standard desktop or laptop with WebGL enabled (integrated or dedicated GPU) |

---

## 2. Interactive Judge Walkthrough Sequence

Follow these steps on the live application to evaluate all Round 2 capabilities:

### Step 1: 3D Environment Roaming
1. Open [https://geonexus-namma-space.vercel.app](https://geonexus-namma-space.vercel.app).
2. Use mouse to rotate, zoom, and pan around the digital twin in **Orbit Mode**.
3. In the top right bar, click **"First-Person"**. Click the canvas to engage mouse lock.
4. Use standard `W`, `A`, `S`, `D` keys to walk through the corridors. Observe that the camera slides smoothly against walls without clipping.
5. Press `Esc` to unlock mouse. Click **"Plan"** to inspect the top-down architectural layout.

### Step 2: POI Marker Inspection & Dynamic Clustering
1. Zoom the camera back out (> 25m): notice individual pins gracefully group into **Macro Clusters** with count badges.
2. Click on a macro cluster to trigger a smooth fly-in zoom into that zone.
3. Click any individual POI pin (e.g. **Main Reception** or **Executive Conference Room**).
4. Notice the quick floating card showing room code, category, description, and "Navigate Here".

### Step 3: Semantic Spatial Search
1. In the left navigation rail, open **"Places & POIs"**.
2. Type `"chai"`: notice how synonym matching instantly resolves **Pantry & Cafeteria Lounge (PNT-304)**.
3. Type `"CR-310"`: notice exact room code matching prioritizes the **Executive Conference Room**.
4. Type `"lab"`: notice **Prototype & Maker Laboratory (LAB-320)**.
5. Click the eye icon next to any search result: observe the 3D viewport smoothly framing the destination.

### Step 4: Obstacle-Aware Walkable Pathfinding
1. Click **"Navigate"** on the **Executive Conference Room** card.
2. Return to the 3D viewer: notice the calculated walkable path ribbon rendered on the floor.
3. Verify that the path:
   - Starts at the Elevator Lobby and terminates at the Boardroom.
   - Detours around the central glass partitions and meeting room walls.
   - Passes safely through the open doorway portal.
   - Maintains clearance and never cuts corner vertices.
4. Click **"Simulate Walk"** in the bottom floating bar to watch the avatar follow the route at 1x, 2x, or 4x speed.
5. Click **"Clear"** in the destination card or simulation bar to dismiss the route and return to free roaming.

### Step 5: Route Trust & Provenance Inspection
1. In the left rail, click **"Route Trust Inspector"**.
2. Review the live mathematical audit:
   - 0 Wall Collisions Detected
   - 0.40m Corridor Clearance Met
   - Traversed Doorways Logged
   - Step-by-step turn guidance and exact waypoint coordinates.

### Step 6: Multi-Floor Transition
1. In the top header, click **"Lvl 02"**.
2. Observe the smooth 480ms cross-fade transition and elevator notification banner.
3. Verify that Level 02 loads its respective POIs, obstacles, and navigation routes.
