const API = "/api/fnc";
requireLogin();
renderUserIdentity();

let data = JSON.parse(localStorage.getItem("fiche") || "{}");
const currentUser = getUser();

function canCompleteFiche(user, fiche) {
  if (!user || !fiche) return false;

  // ADMIN always allowed
  if (user.role === "admin") return true;

  // RESPONSABLE allowed if SAME department is selected
  if (user.role === "responsable") {
    const ficheDeps = Array.isArray(fiche.activitesConcernees)
      ? fiche.activitesConcernees
      : [];

    const userDeps = Array.isArray(user.departments)
      ? user.departments
      : [];

    // 🔥 FIX: normalize (uppercase + trim)
    const normalize = (v) => String(v).toUpperCase().trim();

    const ficheNormalized = ficheDeps.map(normalize);
    const userNormalized = userDeps.map(normalize);

    return ficheNormalized.some(dep => userNormalized.includes(dep));
  }

  return false;
}

const canComplete = canCompleteFiche(currentUser, data);

function formatDate(value) {
  if (!value) return "";
  const parts = String(value).split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return value;
}

function checked(selected, label) {
  return `<span class="checkbox"><span class="box ${selected ? "checked" : ""}"></span>${label}</span>`;
}

function fillChoices(targetId, options, selectedValues) {
  const target = document.getElementById(targetId);
  if (!target) return;

  target.innerHTML = options
    .map(opt => checked((selectedValues || []).includes(opt.value), opt.label))
    .join("");
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value || "";
}

function getText(id) {
  return document.getElementById(id)?.innerText.trim() || "";
}

function setBoxChecked(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle("checked", Boolean(value));
}

function getRiskValue() {
  if (document.getElementById("risk1")?.classList.contains("checked")) return "acceptable-surveillance";
  if (document.getElementById("risk2")?.classList.contains("checked")) return "reduire-alarp";
  if (document.getElementById("risk3")?.classList.contains("checked")) return "inacceptable";
  return "";
}

function getMethodValue() {
  if (document.getElementById("methodAmdec")?.classList.contains("checked")) return "AMDEC";
  if (document.getElementById("methodHazop")?.classList.contains("checked")) return "HAZOP";
  if (document.getElementById("method5m")?.classList.contains("checked")) return "5M";
  if (document.getElementById("methodAutre")?.classList.contains("checked")) return "Autre";
  return "";
}

function getMiseValue() {
  const boxes = document.querySelectorAll("#miseBox .box");
  const values = ["acceptable", "acceptable-commentaire", "rejete"];

  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].classList.contains("checked")) return values[i];
  }

  return "";
}

function getCausesValues() {
  const boxes = document.querySelectorAll("#causesBox .box");
  const values = [
    "Main doeuvre",
    "Milieu",
    "Materiel",
    "Matiere",
    "Methode",
    "Management Supervision"
  ];

  const selected = [];

  boxes.forEach((box, index) => {
    if (box.classList.contains("checked")) {
      selected.push(values[index]);
    }
  });

  return selected;
}

function enableChoiceEditing(enabled) {
  const selectors = [
    "#causesBox .box",
    "#risk1",
    "#risk2",
    "#risk3",
    "#methodAmdec",
    "#methodHazop",
    "#method5m",
    "#methodAutre",
    "#miseBox .box"
  ];

  document.querySelectorAll(selectors.join(",")).forEach(box => {
    box.onclick = null;
    box.style.cursor = enabled ? "pointer" : "default";
    box.style.outline = enabled ? "1px solid #ffd100" : "";

    if (!enabled) return;

    box.onclick = () => {
      if (box.id && box.id.startsWith("risk")) {
        ["risk1", "risk2", "risk3"].forEach(id => setBoxChecked(id, false));
        box.classList.add("checked");
        return;
      }

      if (box.id && box.id.startsWith("method")) {
        ["methodAmdec", "methodHazop", "method5m", "methodAutre"].forEach(id => setBoxChecked(id, false));
        box.classList.add("checked");
        return;
      }

      if (box.closest("#miseBox")) {
        document.querySelectorAll("#miseBox .box").forEach(b => b.classList.remove("checked"));
        box.classList.add("checked");
        return;
      }

      box.classList.toggle("checked");
    };
  });
}

