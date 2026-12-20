import { state, save } from './store.js';
import { $, esc, toast, hasStarted, formatDate } from './utils.js';

// ---- helpers ---------------------------------------------------------------

export function findReg(eventId, userId) {
  return state.regs.find((r) => r.eventId === eventId && r.userId === userId);
}

export function regCount(eventId) {
  return state.regs.filter((r) => r.eventId === eventId).length;
}

function findFeedback(eventId, userId) {
  return state.feedback.find((f) => f.eventId === eventId && f.userId === userId);
}

const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

// ---- registration (student) -----------------------------------------------

export function registerForEvent(eventId) {
  const user = state.current;
  if (!user || user.role !== 'student') return toast('Sign in with a student account to register.');
  const ev = state.events.find((e) => e.id === eventId && e.status === 'approved');
  if (!ev) return toast('Only approved events are open for registration.');
  if (findReg(eventId, user.id)) return toast('You are already registered.');

  state.regs.push({
    id: crypto.randomUUID(),
    eventId,
    userId: user.id,
    name: user.name,
    email: user.email,
    status: 'registered', // registered -> attended
    registeredAt: new Date().toISOString(),
  });
  save();
  toast(`Registered for ${ev.name}.`);
}

export function cancelRegistration(eventId) {
  const user = state.current;
  const reg = user && findReg(eventId, user.id);
  if (!reg) return;
  if (reg.status === 'attended') return toast('Attendance is already confirmed.');
  state.regs = state.regs.filter((r) => r !== reg);
  save();
  toast('Registration cancelled.');
}

// ---- student profile: my events, certificates, feedback -------------------

export function renderMyEvents() {
  const box = $('#myEvents');
  if (!box) return;
  if (!state.current || state.current.role !== 'student') {
    box.innerHTML = '';
    return;
  }

  const mine = state.regs.filter((r) => r.userId === state.current.id);
  if (!mine.length) {
    box.innerHTML = '<div class="empty">You have not registered for any events yet. Open the Events tab to enroll.</div>';
    return;
  }

  box.innerHTML = mine
    .map((r) => {
      const ev = state.events.find((e) => e.id === r.eventId);
      if (!ev) return '';
      const attended = r.status === 'attended';
      const fb = findFeedback(ev.id, state.current.id);

      const actions = attended
        ? `<div class="eventitem-actions">
             <button class="btn primary" data-cert="${ev.id}" type="button">Certificate</button>
             ${fb
               ? `<span class="tag tag-approved">Feedback sent · ${stars(fb.rating)}</span>`
               : `<button class="btn soft" data-feedback="${ev.id}" type="button">Give feedback</button>`}
           </div>`
        : `<div class="eventitem-actions">
             <span class="tag tag-pending">Attendance not confirmed yet</span>
             <button class="btn danger" data-cancel="${ev.id}" type="button">Cancel</button>
           </div>`;

      return `
        <div class="eventitem static">
          <div class="eventitem-head">
            <b>${esc(ev.name)}</b>
            <span class="tag ${attended ? 'tag-approved' : 'tag-pending'}">${attended ? 'Attended' : 'Registered'}</span>
          </div>
          <small>${esc(ev.venue)} · ${esc(formatDate(ev.date))} at ${esc(ev.time)}</small>
          ${actions}
        </div>`;
    })
    .join('');
}

// ---- admin: attendance + feedback -----------------------------------------

export function renderAttendance() {
  const list = $('#attendanceList');
  const summary = $('#feedbackSummary');
  if (!list || !summary) return;
  if (state.current?.role !== 'admin') {
    list.innerHTML = summary.innerHTML = '';
    return;
  }

  const approved = state.events.filter((e) => e.status === 'approved');

  list.innerHTML = approved.length
    ? approved
        .map((ev) => {
          const regs = state.regs.filter((r) => r.eventId === ev.id);
          const started = hasStarted(ev);
          const rows = regs.length
            ? regs
                .map((r) => {
                  const attended = r.status === 'attended';
                  const action = attended
                    ? '<span class="tag tag-approved">Attended</span>'
                    : `<button class="btn primary" data-attend="${r.id}" type="button" ${started ? '' : 'disabled'}>Mark attended</button>`;
                  return `
                    <div class="friendrow">
                      <div class="person">
                        <div class="avatar">${esc(r.name[0]?.toUpperCase() || 'S')}</div>
                        <div><b>${esc(r.name)}</b><small>${esc(r.email)}</small></div>
                      </div>
                      ${action}
                    </div>`;
                })
                .join('')
            : '<div class="empty">No students registered yet.</div>';
          const attendedCount = regs.filter((r) => r.status === 'attended').length;
          return `
            <div class="eventitem static">
              <div class="eventitem-head">
                <b>${esc(ev.name)}</b>
                <span class="tag">${attendedCount}/${regs.length} attended</span>
              </div>
              <small>${esc(ev.venue)} · ${esc(formatDate(ev.date))} at ${esc(ev.time)}${started ? '' : ' · attendance opens when the event starts'}</small>
              <div class="spaced-top">${rows}</div>
            </div>`;
        })
        .join('')
    : '<div class="empty">No approved events yet.</div>';

  summary.innerHTML = approved.some((ev) => state.feedback.some((f) => f.eventId === ev.id))
    ? approved
        .map((ev) => {
          const items = state.feedback.filter((f) => f.eventId === ev.id);
          if (!items.length) return '';
          const avg = (items.reduce((sum, f) => sum + f.rating, 0) / items.length).toFixed(1);
          return `
            <div class="eventitem static">
              <div class="eventitem-head">
                <b>${esc(ev.name)}</b>
                <span class="tag tag-approved">${avg} / 5 · ${items.length} response${items.length > 1 ? 's' : ''}</span>
              </div>
              ${items
                .map(
                  (f) => `
                <p class="eventitem-desc"><b class="inline">${esc(f.name)}</b> · ${stars(f.rating)}
                  ${f.comments ? `<br>Comments: ${esc(f.comments)}` : ''}
                  ${f.suggestions ? `<br>Suggestions: ${esc(f.suggestions)}` : ''}</p>`
                )
                .join('')}
            </div>`;
        })
        .join('')
    : '<div class="empty">No feedback submitted yet.</div>';
}

