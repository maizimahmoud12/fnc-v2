const express = require("express");
const { readCases, writeCases } = require("../utils/fileDb");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

function normalize(value) {
  return String(value || "").toUpperCase().trim();
}

function userCanAccessFnc(user, fnc) {
  if (user.role === "admin") return true;

  const userDepartments = Array.isArray(user.departments)
    ? user.departments.map(normalize)
    : [];

  const fncDepartment = normalize(fnc.department);

  return userDepartments.includes(fncDepartment);
}

router.get("/", auth, (req, res) => {
  const cases = readCases();

  if (req.user.role === "admin") {
    return res.json(cases);
  }

  return res.json(cases.filter(fnc => userCanAccessFnc(req.user, fnc)));
});

router.get("/:id", auth, (req, res) => {
  const cases = readCases();
  const item = cases.find(c => c.id === req.params.id);

  if (!item) {
    return res.status(404).json({ message: "Fiche introuvable" });
  }

  if (!userCanAccessFnc(req.user, item)) {
    return res.status(403).json({ message: "Accès refusé" });
  }

  res.json(item);
});

router.post("/", auth, (req, res) => {
  const cases = readCases();
  const body = req.body || {};

  let activitesConcernees = Array.isArray(body.activitesConcernees)
    ? body.activitesConcernees
    : [];

  if (activitesConcernees.length === 0) {
  return res.status(400).json({
    message: "Veuillez choisir au moins une activité concernée."
  });
}

  if (activitesConcernees.length === 0) {
    return res.status(400).json({
      message: "Veuillez choisir au moins une activité concernée."
    });
  }

  const parentId = `FNC-${Date.now()}`;
  const createdAt = new Date().toISOString().slice(0, 10);

  const createdItems = activitesConcernees.map(dep => {
    const department = normalize(dep);

    return {
      id: `${parentId}-${department}`,
      parentId,
      department,

      numero: body.numero || "",
      lieuEmission: body.lieuEmission || "",
      date: body.date || "",

      origine: Array.isArray(body.origine) ? body.origine : [],
      natureEcart: Array.isArray(body.natureEcart) ? body.natureEcart : [],
      autreNature: body.autreNature || "",
      descriptionEvenement: body.descriptionEvenement || "",

      activitesConcernees: [department],

      emetteurNom: body.emetteurNom || req.user.name || req.user.username || "",
      emetteurVisa: body.emetteurVisa || "",
      emetteurDate: body.emetteurDate || "",

      traitementImmediat: "",
      causes: [],
      rechercheCauses: "",

      responsableActivite: "",
      responsableVisa: "",
      responsableDate: "",

      actionsCorrectives: "",
      responsableTraitementCorrective: "",
      delaiClotureCorrective: "",
      suiviEfficaciteCorrective: "",

      actionsPreventives: "",
      responsableTraitementPreventive: "",
      delaiCloturePreventive: "",
      suiviEfficacitePreventive: "",

      evaluationRisques: "",
      methodeSuivre: "",
      miseEnOeuvre: "",

      verificateurNom: "",
      verificateurVisa: "",
      verificateurDate: "",

      coutNC: "",

      statut: "nouveau",
      createdAt
    };
  });

  cases.push(...createdItems);
  writeCases(cases);

  res.status(201).json(createdItems[0]);
});

router.patch("/:id", auth, (req, res) => {
  const cases = readCases();
  const index = cases.findIndex(c => c.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: "Fiche introuvable" });
  }

  const item = cases[index];

  if (!userCanAccessFnc(req.user, item)) {
    return res.status(403).json({ message: "Accès refusé" });
  }

  const body = req.body || {};

  cases[index] = {
    ...item,
    ...body,
    id: item.id,
    parentId: item.parentId,
    department: item.department,
    activitesConcernees: [item.department]
  };

  writeCases(cases);
  res.json(cases[index]);
});

router.patch("/:id/complete", auth, (req, res) => {
  const cases = readCases();
  const index = cases.findIndex(c => c.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: "Fiche introuvable" });
  }

  const item = cases[index];

  if (!userCanAccessFnc(req.user, item)) {
    return res.status(403).json({ message: "Accès refusé" });
  }

  const body = req.body || {};

  cases[index] = {
    ...item,

    traitementImmediat: body.traitementImmediat || "",
    rechercheCauses: body.rechercheCauses || "",

    responsableActivite: body.responsableActivite || "",
    responsableVisa: body.responsableVisa || "",
    responsableDate: body.responsableDate || "",

    actionsCorrectives: body.actionsCorrectives || "",
    responsableTraitementCorrective: body.responsableTraitementCorrective || "",
    delaiClotureCorrective: body.delaiClotureCorrective || "",
    suiviEfficaciteCorrective: body.suiviEfficaciteCorrective || "",

    actionsPreventives: body.actionsPreventives || "",
    responsableTraitementPreventive: body.responsableTraitementPreventive || "",
    delaiCloturePreventive: body.delaiCloturePreventive || "",
    suiviEfficacitePreventive: body.suiviEfficacitePreventive || "",

    verificateurNom: body.verificateurNom || "",
    verificateurVisa: body.verificateurVisa || "",
    verificateurDate: body.verificateurDate || "",

    coutNC: body.coutNC || "",

    causes: Array.isArray(body.causes) ? body.causes : [],
    evaluationRisques: body.evaluationRisques || "",
    methodeSuivre: body.methodeSuivre || "",
    miseEnOeuvre: body.miseEnOeuvre || "",

    statut: "traite"
  };

  writeCases(cases);
  res.json(cases[index]);
});

module.exports = router;