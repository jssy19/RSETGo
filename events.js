import { normalizeVenueBuilding } from './config.js';
import { state, save } from './store.js';
import { $, esc, toast, registrationOpen } from './utils.js';
import { findReg, regCount, registerForEvent } from './attendance.js';
import { focusPlace, rebuildEventMarkers } from './map.js';

function eventCard(ev, isAdmin = false) {
  const badgeClass =
    ev.status === 'approved' ? 'tag-approved' :
    ev.status === 'pending' ? 'tag-pending' : 'tag-rejected';

  const adminActions = isAdmin && ev.status === 'pending'
    ? `<div class="eventitem-actions">
         <button class="btn primary" data-approve="${ev.id}" type="button">Approve</button>
         <button class="btn danger" data-reject="${ev.id}" type="button">Reject</button>
       </div>`
    : '';

  let registration = '';
  if (ev.status === 'approved' && state.current?.role === 'student') {
    const reg = findReg(ev.id, state.current.id);
    registration = reg
      ? `<div class="eventitem-actions"><span class="tag tag-approved">${reg.status === 'attended' ? 'Attended' : 'Registered'}</span></div>`
      : registrationOpen(ev)
        ? `<div class="eventitem-actions"><button class="btn primary" data-register="${ev.id}" type="button">Register</button></div>`
        : '<div class="eventitem-actions"><span class="tag">Registration closed</span></div>';
  }
  const registered = ev.status === 'approved' ? ` · ${regCount(ev.id)} registered` : '';

  return `
    <div class="eventitem">
      <div class="eventitem-head">
        <b>${esc(ev.name)}</b>
        <span class="tag ${badgeClass}">${esc(ev.status)}</span>
      </div>
      <small>${esc(ev.category)} · ${esc(ev.venue)} · ${esc(ev.date)} at ${esc(ev.time)}${registered}</small>
      <p class="eventitem-desc">${esc(ev.description || 'No description provided.')}</p>
      ${adminActions}
      ${registration}
    </div>
  `;
}

export function renderEvents() {
  const approved = state.events.filter((e) => e.status === 'approved');
  const pending = state.events.filter((e) => e.status === 'pending');

  $('#publicEvents').innerHTML = approved.length
    ? approved.map((e) => eventCard(e)).join('')
    : '<div class="empty">No approved events yet. Check back soon!</div>';

  $('#sideEvents').innerHTML = approved.length
    ? approved
        .slice(0, 3)
        .map(
          (e) => `
          <div class="eventitem" data-focus="${esc(normalizeVenueBuilding(e.venue))}">
            <b>${esc(e.name)}</b>
            <small>${esc(e.date)} · ${esc(e.venue)}</small>
          </div>`
        )
        .join('')
    : '<div class="empty">No approved events yet.</div>';

  $('#eventCount').textContent = approved.length;

  $('#pendingEvents').innerHTML = pending.length
    ? pending.map((e) => eventCard(e, true)).join('')
    : '<div class="empty">Nothing waiting for review.</div>';

  $('#inviteEvent').innerHTML = approved.length
    ? approved.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')
    : '<option value="">No approved events yet</option>';
}

export function bindEvents(renderAll) {
  $('#eventForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.current || state.current.role !== 'student') {
      return toast('Sign in with a student account to submit an event.');
    }
    const data = Object.fromEntries(new FormData(e.target));
    state.events.push({
      ...data,
      id: crypto.randomUUID(),
      owner: state.current.id,
      status: 'pending',
    });
    save();
    e.target.reset();
    renderAll();
    toast('Event sent for admin verification.');
  });

  $('#publicEvents').addEventListener('click', (e) => {
    const id = e.target.closest('[data-register]')?.dataset.register;
    if (!id) return;
    registerForEvent(id);
    renderAll();
  });

  $('#pendingEvents').addEventListener('click', (e) => {
    if (state.current?.role !== 'admin') return;
    const approveId = e.target.dataset.approve;
    const rejectId = e.target.dataset.reject;

    if (approveId) {
      const ev = state.events.find((x) => x.id === approveId);
      if (!ev) return;
      ev.status = 'approved';
      save();
      renderAll();
      rebuildEventMarkers();
      toast('Event approved and added to the map.');
    } else if (rejectId) {
      const ev = state.events.find((x) => x.id === rejectId);
      if (!ev) return;
      ev.status = 'rejected';
      save();
      renderAll();
      toast('Event rejected.');
    }
  });

  $('#sideEvents').addEventListener('click', (e) => {
    const item = e.target.closest('[data-focus]');
    if (item) focusPlace(item.dataset.focus);
  });
}