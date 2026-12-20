export const $ = (selector) => document.querySelector(selector);

export function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.style.display = 'block';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    el.style.display = 'none';
  }, 2500);
}

export function eventStart(ev) {
  return new Date(`${ev.date}T${ev.time || '00:00'}`);
}

export function hasStarted(ev) {
  return eventStart(ev) <= new Date();
}

// Registration stays open until the end of the event day.
export function registrationOpen(ev) {
  const endOfDay = new Date(`${ev.date}T23:59:59`);
  return endOfDay >= new Date();
}

export function formatDate(dateStr) {
  const d = new Date(`${dateStr}T00:00`);
  return Number.isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