// ---- certificate -----------------------------------------------------------

function openCertificate(eventId) {
  const user = state.current;
  const reg = user && findReg(eventId, user.id);
  const ev = state.events.find((e) => e.id === eventId);
  if (!reg || reg.status !== 'attended' || !ev) {
    return toast('Certificates are available once your attendance is confirmed.');
  }
  const certId = `RSETGO-${ev.id.slice(0, 6).toUpperCase()}-${user.id.slice(0, 6).toUpperCase()}`;

  $('#certSheet').innerHTML = `
    <div class="cert-border">
      <div class="cert-brand">RSETGo</div>
      <div class="cert-kicker">Certificate of Participation</div>
      <p class="cert-line">This is to certify that</p>
      <div class="cert-name">${esc(user.name)}</div>
      <p class="cert-line">participated in</p>
      <div class="cert-event">${esc(ev.name)}</div>
      <p class="cert-line">held on ${esc(formatDate(ev.date))} at ${esc(ev.venue)},<br>Rajagiri School of Engineering &amp; Technology.</p>
      <div class="cert-foot">Certificate ID: ${esc(certId)}</div>
    </div>`;
  $('#certModal').style.display = 'flex';
}

// ---- feedback --------------------------------------------------------------

let feedbackEventId = null;
let rating = 0;

function paintStars() {
  document.querySelectorAll('#fbStars [data-star]').forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.star) <= rating);
  });
}

function openFeedback(eventId) {
  const ev = state.events.find((e) => e.id === eventId);
  const reg = findReg(eventId, state.current?.id);
  if (!ev || !reg || reg.status !== 'attended') {
    return toast('Feedback opens once your attendance is confirmed.');
  }
  feedbackEventId = eventId;
  rating = 0;
  paintStars();
  $('#feedbackForm').reset();
  $('#fbEvent').textContent = ev.name;
  $('#feedbackModal').style.display = 'flex';
}

// ---- wiring ----------------------------------------------------------------

export function bindAttendance(renderAll) {
  // student: certificate / feedback / cancel
  $('#myEvents').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.cert) openCertificate(t.dataset.cert);
    else if (t.dataset.feedback) openFeedback(t.dataset.feedback);
    else if (t.dataset.cancel) {
      cancelRegistration(t.dataset.cancel);
      renderAll();
    }
  });

  // admin: mark attended
  $('#attendanceList').addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.attend;
    if (!id || state.current?.role !== 'admin') return;
    const reg = state.regs.find((r) => r.id === id);
    const ev = reg && state.events.find((x) => x.id === reg.eventId);
    if (!reg || !ev) return;
    if (!hasStarted(ev)) return toast('Attendance can be marked once the event has started.');
    reg.status = 'attended';
    reg.attendedAt = new Date().toISOString();
    save();
    renderAll();
    toast(`${reg.name} marked as attended.`);
  });

  // certificate modal
  $('#certPrint').addEventListener('click', () => window.print());
  $('#certClose').addEventListener('click', () => {
    $('#certModal').style.display = 'none';
  });

  // feedback modal
  $('#fbStars').addEventListener('click', (e) => {
    const n = Number(e.target.closest('[data-star]')?.dataset.star);
    if (!n) return;
    rating = n;
    paintStars();
  });
  const closeFeedback = () => {
    $('#feedbackModal').style.display = 'none';
  };
  $('#fbClose').addEventListener('click', closeFeedback);

  $('#feedbackForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.current || !feedbackEventId) return;
    if (rating < 1 || rating > 5) return toast('Please choose a rating from 1 to 5.');
    if (findFeedback(feedbackEventId, state.current.id)) {
      closeFeedback();
      return toast('You have already sent feedback for this event.');
    }
    const fd = new FormData(e.target);
    state.feedback.push({
      id: crypto.randomUUID(),
      eventId: feedbackEventId,
      userId: state.current.id,
      name: state.current.name,
      rating,
      comments: String(fd.get('comments') || '').trim(),
      suggestions: String(fd.get('suggestions') || '').trim(),
      at: new Date().toISOString(),
    });
    save();
    closeFeedback();
    renderAll();
    toast('Thanks for your feedback!');
  });
}
