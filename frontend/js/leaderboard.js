// Leaderboard API client
const API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ? 'http://localhost:8002/api'
  : '/api';

export async function getLeaderboard(level) {
  try {
    const resp = await fetch(`${API}/leaderboard?level=${level}`);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return await resp.json();
  } catch (e) {
    return [];
  }
}

export async function postScore(name, team, level, time_ms) {
  try {
    const resp = await fetch(`${API}/leaderboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, team, level, time_ms }),
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return await resp.json();  // { rank, message }
  } catch (e) {
    return { rank: null };
  }
}

// Format time_ms as M:SS.mmm
export function formatTime(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

// Render leaderboard entries into #lb-table
export function renderLeaderboard(rows, highlightName) {
  const table = document.getElementById('lb-table');
  if (!rows.length) {
    table.innerHTML = '<div style="text-align:center;padding:20px;color:#666;font-size:8px">NO TIMES YET</div>';
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];
  table.innerHTML = rows.map((row, i) => {
    const rank = i + 1;
    const rankStr = rank <= 3 ? medals[rank - 1] : `#${rank}`;
    const isTop = rank <= 3;
    const isHighlight = row.name.toUpperCase() === (highlightName || '').toUpperCase();
    return `
      <div class="lb-row ${isHighlight ? 'highlight' : ''}">
        <span class="lb-rank ${isTop ? 'top3' : ''}">${rankStr}</span>
        <span class="lb-name">${escHtml(row.name.toUpperCase())}</span>
        <span class="lb-team" style="font-size:6px">${escHtml(row.team)}</span>
        <span class="lb-time">${formatTime(row.time_ms)}</span>
      </div>`;
  }).join('');
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
