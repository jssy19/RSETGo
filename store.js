const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
};

export const state = {
  users: read('rset_users', []),
  events: read('rset_events', []),
  requests: read('rset_requests', []),
  friendships: read('rset_friends', []),
  invites: read('rset_invites', []),
  regs: read('rset_regs', []),
  feedback: read('rset_feedback', []),
  anchors: read('rset_anchors', {}),
  current: JSON.parse(sessionStorage.getItem('rset_current') || 'null'),
};

export function save() {
  localStorage.setItem('rset_users', JSON.stringify(state.users));
  localStorage.setItem('rset_events', JSON.stringify(state.events));
  localStorage.setItem('rset_requests', JSON.stringify(state.requests));
  localStorage.setItem('rset_friends', JSON.stringify(state.friendships));
  localStorage.setItem('rset_invites', JSON.stringify(state.invites));
  localStorage.setItem('rset_regs', JSON.stringify(state.regs));
  localStorage.setItem('rset_feedback', JSON.stringify(state.feedback));
  localStorage.setItem('rset_anchors', JSON.stringify(state.anchors));
}

export function setCurrentUser(user) {
  if (user) {
    // never keep the password in the session copy
    const { password, ...safe } = user;
    state.current = safe;
    sessionStorage.setItem('rset_current', JSON.stringify(safe));
  } else {
    state.current = null;
    sessionStorage.removeItem('rset_current');
  }
}
