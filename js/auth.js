import { state, save, setCurrentUser } from './store.js';
import { $, toast } from './utils.js';

let signup = false;

export function openAuth() {
  $('#authModal').style.display = 'flex';
}

export function closeAuth() {
  $('#authModal').style.display = 'none';
}

export function toggleAuthMode() {
  signup = !signup;
  $('#authTitle').textContent = signup ? 'Create your student profile' : 'Welcome to RSETGo';
  $('#authDesc').textContent = signup
    ? 'Use your college email to join the campus community.'
    : 'Sign in to connect with the RSET community.';
  $('#authName').style.display = signup ? 'block' : 'none';
  $('#authName').required = signup;
  $('#authRole').style.display = signup ? 'block' : 'none';
  $('#authSubmit').textContent = signup ? 'Create account' : 'Sign in';
  $('#toggleAuthLink').textContent = signup ? 'Back to sign in' : 'Create account';
}

export function bindAuth(onAuthChange) {
  $('#toggleAuthLink').addEventListener('click', toggleAuthMode);
  $('#closeAuthLink').addEventListener('click', closeAuth);

  $('#authForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = String(fd.get('email')).toLowerCase();
    const password = String(fd.get('password'));

    if (signup) {
      if (state.users.some((u) => u.email === email)) {
        return toast('An account with this email already exists.');
      }
      if (!email.endsWith('@rajagiri.edu.in')) {
        return toast('Please use your @rajagiri.edu.in college email.');
      }
      const user = {
        id: crypto.randomUUID(),
        name: String(fd.get('name')),
        email,
        password,
        role: 'student',
      };
      state.users.push(user);
      save();
      setCurrentUser(user);
    } else if (email === 'admin@rsetgo.demo' && password === 'admin123') {
      setCurrentUser({ id: 'admin', name: 'RSETGo Admin', email, role: 'admin' });
    } else {
      const user = state.users.find((x) => x.email === email && x.password === password);
      if (!user) return toast('Invalid email or password.');
      setCurrentUser(user);
    }

    closeAuth();
    onAuthChange();
    toast(`Welcome, ${state.current.name}!`);
  });
}

export function updateAuthUI(onAuthChange) {
  const authBtn = $('#authBtn');
  if (state.current) {
    $('#userLabel').textContent = state.current.name;
    authBtn.textContent = 'Sign out';
    authBtn.onclick = () => {
      setCurrentUser(null);
      onAuthChange();
    };
    $('#adminTab').style.display = state.current.role === 'admin' ? 'inline-block' : 'none';
  } else {
    $('#userLabel').textContent = 'Guest mode';
    authBtn.textContent = 'Sign in';
    authBtn.onclick = openAuth;
    $('#adminTab').style.display = 'none';
  }
}