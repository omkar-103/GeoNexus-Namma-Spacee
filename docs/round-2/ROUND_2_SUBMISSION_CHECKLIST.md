# GeoNexus — Namma Space | Round 2 Submission Checklist
**Competition:** Techfest 2026–27 | IIT Bombay  
**Round:** Round 2: POIs & Navigation (Online)  
**Submission Deadline:** 30 November 2026  
**Finalist Announcement Date:** 7 December 2026  
**Google Drive Master Folder:** `GeoNexus_NammaSpace_Round2`  
**Required Drive Permission:** **"Anyone with the link can view"** (Public / Unrestricted)

---

## 1. Official Required Deliverables (Per Problem Statement Page 3)

| Deliverable | Official Requirement | Preparation Status | Location in Submission Package |
| :--- | :--- | :--- | :--- |
| **A. Updated Code Repository Link** | Document pointing to the repository branch containing POI and navigation implementations. | **READY** | `01_Updated_Code_Repository/Updated_Repository_Link.pdf` |
| **B. Live Web App Link** | Working URL demonstrating POI click interaction, spatial searches, and walkable floor paths. | **READY** | `02_Live_Web_Application/Live_Web_App_Access.pdf` (`https://geonexus-namma-space.vercel.app`) |
| **C. Demonstration Video** | 3 to 5-minute video showing search execution, POI interaction, and obstacle-aware path visualization. | **SCRIPT READY** | `03_Demonstration_Video/GeoNexus_Round2_Demo.mp4` (Script: `docs/round-2/ROUND_2_DEMO_SCRIPT.md`) |
| **D. Additional Links & Documentation** | Single organized master PDF for all supplementary technical documents and prototypes. | **READY** | `04_Additional_Links_and_Documentation/Additional_Links_and_Prototypes.pdf` |

---

## 2. Google Drive Submission Folder Structure

Ensure your Google Drive folder is organized exactly as follows:

```
GeoNexus_NammaSpace_Round2/
├── 01_Updated_Code_Repository/
│   └── Updated_Repository_Link.pdf
├── 02_Live_Web_Application/
│   └── Live_Web_App_Access.pdf
├── 03_Demonstration_Video/
│   └── GeoNexus_Round2_Demo.mp4 (3–5 min video)
└── 04_Additional_Links_and_Documentation/
    ├── Additional_Links_and_Prototypes.pdf (Master consolidated links)
    ├── ROUND_2_TECHNICAL_IMPLEMENTATION_REPORT.pdf
    └── Testing_and_Validation_Summary.pdf
```

> [!IMPORTANT]
> **No Loose Files Rule:** The official rules strictly state: *"Loose links or unorganized files inside the Drive folder will not be reviewed by judges."* All links and documents must reside inside organized sub-folders, accompanied by master PDFs.

---

## 3. Submission Documents Generated Locally

The following markdown source documents have been generated in your repository under `docs/round-2/submission-materials/` ready for export to PDF or inclusion in Google Docs:

1. `docs/round-2/submission-materials/01_Updated_Code_Repository/Updated_Repository_Link.md`
   - Repository URL: `https://github.com/omkar-103/GeoNexus-Namma-Spacee.git`
   - Working Branch: `round-2-poi-navigation`
   - Initial SHA: `5e51079`
   - Complete local build and test execution instructions
2. `docs/round-2/submission-materials/02_Live_Web_Application/Live_Web_App_Access.md`
   - Working live web viewer URL
   - Step-by-step judge walkthrough instructions
   - Recommended browsers (Chrome, Edge, Firefox desktop)
3. `docs/round-2/submission-materials/04_Additional_Links_and_Documentation/Additional_Links_and_Prototypes.md`
   - Consolidated master document linking code, live app, demo video, architectural reports, and test logs.

---

## 4. Final Pre-Submission Verification Checklist

Before posting the Google Drive link into the Techfest portal:

- [ ] **Branch Verification:** Ensure branch `round-2-poi-navigation` is pushed to GitHub (once you authorize push).
- [ ] **Incognito Live Test:** Open `https://geonexus-namma-space.vercel.app` in an incognito/private browser window with developer tools closed:
  - [ ] Page loads with 3D canvas visible and 60fps movement.
  - [ ] Search query "chai" returns Pantry & Cafeteria Lounge.
  - [ ] Search query "CR-310" returns Executive Conference Room.
  - [ ] Clicking "Navigate Here" computes a non-colliding route around walls.
  - [ ] "Clear Route" button dismisses the path cleanly.
  - [ ] Switching to Level 02 and Level 01 updates environments seamlessly.
- [ ] **Drive Permission Check:** Open the Google Drive link in a logged-out private browser window to confirm **"Anyone with the link can view"** works without requiring login.
- [ ] **Demo Video Duration:** Confirm `GeoNexus_Round2_Demo.mp4` is between 3:00 and 5:00 in length and has clean audio.
- [ ] **Portal Receipt:** Submit the Google Drive folder link on techfest.org under the Round 2 submission field and save a screenshot of the confirmation receipt.
