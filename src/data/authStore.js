import users from './users';

const AUTH_KEY = 'hospitality-sim-auth';

export function login(email, password) {
  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
  if (!user) return null;
  const session = { userId: user.id, email: user.email, name: user.name, role: user.role };
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(session)); } catch {}
  return session;
}

export function logout() {
  try { localStorage.removeItem(AUTH_KEY); } catch {}
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    const user = users.find((u) => u.id === session.userId);
    return user || null;
  } catch {
    return null;
  }
}

export function requireInstructor() {
  const user = getCurrentUser();
  return user && user.role === 'instructor' ? user : null;
}

export function requireHiringManager() {
  const user = getCurrentUser();
  return user && user.role === 'hiring_manager' ? user : null;
}

export function requireStudent() {
  const user = getCurrentUser();
  return user && user.role === 'student' ? user : null;
}

export function requireAdmin() {
  const user = getCurrentUser();
  return user && user.role === 'admin' ? user : null;
}
