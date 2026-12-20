import {
  CENTER,
  DEFAULT_ANCHORS,
  PLAN_ORIGIN,
  MAIN_HALL_CORNERS,
  KE_HALLS,
  KE_LABS,
  LANDMARKS,
  venueCoords,
  normalizeVenueBuilding,
} from './config.js';
import { state, save } from './store.js';
import { $, esc, toast } from './utils.js';

let map;
let markers = [];

// Converts the old campus-plan pixel positions into approximate
// geographic positions around the campus centre.
const LAT_PER_PX = 0.0000022;
const LNG_PER_PX = 0.00000245;

function legacyPoint(x, y) {
  return [CENTER[0] + (543.5 - y) * LAT_PER_PX, CENTER[1] + (x - 384) * LNG_PER_PX];
}

export function anchorFor(building) {
  return state.anchors[building] || DEFAULT_ANCHORS[building] || null;
}

// Main, KE and PG blocks are positioned from their anchor point; everything
// else keeps the approximate plan-based position.
function campusPoint(x, y, building) {
  const anchor = anchorFor(building);
  const origin = PLAN_ORIGIN[building];
  if (anchor && origin) {
    return [
      anchor[0] + (origin[1] - y) * LAT_PER_PX,
      anchor[1] + (x - origin[0]) * LNG_PER_PX,
    ];
  }
  return legacyPoint(x, y);
}

function addMarker(name, building, floor, x, y, type = 'hall', extra = '') {
  const color =
    type === 'lab' ? '#16b8c8' :
    type === 'event' ? '#f59e0b' :
    type === 'landmark' ? '#8b5cf6' : '#4263eb';

  const label =
    type === 'hall' ? (name.match(/\d+/)?.[0] || 'H') :
    type === 'lab' ? 'L' :
    type === 'event' ? '★' : '•';

  const icon = L.divIcon({
    className: '',
    html: `<div style="background:${color};color:white;border:2px solid white;border-radius:50%;width:27px;height:27px;display:grid;place-items:center;box-shadow:0 2px 8px #17243a66;font-size:10px;font-weight:900">${label}</div>`,
    iconSize: [27, 27],
    iconAnchor: [13, 13],
  });

  const marker = L.marker(campusPoint(x, y, building), { icon }).bindPopup(
    `<div class="maplabel">${esc(name)}</div>
     <div style="font-size:12px;color:#64748b">${esc(building)}${floor ? ' · ' + esc(floor) + ' floor' : ''}</div>
     ${extra ? `<div style="font-size:12px;margin-top:5px">${esc(extra)}</div>` : ''}`
  );

  marker.meta = { building, floor, type };
  marker.addTo(map);
  markers.push(marker);
  return marker;
}

