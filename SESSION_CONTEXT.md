# F1 Arcade Racer — Session Context

## Status (2026-03-05)
Working local dev:
- Frontend: http://localhost:8080 (python3 -m http.server 8080 --directory frontend)
- Backend: http://localhost:8002 (uvicorn main:app --port 8002 from backend/)

## Key Architecture
- Pseudo-3D segment renderer (renderer.js) — flat road, painter's algorithm FAR→NEAR
- playerX in world units (±ROAD_WIDTH = ±2000 = road edges)
- playerRoadX = seg.worldX at player segment (camera follows road curve)
- CURVE_STRENGTH=120 in tracks.js — worldX accumulated per segment
- sz = screenW (road half-width px) passed to all sprite functions for scaling
- Sprites drawn procedurally — no external image files
- Web Audio API for engine/SFX — no external audio files
- Backend: FastAPI + SQLite, roast via `claude -p` subprocess

## Completed
- Pseudo-3D road renderer with correct projection math
- 6 tracks with scenery per circuit (Monaco armco/buildings, Monza grandstands/trees, etc.)
- N64-style graphics + AI racing opponents (next session)
- WASD disabled during name input (checks document.activeElement)
- ESC key + ✕ MENU button exits race
- Claude CLI roast during countdown
- Leaderboard GET/POST to SQLite backend
- Side-to-side: STEER_SPEED=7000, lean=50px offset

## Next / In-Progress
- N64-style graphics (brighter saturated palettes, better sprites)
- AI racers that race (dynamic cars with z/x/speed, not static obstacles)
- Race length ~60 seconds (300 segs × 200 units, maxSpeed 1300-1700)
- Camera behind car — show more road ahead (car at H*0.78, CAMERA_HEIGHT=700)
