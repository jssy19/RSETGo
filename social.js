import { state, save } from './store.js';
import { $, esc, toast } from './utils.js';

function isFriend(userId) {
  return state.friendships.some(
    (f) =>
      (f.a === state.current.id && f.b === userId) ||
      (f.b === state.current.id && f.a === userId)
  );
}

export function renderPeople() {
  const query = ($('#friendSearch')?.value || '').toLowerCase();
  if (!state.current || state.current.role === 'admin') {
    $('#peopleList').innerHTML = '';
    return;
  }

  const list = state.users.filter(
    (u) =>
      u.id !== state.current.id &&
      (u.name.toLowerCase().includes(query) || u.email.includes(query))
  );

  $('#peopleList').innerHTML = list.length
    ? list
        .map((u) => {
          const sent = state.requests.some(
            (r) => r.from === state.current.id && r.to === u.id && r.status === 'pending'
          );
          const incoming = state.requests.some(
            (r) => r.from === u.id && r.to === state.current.id && r.status === 'pending'
          );

          const action = isFriend(u.id)
            ? '<span class="tag">Friends</span>'
            : incoming
              ? '<span class="tag">Sent you a request</span>'
              : sent
                ? '<span class="tag">Requested</span>'
                : `<button class="btn soft" data-request="${u.id}" type="button">＋ Add</button>`;

          return `
            <div class="friendrow">
              <div class="person">
                <div class="avatar">${esc(u.name[0]?.toUpperCase() || 'S')}</div>
                <div><b>${esc(u.name)}</b><small>${esc(u.email)}</small></div>
              </div>
              ${action}
            </div>`;
        })
        .join('')
    : '<div class="empty">No matching students found.</div>';
}

export function renderSocial() {
  if (!state.current || state.current.role === 'admin') {
    $('#requestsList').innerHTML = $('#friendsList').innerHTML = $('#invitesList').innerHTML = '';
    return;
  }

  const incoming = state.requests.filter(
    (r) => r.to === state.current.id && r.status === 'pending'
  );
  $('#requestsList').innerHTML = incoming.length
    ? incoming
        .map((r) => {
          const user = state.users.find((x) => x.id === r.from);
          return `
            <div class="friendrow">
              <div class="person">
                <div class="avatar">${esc(user?.name[0] || 'S')}</div>
                <b>${esc(user?.name || 'Student')}</b>
              </div>
              <button class="btn primary" data-accept="${r.id}" type="button">Accept</button>
            </div>`;
        })
        .join('')
    : '<div class="empty">No new requests.</div>';

  const friends = state.friendships
    .filter((f) => f.a === state.current.id || f.b === state.current.id)
    .map((f) => state.users.find((u) => u.id === (f.a === state.current.id ? f.b : f.a)))
    .filter(Boolean);

  $('#friendsList').innerHTML = friends.length
    ? friends
        .map(
          (u) => `
          <div class="friendrow">
            <div class="person">
              <div class="avatar">${esc(u.name[0])}</div>
              <b>${esc(u.name)}</b>
            </div>
            <span class="tag">Connected</span>
          </div>`
        )
        .join('')
    : '<div class="empty">Your accepted friends will appear here.</div>';

  const invites = state.invites.filter((i) => i.to === state.current.id);
  $('#invitesList').innerHTML = invites.length
    ? invites
        .map(
          (i) => `
          <div class="eventitem">
            <b>${esc(i.eventName)}</b>
            <small>From ${esc(i.fromName)} · ${esc(i.message || 'You are invited!')}</small>
          </div>`
        )
        .join('')
    : '<div class="empty">No group invites yet.</div>';
}

export function renderProfile() {
  if (!state.current || state.current.role === 'admin') {
    $('#profileInfo').innerHTML = '';
    return;
  }

  const friendCount = state.friendships.filter(
    (f) => f.a === state.current.id || f.b === state.current.id
  ).length;
  const submittedCount = state.events.filter((e) => e.owner === state.current.id).length;
  const attendedCount = state.regs.filter(
    (r) => r.userId === state.current.id && r.status === 'attended'
  ).length;
  const registeredCount = state.regs.filter((r) => r.userId === state.current.id).length;

  $('#profileInfo').innerHTML = `
    <div class="person profile-head">
      <div class="avatar avatar-lg">${esc(state.current.name[0])}</div>
      <div><b>${esc(state.current.name)}</b><small>${esc(state.current.email)}</small></div>
    </div>
    <div class="statgrid">
      <div class="stat"><b>${friendCount}</b><span>Friends</span></div>
      <div class="stat"><b>${submittedCount}</b><span>Events submitted</span></div>
      <div class="stat"><b>${registeredCount}</b><span>Events registered</span></div>
      <div class="stat"><b>${attendedCount}</b><span>Events attended</span></div>
    </div>`;
}

export function bindSocial(renderAll) {
  $('#friendSearch').addEventListener('input', renderPeople);

  $('#peopleList').addEventListener('click', (e) => {
    const targetId = e.target.dataset.request;
    if (!targetId) return;
    if (!state.current || state.current.role !== 'student') return;
    state.requests.push({
      id: crypto.randomUUID(),
      from: state.current.id,
      to: targetId,
      status: 'pending',
    });
    save();
    renderAll();
    toast('Friend request sent.');
  });

  $('#requestsList').addEventListener('click', (e) => {
    const requestId = e.target.dataset.accept;
    if (!requestId) return;
    const req = state.requests.find((x) => x.id === requestId);
    if (!req) return;
    req.status = 'accepted';
    state.friendships.push({ a: req.from, b: req.to });
    save();
    renderAll();
  });

  $('#inviteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.current || state.current.role !== 'student') return;
    const data = Object.fromEntries(new FormData(e.target));
    const ev = state.events.find((x) => x.id === data.event);
    if (!ev) return toast('No approved event selected.');

    const friendIds = state.friendships
      .filter((f) => f.a === state.current.id || f.b === state.current.id)
      .map((f) => (f.a === state.current.id ? f.b : f.a));

    if (!friendIds.length) return toast('Add friends before sending a group invite.');

    friendIds.forEach((id) =>
      state.invites.push({
        id: crypto.randomUUID(),
        to: id,
        eventName: ev.name,
        fromName: state.current.name,
        message: data.message,
      })
    );
    save();
    e.target.reset();
    renderSocial();
    toast(`Group invite sent to ${friendIds.length} friend(s).`);
  });
}