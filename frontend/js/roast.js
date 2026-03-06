// Fetch Claude roast from backend
// In dev (localhost), hit the backend directly; in prod, use relative /api (nginx proxies)
const API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ? 'http://localhost:8002/api'
  : '/api';

export async function fetchRoast(name, team, level) {
  try {
    const params = new URLSearchParams({ name, team, level });
    const resp = await fetch(`${API}/roast?${params}`, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    return data.roast || '';
  } catch (e) {
    // Fallback roasts if backend unreachable
    const fallbacks = [
      `${name} thinks ${team} is fast? Cute.`,
      `${team} called. They want their seat back, ${name}.`,
      `Even the pit wall is laughing at you, ${name}.`,
      `${name}: proving ${team} can go backwards.`,
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
}