function forceEditableShape(el, enabled) {
  if (!el) return;

  el.contentEditable = enabled ? "true" : "false";
  el.setAttribute("spellcheck", "false");

  el.style.display = "inline-block";
  el.style.minWidth = "140px";
  el.style.minHeight = "22px";
  el.style.padding = "2px 6px";
  el.style.marginLeft = "4px";
  el.style.background = enabled ? "#fff7b0" : "transparent";
  el.style.outline = enabled ? "2px solid #ffd100" : "none";
  el.style.cursor = enabled ? "text" : "default";
  el.style.whiteSpace = "pre-wrap";
}

function fixActionCellsLayout() {
  const fullCellIds = [
    "actionsCorrectives",
    "actionsPreventives",
    "respTraitCorr",
    "delaiCorr",
    "suiviCorr",
    "respTraitPrev",
    "delaiPrev",
    "suiviPrev"
  ];

  fullCellIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    el.style.display = "block";
    el.style.width = "100%";
    el.style.minWidth = "100%";
    el.style.maxWidth = "100%";
    el.style.minHeight = "140px";
    el.style.padding = "8px";
    el.style.boxSizing = "border-box";
    el.style.margin = "0";
    el.style.overflowWrap = "anywhere";
    el.style.wordBreak = "break-word";
  });
}

const completionIds = [
  "traitementImmediat",
  "rechercheCauses",
  "responsableActivite",
  "responsableVisa",
  "responsableDate",
  "actionsCorrectives",
  "respTraitCorr",
  "delaiCorr",
  "suiviCorr",
  "actionsPreventives",
  "respTraitPrev",
  "delaiPrev",
  "suiviPrev",
  "verificateurNom",
  "verificateurVisa",
  "verificateurDate",
  "coutNC"
];

function setCompletionMode(enabled) {
  completionIds.forEach(id => {
    forceEditableShape(document.getElementById(id), enabled);
  });

  document.querySelectorAll(".editable-complete").forEach(el => {
    forceEditableShape(el, enabled);
  });

  [
    "responsableActivite",
    "responsableVisa",
    "responsableDate",
    "verificateurNom",
    "verificateurVisa",
    "verificateurDate"
  ].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    el.contentEditable = enabled ? "true" : "false";
    el.style.display = "inline-block";
    el.style.minWidth = "160px";
    el.style.minHeight = "24px";
    el.style.padding = "2px 6px";
    el.style.marginLeft = "4px";
    el.style.background = enabled ? "#fff7b0" : "transparent";
    el.style.outline = enabled ? "2px solid #ffd100" : "none";
    el.style.cursor = enabled ? "text" : "default";
  });

  enableChoiceEditing(enabled);
  fixActionCellsLayout();
}
function collectCompletionData() {
  return {
    traitementImmediat: getText("traitementImmediat"),
    rechercheCauses: getText("rechercheCauses"),

    responsableActivite: getText("responsableActivite"),
    responsableVisa: getText("responsableVisa"),
    responsableDate: getText("responsableDate"),

    actionsCorrectives: getText("actionsCorrectives"),
    responsableTraitementCorrective: getText("respTraitCorr"),
    delaiClotureCorrective: getText("delaiCorr"),
    suiviEfficaciteCorrective: getText("suiviCorr"),

    actionsPreventives: getText("actionsPreventives"),
    responsableTraitementPreventive: getText("respTraitPrev"),
    delaiCloturePreventive: getText("delaiPrev"),
    suiviEfficacitePreventive: getText("suiviPrev"),

    verificateurNom: getText("verificateurNom"),
    verificateurVisa: getText("verificateurVisa"),
    verificateurDate: getText("verificateurDate"),

    coutNC: getText("coutNC"),

    causes: getCausesValues(),
    evaluationRisques: getRiskValue(),
    methodeSuivre: getMethodValue(),
    miseEnOeuvre: getMiseValue(),

    statut: "traite"
  };
}

