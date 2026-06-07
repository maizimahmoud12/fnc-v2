const API = "/api/fnc";
requireLogin();
renderUserIdentity();

const currentUser = getUser();

function protectAdminLinks() {
  const links = document.querySelectorAll("a, button");

  links.forEach(el => {
    const href = el.getAttribute("href") || "";
    const text = (el.textContent || "").toLowerCase();

    const isNewFiche =
      href.includes("index.html") ||
      text.includes("nouvelle") ||
      text.includes("new") ||
      text.includes("créer") ||
      text.includes("creer");

    if (isNewFiche && currentUser.role !== "admin") {
      el.style.display = "none";
      el.disabled = true;
      el.onclick = null;
    }
  });
}

async function fetchJson(url, options = {}) {
  const res = await authFetch(url, options);

  if (!res) {
    throw new Error("No response");
  }

  const text = await res.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    throw new Error(data?.message || "Erreur serveur");
  }

  return data;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().split("T")[0];
}

function getItemId(item) {
  return item.id || item._id || "";
}

async function openCase(id) {
  try {
    const data = await fetchJson(`${API}/${id}`);

    localStorage.setItem("fiche", JSON.stringify(data));
    window.location.href = "fiche.html";
  } catch (error) {
    console.error("Erreur ouverture fiche:", error);
    alert("Impossible d’ouvrir cette fiche.");
  }
}

async function markAsTreated(id) {
  try {
    if (currentUser.role !== "admin") {
      alert("Seul l’admin peut marquer une fiche comme traitée depuis le dashboard.");
      return;
    }

    await fetchJson(`${API}/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ statut: "traite" })
    });

    await loadStats();
  } catch (error) {
    console.error("Erreur traitement:", error);
    alert("Impossible de marquer ce cas comme traité.");
  }
}

async function loadStats() {
  try {
    protectAdminLinks();

    const data = await fetchJson(API);

    const total = data.length;
    const nouveaux = data.filter(item => item.statut === "nouveau").length;
    const traites = data.filter(item => item.statut !== "nouveau").length;

    const declaredEl = document.getElementById("declared");
    const totalEl = document.getElementById("totalCases");
    const newEl = document.getElementById("newCases");
    const treatedEl = document.getElementById("treated");

    if (declaredEl) declaredEl.textContent = total;
    if (totalEl) totalEl.textContent = total;
    if (newEl) newEl.textContent = nouveaux;
    if (treatedEl) treatedEl.textContent = traites;

    const byDate = {};
    data.forEach(item => {
      const date = formatDate(item.createdAt) || "Sans date";
      byDate[date] = (byDate[date] || 0) + 1;
    });

    const labels = Object.keys(byDate);
    const values = Object.values(byDate);

    const chart1 = document.getElementById("chart1");
    const chart2 = document.getElementById("chart2");

    if (chart1 && window.Chart) {
      if (window.chart1Instance) window.chart1Instance.destroy();

      window.chart1Instance = new Chart(chart1, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Cas déclarés",
            data: values,
            backgroundColor: "rgba(255, 209, 0, 0.85)",
            borderColor: "#FFE066",
            borderWidth: 2,
            borderRadius: 14,
            maxBarThickness: 90
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }

    if (chart2 && window.Chart) {
      if (window.chart2Instance) window.chart2Instance.destroy();

      window.chart2Instance = new Chart(chart2, {
        type: "doughnut",
        data: {
          labels: ["Nouveaux cas", "Cas traités"],
          datasets: [{
            data: [nouveaux, traites],
            backgroundColor: [
              "rgba(56, 189, 248, 0.9)",
              "rgba(52, 211, 153, 0.9)"
            ],
            borderColor: "#ffffff",
            borderWidth: 3,
            hoverOffset: 14,
            cutout: "62%"
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }

    const rows = document.getElementById("caseRows");
    if (!rows) return;

    rows.innerHTML = "";

    data.slice().reverse().forEach(item => {
      const itemId = getItemId(item);
      const isTreated = item.statut !== "nouveau";

      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${item.numero || itemId}</td>
        <td>${item.lieuEmission || ""}</td>
        <td>${Array.isArray(item.activitesConcernees) ? item.activitesConcernees.join(", ") : ""}</td>
        <td>${formatDate(item.createdAt) || ""}</td>
        <td>${isTreated ? "Traité" : "Nouveau"}</td>
        <td>
          <button type="button" onclick="openCase('${itemId}')">Voir fiche</button>
          ${
            currentUser.role === "admin"
              ? `<button type="button" onclick="markAsTreated('${itemId}')">Marquer traité</button>`
              : ""
          }
        </td>
      `;

      rows.appendChild(tr);
    });

  } catch (error) {
    console.error("Erreur dashboard:", error);
    alert("Erreur chargement dashboard.");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  protectAdminLinks();
  loadStats();
});