import subprocess
import shlex

LEVEL_NAMES = {
    1: "Monaco (day)",
    2: "Monza (day)",
    3: "Silverstone (overcast)",
    4: "Suzuka (dusk)",
    5: "Spa (rain)",
    6: "Singapore (night)",
}

SYSTEM = (
    "You are a witty 90s arcade game announcer. "
    "Roast the player in exactly 1-2 short sentences. "
    "PG-13, no profanity, kid-friendly but edgy. "
    "Reference their team name and driver name. "
    "Keep it under 120 characters total. Output only the roast, nothing else."
)


def generate_roast(name: str, team: str, level: int) -> str:
    level_name = LEVEL_NAMES.get(level, f"Level {level}")
    prompt = (
        f"{SYSTEM}\n\n"
        f"Player name: {name}. Team: {team}. Track: {level_name}. "
        "Give them a short roast."
    )
    try:
        result = subprocess.run(
            ["claude", "-p", prompt],
            capture_output=True,
            text=True,
            timeout=10,
        )
        text = result.stdout.strip()
        if text:
            return text
        raise RuntimeError(result.stderr or "empty response")
    except Exception:
        return f"{name} thinks they can drive? {team} fans deserve better!"