function addEventMarker(ev) {
  const building = normalizeVenueBuilding(ev.venue);
  const anchor = PLAN_ORIGIN[building] ? anchorFor(building) : null;
  const [x, y] = venueCoords(ev.venue);
  const icon = L.divIcon({
    className: '',
    html: '<div style="background:#f59e0b;color:white;border:2px solid white;border-radius:50%;width:28px;height:28px;display:grid;place-items:center">★</div>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  const marker = L.marker(anchor || legacyPoint(x, y), { icon }).bindPopup(
    `<b>${esc(ev.name)}</b><br>${esc(ev.venue)}<br>${esc(ev.date)} · ${esc(ev.time)}`
  );

  marker.meta = {
    building: normalizeVenueBuilding(ev.venue),
    floor: '',
    type: 'event',
  };
  marker.addTo(map);
  markers.push(marker);
}

export function initMap() {
  map = L.map('map', { scrollWheelZoom: true, zoomControl: true }).setView(CENTER, 18);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  buildMarkers();
  setTimeout(() => map.invalidateSize(), 150);
}

function clearMarkers() {
  markers.forEach((m) => map.hasLayer(m) && map.removeLayer(m));
  markers = [];
}

function buildMarkers() {
  for (let i = 1; i <= 32; i++) {
    const cluster = Math.floor((i - 1) / 8);
    const slot = (i - 1) % 8;
    const base = MAIN_HALL_CORNERS[cluster];
    const dx = [-24, -8, 8, 24, -24, -8, 8, 24][slot];
    const dy = slot < 4 ? -13 : 13;
    const floor = ['Ground', 'First', 'Second'][Math.floor((i - 1) / 11)];
    addMarker(`Lecture Hall ${i}`, 'Main Building', floor, base[0] + dx, base[1] + dy, 'hall');
  }

  KE_HALLS.forEach(([n, x, y]) =>
    addMarker(`KE Lecture Hall ${n}`, 'KE Block', n < 3 ? 'Ground' : 'First', x, y, 'hall')
  );
  KE_LABS.forEach(([n, x, y]) =>
    addMarker(`KE Lab ${n}`, 'KE Block', n < 3 ? 'Ground' : 'First', x, y, 'lab')
  );
  LANDMARKS.forEach(([name, building, floor, x, y, extra]) =>
    addMarker(name, building, floor, x, y, 'landmark', extra)
  );

  state.events.filter((e) => e.status === 'approved').forEach(addEventMarker);
  filterMarkers();
}

export function invalidateMap() {
  if (map) setTimeout(() => map.invalidateSize(), 100);
}

export function filterMarkers() {
  if (!map) return;
  const building = $('#buildingFilter').value;
  const floor = $('#floorFilter').value;

  markers.forEach((m) => {
    const matchesBuilding = building === 'all' || m.meta.building === building;
    const matchesFloor =
      floor === 'all' ||
      m.meta.floor === floor ||
      m.meta.type === 'event' ||
      m.meta.type === 'landmark';

    if (matchesBuilding && matchesFloor) {
      if (!map.hasLayer(m)) m.addTo(map);
    } else if (map.hasLayer(m)) {
      map.removeLayer(m);
    }
  });
}

export function rebuildEventMarkers() {
  markers
    .filter((m) => m.meta.type === 'event')
    .forEach((m) => {
      if (map.hasLayer(m)) map.removeLayer(m);
    });
  markers = markers.filter((m) => m.meta.type !== 'event');
  state.events.filter((e) => e.status === 'approved').forEach(addEventMarker);
  filterMarkers();
}

export function focusPlace(building) {
  $('#buildingFilter').value = building;
  $('#floorFilter').value = 'all';
  filterMarkers();

  const marker = markers.find((x) => x.meta.building === building);
  if (marker) {
    map.setView(marker.getLatLng(), 19);
    marker.openPopup();
  }
  $('.tabs .tab[data-tab="explore"]').click();
}

export function locateMe() {
  if (!navigator.geolocation) {
    return toast('Location is not supported by this browser.');
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const here = [pos.coords.latitude, pos.coords.longitude];
      map.setView(here, 19);
      L.marker(here).addTo(map).bindPopup('Your current location').openPopup();
    },
    () => toast('Could not access your location. Allow location permission and try again.'),
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

// ---- Admin: set the real position of each block ----------------------------

let calibrating = false;

function rebuildAllMarkers() {
  clearMarkers();
  buildMarkers();
}

function setCalibrating(on) {
  calibrating = on;
  $('#calibrateBar').style.display = on ? 'flex' : 'none';
  $('#map').style.cursor = on ? 'crosshair' : '';
}

export function bindCalibration() {
  $('#calibrateBtn').addEventListener('click', () => {
    setCalibrating(!calibrating);
    if (calibrating) toast('Pick a block, then click its exact position on the map.');
  });
  $('#calibrateDone').addEventListener('click', () => setCalibrating(false));

  $('#calibrateReset').addEventListener('click', () => {
    state.anchors = {};
    save();
    rebuildAllMarkers();
    toast('Block positions reset to defaults.');
  });

  map.on('click', (e) => {
    if (!calibrating || state.current?.role !== 'admin') return;
    const building = $('#calibrateBuilding').value;
    const lat = Number(e.latlng.lat.toFixed(6));
    const lng = Number(e.latlng.lng.toFixed(6));
    state.anchors[building] = [lat, lng];
    save();
    rebuildAllMarkers();
    map.setView([lat, lng], Math.max(map.getZoom(), 19));
    toast(`${building} placed at ${lat}, ${lng}`);
  });
}
