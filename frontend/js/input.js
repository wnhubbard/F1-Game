// Input state — only active when not typing in a text field
export const keys = { up: false, down: false, left: false, right: false };

const MAP = {
  ArrowUp: 'up',    KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

function isTyping() {
  const el = document.activeElement;
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
}

// Wire an on-screen button to a keys entry.
// Uses touchstart/touchend/touchcancel so multi-touch works:
// holding GAS while touching STEER fires both independently.
function bindTouchBtn(id, keyName) {
  const btn = document.getElementById(id);
  if (!btn) return;

  const press = (e) => {
    e.preventDefault();
    keys[keyName] = true;
    btn.classList.add('pressed');
  };
  const release = (e) => {
    e.preventDefault();
    keys[keyName] = false;
    btn.classList.remove('pressed');
  };

  btn.addEventListener('touchstart',  press,   { passive: false });
  btn.addEventListener('touchend',    release, { passive: false });
  btn.addEventListener('touchcancel', release, { passive: false });

  // Mouse fallback so the touch layout can be tested on desktop
  btn.addEventListener('mousedown',  press);
  btn.addEventListener('mouseup',    release);
  btn.addEventListener('mouseleave', release);
}

export function initInput() {
  // ── Keyboard ──────────────────────────────────────────────────────────────
  window.addEventListener('keydown', e => {
    if (isTyping()) return;
    const k = MAP[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
  });

  window.addEventListener('keyup', e => {
    if (isTyping()) return;
    const k = MAP[e.code];
    if (k) { keys[k] = false; }
  });

  // ── On-screen touch buttons ───────────────────────────────────────────────
  bindTouchBtn('btn-left',  'left');
  bindTouchBtn('btn-right', 'right');
  bindTouchBtn('btn-gas',   'up');
  bindTouchBtn('btn-brake', 'down');
}
