const ICONS = {
  success: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7.5" stroke="currentColor" stroke-opacity="0.4"/><path d="M4.5 8.5l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  error:   `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7.5" stroke="currentColor" stroke-opacity="0.4"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  info:    `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7.5" stroke="currentColor" stroke-opacity="0.4"/><path d="M8 7v4M8 5.5v.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  warning: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2L14.5 13.5H1.5L8 2Z" stroke="currentColor" stroke-opacity="0.4" stroke-width="1"/><path d="M8 6.5v3M8 11v.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
};
 
const COLORS = {
  success: { bg: '#1a2e1a', border: '#2d5a2d', text: '#7ec87e' },
  error:   { bg: '#2e1a1a', border: '#5a2d2d', text: '#e07070' },
  info:    { bg: '#1a1f2e', border: '#2d3d5a', text: '#7096e0' },
  warning: { bg: '#2e2510', border: '#5a4a1a', text: '#e0b840' },
};
 
function getContainer() {
  let c = document.getElementById('tc-toast-container');
  if (!c) {
    c = document.createElement('div');
    c.id = 'tc-toast-container';
    Object.assign(c.style, {
      position: 'fixed',
      bottom: '90px',        // encima del bottom-nav
      right: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      zIndex: '99999',
      pointerEvents: 'none',
    });
    document.body.appendChild(c);
  }
  return c;
}
 
function show(type, message, duration = 3500) {
  const color = COLORS[type];
  const container = getContainer();
 
  const el = document.createElement('div');
  Object.assign(el.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    borderRadius: '14px',
    border: `1px solid ${color.border}`,
    background: color.bg,
    color: color.text,
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: '500',
    minWidth: '220px',
    maxWidth: '320px',
    pointerEvents: 'all',
    cursor: 'default',
    animation: 'tcToastIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
    backdropFilter: 'blur(8px)',
  });
 
  el.innerHTML = `
    <span style="flex-shrink:0;color:${color.text}">${ICONS[type]}</span>
    <span style="flex:1;line-height:1.4">${message}</span>
    <button style="background:none;border:none;color:${color.text};opacity:0.6;cursor:pointer;padding:0;font-size:16px;line-height:1;flex-shrink:0" aria-label="cerrar">✕</button>
  `;
 
  // Inyectar keyframes solo una vez
  if (!document.getElementById('tc-toast-styles')) {
    const style = document.createElement('style');
    style.id = 'tc-toast-styles';
    style.textContent = `
      @keyframes tcToastIn  { from { transform: translateX(30px) scale(0.95); opacity: 0; } to { transform: translateX(0) scale(1); opacity: 1; } }
      @keyframes tcToastOut { to   { transform: translateX(30px) scale(0.95); opacity: 0; } }
    `;
    document.head.appendChild(style);
  }
 
  const dismiss = () => {
    el.style.animation = 'tcToastOut 0.2s ease forwards';
    setTimeout(() => el.remove(), 200);
  };
 
  el.querySelector('button').addEventListener('click', dismiss);
  container.appendChild(el);
 
  const timer = setTimeout(dismiss, duration);
  el.addEventListener('mouseenter', () => clearTimeout(timer));
  el.addEventListener('mouseleave', () => setTimeout(dismiss, 1200));
 
  return el;
}
 
export const toast = {
  success: (msg, ms) => show('success', msg, ms),
  error:   (msg, ms) => show('error',   msg, ms),
  info:    (msg, ms) => show('info',    msg, ms),
  warning: (msg, ms) => show('warning', msg, ms),
};