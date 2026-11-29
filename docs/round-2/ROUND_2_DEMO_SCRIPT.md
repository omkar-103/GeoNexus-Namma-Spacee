# GeoNexus — Namma Space | Round 2 Video Demonstration Script
**Duration:** 3 Minutes 45 Seconds (Target Window: 3 to 5 minutes)  
**Presenter:** GeoNexus Engineering Team  
**Event:** Techfest 2026–27 | IIT Bombay  
**Theme:** POI Labeling, Semantic Spatial Search & Obstacle-Aware Desktop Navigation

---

## Video Timeline & Stage Directions

```
[0:00 - 0:25] Introduction & Spatial Digital Twin Context
[0:25 - 0:55] 3D Viewer Roaming & First-Person WASD Walkthrough
[0:55 - 1:35] POI Labeling, Pin Inspection & Dynamic Clustering
[1:35 - 2:10] Semantic Search & Instant Camera Fly-To Framing
[2:10 - 3:20] Obstacle-Aware A* Pathfinding, Simulation & Route Trust
[3:20 - 4:00] Multi-Floor Transitions, Recalculation & Free Roam Return
[4:00 - 4:30] Architecture, Test Suite Verification & Conclusion
```

---

### Act 1: Introduction & Problem Context (0:00 – 0:25)
- **On Screen:** Clean opening shot of GeoNexus Namma Space 3D web application running live in Chrome at `https://geonexus-namma-space.vercel.app` on Level 03 (Executive Innovation Suite).
- **Camera Action:** Gentle orbit around the digital twin showcasing architectural lighting, walls, furniture, and corridor planters.
- **Spoken Narration:**
  > "Hello judges and team at IIT Bombay Techfest. Welcome to GeoNexus Namma Space. For Round 2, our mission is to transform complex indoor environments into an intuitive, interactive 3D digital twin. Rather than navigating with static, outdated 2D blueprints, visitors simply open a web link and are instantly immersed in a real-time, obstacle-aware navigation engine. Let's explore how our platform delivers fluid spatial roaming, validated POI indexing, and mathematically verified walkable routing."

---

### Act 2: Desktop Walkthrough & Roaming Controls (0:25 – 0:55)
- **On Screen:** Switch view mode from **Orbit** to **First-Person** via the top right mode switcher.
- **Action Sequence:**
  1. Click **First-Person** button. Click canvas to engage pointer lock.
  2. Walk forward using `W`, strafe through corridors with `A` and `D`, looking around naturally with the mouse.
  3. Walk towards the reception lobby and demonstrate smooth sliding collision response against architectural walls.
  4. Press `Esc` to unlock mouse. Switch to **Top-Down Plan View** to show CAD blueprint alignment, then return to **Orbit View**.
- **Spoken Narration:**
  > "Zero installs are required. Through standard WebGL, users experience fluid, video-game-style first-person movement using standard WASD keys and mouse look. As you can see, our collision engine enforces human-clearance buffers around all perimeter walls and interior partitions. Users can freely explore the space even without active navigation running."

---

### Act 3: POI Tagging, Inspection & Dynamic Clustering (0:55 – 1:35)
- **On Screen:** Orbit view showing colored 3D destination pins hovering above rooms.
- **Action Sequence:**
  1. Zoom camera outward beyond 25 meters. Point out how individual POIs cleanly aggregate into **Macro-Clusters** with centroid counts (e.g. `Cluster (4 POIs)`).
  2. Click on a macro cluster sphere: watch the camera smoothly fly in and expand the individual pins.
  3. Click directly on the 3D pin for the **Executive Conference Room**.
  4. Notice the floating destination card appearing with room code `CR-310`, category, description, and "Navigate Here" action.
  5. Open the **Places & POIs** workspace from the left rail. Show verified metadata: source provenance, accessibility tags, and occupancy status.
- **Spoken Narration:**
  > "Every room and key amenity is an indexed spatial record. At distance, our dynamic spatial clustering algorithm prevents visual clutter by grouping nearby destinations into macro markers. Clicking a pin reveals its designated name, room code, and verified equipment. Notice that each POI belongs strictly to its active architectural level with validated 3D coordinates."

---

