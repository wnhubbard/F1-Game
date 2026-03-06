import os
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from database import init_db, get_leaderboard, insert_score
from roast import generate_roast

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")

app = FastAPI(title="F1 Game API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    init_db()


class ScoreIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=35)
    team: str = Field(..., min_length=1, max_length=30)
    level: int = Field(..., ge=1, le=6)
    time_ms: int = Field(..., gt=0)


@app.get("/api/leaderboard")
def leaderboard(level: int = Query(..., ge=1, le=6)):
    return get_leaderboard(level)


@app.post("/api/leaderboard")
def post_score(score: ScoreIn):
    rank = insert_score(score.name, score.team, score.level, score.time_ms)
    return {"rank": rank, "message": "Score saved"}


@app.get("/api/roast")
def roast(
    name: str = Query(..., max_length=35),
    team: str = Query(..., max_length=30),
    level: int = Query(..., ge=1, le=6),
):
    text = generate_roast(name, team, level)
    return {"roast": text}


@app.get("/health")
def health():
    return {"status": "ok"}


# Serve frontend — must be last so API routes take priority
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="static")
