import {
  CENTER,
  MAIN_HALL_CORNERS,
  KE_HALLS,
  KE_LABS,
  LANDMARKS,
  venueCoords,
  normalizeVenueBuilding,
} from './config.js';
import { state } from './store.js';
import { $, esc, toast } from './utils.js';

let map;
let markers = [];

// Converts the old campus-plan pixel positions into approximate
// geographic positions around the campus centre.
function campusPoint(x, y) {
  const lat = CENTER[0] + (543.5 - y) * 0.0000022;
  const lng = CENTER[1] + (x - 384) * 0.00000245;
  return [lat, lng];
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

  const marker = L.marker(campusPoint(x, y), { icon }).bindPopup(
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
  const [x, y] = venueCoords(ev.venue);
  const icon = L.divIcon({
    className: '',
    html: '<div style="background:#f59e0b;color:white;border:2px solid white;border-radius:50%;width:28px;height:28px;display:grid;place-items:center">★</div>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  const marker = L.marker(campusPoint(x, y), { icon }).bindPopup(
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
  setTimeout(() => map.invalidateSize(), 150);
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