### Act 4: Semantic Search & Camera Fly-To Framing (1:35 – 2:10)
- **On Screen:** In the POI Catalog & Search panel, demonstrate multi-token search intelligence.
- **Action Sequence:**
  1. Type query `"chai"` into the search bar. Observe instant result: **Pantry & Cafeteria Lounge (PNT-304)**, matched via synonym resolution.
  2. Type query `"CR-310"`: observe immediate top-score match for **Executive Conference Room**.
  3. Type query `"lab"`: observe **Prototype & Maker Laboratory (LAB-320)**.
  4. Click the eye icon / result card: observe the 3D camera smoothly animating and framing the target room.
- **Spoken Narration:**
  > "Search is powered by a multi-layered semantic spatial index. When visitors search natural queries like 'chai' or 'coffee', the engine resolves synonyms directly to the pantry. When entering official room codes like 'CR-310', exact architectural indexing instantly prioritizes the boardroom. Selecting any destination triggers an immediate smooth camera fly-to, giving the user instant spatial orientation."

---

### Act 5: Obstacle-Aware Pathfinding & Walkable Routing (2:10 – 3:20)
- **On Screen:** Return to 3D Viewer. Press **"Navigate Here"** to calculate route from Elevator Lobby to Executive Conference Room.
- **Action Sequence:**
  1. A luminous teal route ribbon appears on the active floor.
  2. Highlight the calm green start ring at the Elevator Lobby and the architectural amber destination rings at the Boardroom.
  3. Rotate camera to show the path navigating straight through open corridor spine, detouring around central glass partitions and meeting room walls, and crossing through the doorway portal.
  4. Highlight that the route **never penetrates walls** and **never cuts diagonally across obstacle corners**.
  5. In the simulation bar at the bottom, press **"Simulate Walk"**. Watch the player avatar smoothly walk along waypoints at 2x speed.
  6. Switch to the **Route Trust Inspector** workspace: show the live spatial integrity audit:
     - 0 Wall Collision Intersections
     - 0.40m Agent Radius Clearance Verified
     - Traversed Doorways: Executive Boardroom Double Doors
     - Octile Heuristic Cost: Fully Optimal.
- **Spoken Narration:**
  > "Now for our core pathfinding engine. The desktop navigation calculates an optimal walking path on a high-precision 0.4m grid using 8-directional A*. Notice how the path stays strictly on the floor, avoids all physical obstacles like walls and tables, and refuses to cut corner vertices. Furthermore, our independent Route Trust Inspector validates every segment chord against bounding boxes in real time, proving zero wall penetrations."

---

### Act 6: Multi-Floor Transition & Roaming Reset (3:20 – 4:00)
- **On Screen:** Floor switcher in the TopBar.
- **Action Sequence:**
  1. Click **Lvl 02 (R&D Labs)**. Show the smooth 480ms cross-fade transition and elevator announcement banner.
  2. Notice how Level 02 architecture, AI clusters, UX labs, and new default route update atomically.
  3. Click **"Clear Route"** in the navigation bar. Show the route disappearing and the avatar roaming freely with zero leftover artifacts.
- **Spoken Narration:**
  > "Switching floors updates the architectural environment atomically. POIs, obstacles, doorways, and routes are cleanly isolated to the active floor level. Clicking 'Clear Route' immediately dismisses all path geometry, returning the user to unguided free roaming."

---

### Act 7: Code Cleanliness, Test Suite & Conclusion (4:00 – 4:30)
- **On Screen:** Terminal showing `npm test` and `npm run lint` running live.
- **Action Sequence:**
  1. Run `npm test`: show 25 native Node tests passing in under 200ms.
  2. Show clean production build output (`npm run build`).
  3. Brief concluding remarks with Techfest IIT Bombay slide.
- **Spoken Narration:**
  > "Under the hood, GeoNexus is built with React 19, TypeScript, and Three.js. Our complete test suite covers POI validation, synonym indexing, corner-cut prevention, doorway portals, and geometric validation with a 100% pass rate. Thank you, judges — we look forward to Round 3 on-site at IIT Bombay!"

---

## Recording Checklist for Presenters
- [ ] Record in 1080p 60fps (OBS Studio recommended).
- [ ] Use Chrome or Chromium in full screen (`F11`).
- [ ] Keep system audio clear with clean microphone narration.
- [ ] Export final video as MP4 format named `GeoNexus_Round2_Demo.mp4` (~3m 45s).
