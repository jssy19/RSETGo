export const state = {
  users: JSON.parse(localStorage.getItem('rset_users') || '[]'),
  events: JSON.parse(localStorage.getItem('rset_events') || '[]'),
  requests: JSON.parse(localStorage.getItem('rset_requests') || '[]'),
  friendships: JSON.parse(localStorage.getItem('rset_friends') || '[]'),
  invites: JSON.parse(localStorage.getItem('rset_invites') || '[]'),
  current: JSON.parse(sessionStorage.getItem('rset_current') || 'null'),
};

export function save() {
  localStorage.setItem('rset_users', JSON.stringify(state.users));
  localStorage.setItem('rset_events', JSON.stringify(state.events));
  localStorage.setItem('rset_requests', JSON.stringify(state.requests));
  localStorage.setItem('rset_friends', JSON.stringify(state.friendships));
  localStorage.setItem('rset_invites', JSON.stringify(state.invites));
}

export function setCurrentUser(user) {
  state.current = user;
  if (user) {
    sessionStorage.setItem('rset_current', JSON.stringify(user));
  } else {
    sessionStorage.removeItem('rset_current');
  }
}