import { $ } from './utils.js';
import { state } from './store.js';
import {
  initMap,
  invalidateMap,
  filterMarkers,
  focusPlace,
  locateMe,
  bindCalibration,
} from './map.js';
import { bindAuth, updateAuthUI } from './auth.js';
import { bindEvents, renderEvents } from './events.js';
import { bindSocial, renderPeople, renderSocial, renderProfile } from './social.js';
import { bindAttendance, renderAttendance, renderMyEvents } from './attendance.js';

function renderAll() {
  renderEvents();
  renderPeople();
  renderSocial();
  renderProfile();
  renderMyEvents();
  renderAttendance();
}

function showTab(name) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.section').forEach((s) => s.classList.toggle('active', s.id === name));
  if (name === 'explore') invalidateMap();
}

// Tabs that the current role cannot see must not stay open after sign in/out.
function keepTabValid() {
  const active = document.querySelector('.tab.active');
  if (active && getComputedStyle(active).display === 'none') showTab('explore');
}

function handleAuthChange() {
  updateAuthUI(handleAuthChange);
  keepTabValid();
  if (!state.current) showTab('explore');
  renderAll();
}

// Tabs
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => showTab(tab.dataset.tab));
});

// Map controls & quick guide
$('#buildingFilter').addEventListener('change', filterMarkers);
$('#floorFilter').addEventListener('change', filterMarkers);
$('#locateBtn').addEventListener('click', locateMe);

document.querySelectorAll('.side [data-focus]').forEach((item) => {
  item.addEventListener('click', () => focusPlace(item.dataset.focus));
});

// Feature bindings
bindAuth(handleAuthChange);
bindEvents(renderAll);
bindSocial(renderAll);
bindAttendance(renderAll);

// Boot
initMap();
bindCalibration();
handleAuthChange();
