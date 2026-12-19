import { $ } from './utils.js';
import { initMap, invalidateMap, filterMarkers, focusPlace, locateMe } from './map.js';
import { bindAuth, updateAuthUI } from './auth.js';
import { bindEvents, renderEvents } from './events.js';
import { bindSocial, renderPeople, renderSocial, renderProfile } from './social.js';

function renderAll() {
  renderEvents();
  renderPeople();
  renderSocial();
  renderProfile();
}

function handleAuthChange() {
  updateAuthUI(handleAuthChange);
  renderAll();
}

// Tabs
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
    tab.classList.add('active');
    $(`#${tab.dataset.tab}`).classList.add('active');
    if (tab.dataset.tab === 'explore') invalidateMap();
  });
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

// Boot
initMap();
handleAuthChange();