# F1 Arcade Racer

Browser-based pseudo-3D arcade racing (Cruisin' USA style) with 2025 F1 aesthetics.

## Quick Start (local dev)

```bash
# Backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add your ANTHROPIC_API_KEY
uvicorn main:app --reload --port 8001

# Frontend (new terminal)
python3 -m http.server 8080 --directory frontend
# Open http://localhost:8080
```

## Deploy to server

```bash
# 1. Rsync files
rsync -avz --exclude='.env' --exclude='__pycache__' --exclude='venv' \
  ~/F1-Game/ will@10.0.1.55:~/F1-Game/

# 2. On server: install backend + service
ssh will@10.0.1.55 << 'EOF'
cd ~/F1-Game/backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
# copy .env with ANTHROPIC_API_KEY
cp ~/F1-Game/deploy/f1game-backend.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now f1game-backend.service
EOF

# 3. Nginx (run as root)
sudo cp ~/F1-Game/deploy/nginx-f1game.conf /etc/nginx/sites-enabled/f1game
sudo nginx -t && sudo systemctl reload nginx

# 4. Cloudflare tunnel: add route f1game.williamhubbard.com → localhost:80
```

## Controls

| Key | Action |
|-----|--------|
| W / ↑ | Accelerate |
| S / ↓ | Brake |
| A / ← | Steer left |
| D / → | Steer right |

## Tracks

1. Monaco (day) ★ — gentle chicanes
2. Monza (day) ★★ — long straights, heavy traffic
3. Silverstone (overcast) ★★★ — flowing curves
4. Suzuka (dusk) ★★★★ — esses + hairpin
5. Spa (rain) ★★★★★ — reduced visibility
6. Singapore (night) ★★★★★★ — tight walls, neon obstacles