function renderData() {
  fillChoices("origineBox", [
    { value: "Declaration Spontanee", label: "Déclaration Spontanée" },
    { value: "Inspection Controle", label: "Inspection & Contrôle" },
    { value: "Audit", label: "Audit (I) - (E)" },
    { value: "Reclamation Client", label: "Réclamation Client" }
  ], data.origine);

  fillChoices("natureBox", [
    { value: "Systeme Management Qualite", label: "Système Management Qualité" },
    { value: "Sante Securite Environnement", label: "Santé, Sécurité, Environnement" },
    { value: "Matiere Premiere Produit Fini", label: "Matière Première et/ou Produit Fini" },
    { value: "Legale Reglementaire", label: "Légale, Règlementaire" },
    { value: "Exigence Contractuelle", label: "Exigence Contractuelle" }
  ], data.natureEcart);

  fillChoices("activitesBox", [
    "MNG", "SMQ", "HR", "DLA", "DAF", "QC", "HSE", "PRO", "REA", "ACH", "DOP", "DTC", "Fournisseur", "Prestataire", "Autres"
  ].map(v => ({ value: v, label: v })), data.activitesConcernees);

  fillChoices("causesBox", [
    { value: "Main doeuvre", label: "Main d’œuvre" },
    { value: "Milieu", label: "Milieu" },
    { value: "Materiel", label: "Matériel" },
    { value: "Matiere", label: "Matière" },
    { value: "Methode", label: "Méthode" },
    { value: "Management Supervision", label: "Management & Supervision" }
  ], data.causes);

  fillChoices("miseBox", [
    { value: "acceptable", label: "Acceptable" },
    { value: "acceptable-commentaire", label: "Acceptable (Avec Commentaire & Correction)" },
    { value: "rejete", label: "Non Acceptable (Rejeté)" }
  ], [data.miseEnOeuvre]);

  setText("f_lieuEmission", data.lieuEmission);
  setText("f_numero", data.numero);
  setText("f_date", formatDate(data.date));

  setText("autreNature", data.autreNature);
  setText("descriptionEvenement", data.descriptionEvenement);

  setText("emetteurNom", data.emetteurNom);
  setText("emetteurVisa", data.emetteurVisa);
  setText("emetteurDate", formatDate(data.emetteurDate));

  setText("traitementImmediat", data.traitementImmediat);
  setText("rechercheCauses", data.rechercheCauses);

  setText("responsableActivite", data.responsableActivite);
  setText("responsableVisa", data.responsableVisa);
  setText("responsableDate", formatDate(data.responsableDate));

  setText("actionsCorrectives", data.actionsCorrectives);
  setText("respTraitCorr", data.responsableTraitementCorrective);
  setText("delaiCorr", data.delaiClotureCorrective);
  setText("suiviCorr", data.suiviEfficaciteCorrective);

  setText("actionsPreventives", data.actionsPreventives);
  setText("respTraitPrev", data.responsableTraitementPreventive);
  setText("delaiPrev", data.delaiCloturePreventive);
  setText("suiviPrev", data.suiviEfficacitePreventive);

  setText("verificateurNom", data.verificateurNom);
  setText("verificateurVisa", data.verificateurVisa);
  setText("verificateurDate", formatDate(data.verificateurDate));

  setText("coutNC", data.coutNC);

  setBoxChecked("risk1", data.evaluationRisques === "acceptable-surveillance");
  setBoxChecked("risk2", data.evaluationRisques === "reduire-alarp");
  setBoxChecked("risk3", data.evaluationRisques === "inacceptable");

  setBoxChecked("methodAmdec", data.methodeSuivre === "AMDEC");
  setBoxChecked("methodHazop", data.methodeSuivre === "HAZOP");
  setBoxChecked("method5m", data.methodeSuivre === "5M");
  setBoxChecked("methodAutre", data.methodeSuivre === "Autre");

  fixActionCellsLayout();
}

document.addEventListener("DOMContentLoaded", () => {
  renderData();
  setCompletionMode(false);

  const buttons = document.querySelector(".buttons");

  const completeWrap = document.createElement("div");
  completeWrap.style.textAlign = "center";
  completeWrap.style.margin = "20px 0";

  completeWrap.innerHTML = `
    ${
      canComplete
        ? `<button id="btnComplete" class="btn-new" type="button">Complete the fiche</button>
           <button id="btnSaveComplete" class="btn-home" type="button" style="display:none;">Save completed fiche</button>`
        : `<p style="color:red;font-weight:bold;">Votre département n’est pas concerné par cette fiche.</p>`
    }
  `;

  buttons?.before(completeWrap);

  document.getElementById("btnComplete")?.addEventListener("click", () => {
    setCompletionMode(true);
    document.getElementById("btnComplete").style.display = "none";
    document.getElementById("btnSaveComplete").style.display = "inline-block";
  });

  document.getElementById("btnSaveComplete")?.addEventListener("click", async () => {
    const res = await authFetch(`${API}/${data.id}/complete`, {
      method: "PATCH",
      body: JSON.stringify(collectCompletionData())
    });

    if (!res || !res.ok) {
      alert("Erreur sauvegarde fiche.");
      return;
    }

    const saved = await res.json();
    localStorage.setItem("fiche", JSON.stringify(saved));

    alert("Fiche complétée et déclarée traitée.");
    window.location.reload();
  });
});