function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function getToken() {
  return localStorage.getItem("token");
}

function requireLogin() {
  const token = getToken();
  const user = getUser();

  if (!token || !user) {
    window.location.href = "login.html";
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("fiche");
  window.location.href = "login.html";
}

function renderUserIdentity() {
  const user = getUser();
  const target = document.getElementById("userIdentity");

  if (!target || !user) return;

  const role =
    user.role === "admin"
      ? "ADMIN"
      : (user.departments && user.departments.length
          ? user.departments[0]
          : "RESPONSABLE");

  target.innerHTML = `
    <div class="user-box">
      <strong>${user.username}</strong>
      <span>${role}</span>
    </div>
  `;
}

async function authFetch(url, options = {}) {
  const token = getToken();

  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    ...options,
    headers
  });

  if (res.status === 401) {
    logout();
    return null;
  }

  return res;
}

function hideAdminOnlyElements() {
  const user = getUser();

  document.querySelectorAll(".admin-only").forEach(el => {
    if (!user || user.role !== "admin") {
      el.style.display = "none";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  hideAdminOnlyElements();
  renderUserIdentity();
});