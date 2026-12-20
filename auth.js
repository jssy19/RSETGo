import { state, save, setCurrentUser } from './store.js';
import { $, toast } from './utils.js';

let signup = false;

// The site opens on the sign in / sign up screen. There is no guest access.
export function showAuth() {
  $('#authModal').style.display = 'flex';
}

export function hideAuth() {
  $('#authModal').style.display = 'none';
}

export function toggleAuthMode() {
  signup = !signup;
  $('#authTitle').textContent = signup ? 'Create your student profile' : 'Sign in to RSETGo';
  $('#authDesc').textContent = signup
    ? 'Use your college email to join the campus community.'
    : 'Use your college email to continue.';
  $('#authName').style.display = signup ? 'block' : 'none';
  $('#authName').required = signup;
  $('#authSubmit').textContent = signup ? 'Create account' : 'Sign in';
  $('#toggleAuthLink').textContent = signup ? 'Back to sign in' : 'Create account';
}

export function bindAuth(onAuthChange) {
  $('#toggleAuthLink').addEventListener('click', toggleAuthMode);

  $('#authForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = String(fd.get('email')).trim().toLowerCase();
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
        name: String(fd.get('name')).trim(),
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

    e.target.reset();
    onAuthChange();
    toast(`Welcome, ${state.current.name}!`);
  });
}

export function updateAuthUI(onAuthChange) {
  const signedIn = Boolean(state.current);
  const isAdmin = state.current?.role === 'admin';
  const authBtn = $('#authBtn');

  document.body.classList.toggle('locked', !signedIn);
  $('#userLabel').textContent = signedIn ? state.current.name : '';

  // Sign out is only offered once someone is signed in.
  authBtn.style.display = signedIn ? '' : 'none';
  authBtn.textContent = 'Sign out';
  authBtn.onclick = () => {
    setCurrentUser(null);
    onAuthChange();
  };

  // Admins get verification + attendance, not the social features.
  $('#adminTab').style.display = isAdmin ? 'inline-block' : 'none';
  $('#calibrateBtn').style.display = isAdmin ? 'inline-block' : 'none';
  $('#friendsTab').style.display = isAdmin ? 'none' : '';
  $('#profileTab').style.display = isAdmin ? 'none' : '';

  if (signedIn) hideAuth();
  else showAuth();
}
