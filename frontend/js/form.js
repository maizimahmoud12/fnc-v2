const API = "/api/fnc";
requireLogin();
renderUserIdentity();

function getCheckedValues(name) {
  return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
    .map(el => el.value);
}

function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("fncForm");

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      numero: getValue("numeroFcn"),
      lieuEmission: getValue("lieuEmission"),
      date: getValue("date"),

      origine: getCheckedValues("origine"),
      natureEcart: getCheckedValues("natureEcart"),
      autreNature: getValue("autreNature"),
      descriptionEvenement: getValue("descriptionEvenement"),

      activitesConcernees: getCheckedValues("activitesConcernees"),

      emetteurNom: getValue("emetteurNom"),
      emetteurVisa: getValue("emetteurVisa"),
      emetteurDate: getValue("emetteurDate")
    };

    const res = await authFetch(API, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Erreur création fiche");
      return;
    }

    localStorage.setItem("fiche", JSON.stringify(data));
    window.location.href = "fiche.html";
  });
});