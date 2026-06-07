const AUTH_API = '/api/auth';

function getToken() {
  return localStorage.getItem('token') || '';
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
}

function isLoggedIn() {
  return Boolean(getToken());
}

function authHeaders(extra = {}) {
  const token = getToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function authFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: authHeaders(options.headers || {})
  });

  if (res.status === 401) {
    logout();
    return res;
  }

  return res;
}

function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

function requireAdmin() {
  if (!requireAuth()) return false;

  const user = getUser();
  if (user.role !== 'admin') {
    alert('Accès réservé à l’administrateur.');
    window.location.href = 'dashboard.html';
    return false;
  }

  return true;
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('fiche');
  window.location.replace('login.html');
}

function canEditFiche(fiche) {
  const user = getUser();
  if (!user || !fiche) return false;
  if (user.role === 'admin') return true;

  const userDepartments = Array.isArray(user.departments) ? user.departments : [];
  const ficheDepartments = Array.isArray(fiche.activitesConcernees) ? fiche.activitesConcernees : [];

  return ficheDepartments.some(dep => userDepartments.includes(dep));
}

function renderUserBadge() {
  const user = getUser();
  const target = document.getElementById('userBadge');
  if (!target || !user.username) return;

  const roleLabel = user.role === 'admin' ? 'ADMIN' : 'RESPONSABLE';
  const deps = user.role === 'admin'
    ? 'Tous les départements'
    : ((user.departments || []).join(', ') || 'Aucun département');

  target.innerHTML = `
    <strong>${user.name || user.username}</strong>
    <span>${roleLabel}</span>
    <small>${deps}</small>
  `;
}
