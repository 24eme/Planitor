import { reactive } from "vue";

export const PosteStatuts = Object.freeze({
  CREE: "CREE",
  A_FAIRE: "A_FAIRE",
  MODIFICATION: "MODIFICATION",
  FAIT: "FAIT",
  DISPARU: "DISPARU",
  REMPLACE: "REMPLACE",
  ARCHIVE: "ARCHIVE",

  getInfos: function (statut) {
    const infos = {
      [PosteStatuts.CREE]: {
        libelle: "Création",
        icon: "bi bi-plus-circle-fill text-secondary",
        description: "Création du poste",
        class: "leaflet-marker-done",
      },
      [PosteStatuts.A_FAIRE]: {
        libelle: "À faire",
        icon: "bi bi-clock-fill text-warning",
        description: "Poste à faire",
        class: "leaflet-marker-todo",
      },
      [PosteStatuts.MODIFICATION]: {
        libelle: "Modification",
        icon: "bi bi-shadows text-warning",
        description: "Modification du poste",
        class: "leaflet-marker-done",
      },
      [PosteStatuts.FAIT]: {
        libelle: "Fait",
        icon: "bi bi-check-circle-fill text-success",
        description: "Suivi effectué",
        class: "leaflet-marker-done",
      },
      [PosteStatuts.DISPARU]: {
        libelle: "Disparu",
        icon: "bi bi-dash-circle-dotted text-warning",
        description: "Poste disparu",
        class: "leaflet-marker-missing",
      },
      [PosteStatuts.REMPLACE]: {
        libelle: "Remplacé",
        icon: "bi bi-arrow-left-right",
        description: "Poste remplacé",
        class: "leaflet-marker-swapped",
      },
      [PosteStatuts.ARCHIVE]: {
        libelle: "Archivé",
        icon: "bi bi-archive-fill text-secondary",
        description: "Poste archivé",
        class: "leaflet-marker-archived",
      },
    };

    return infos[statut] || infos[PosteStatuts.A_FAIRE];
  },
});

export const PrefixPoste = Object.freeze({
  wisebox: "WB",
  mimetic: "MT",
  ekomille: "EK",
  boite: "BT",
  deiv: "DE",
  piege_a_mites: "PM",
});

export const NomPoste = Object.freeze({
  boite_rat_securisee: "Boîte rat sécurisée",
  boite_souris_securisee: "Boîte souris sécurisée",
  deiv: "DEIV",
  ekomille: "Ekomille",
  boite_monitoring_blatte: "Monitoring blatte",
  mimetic: "Mimetic",
  piege_a_mites: "Piège à mites",
  wisebox: "Wisebox",
  wisebox_ll: "Wisebox LL",
})

export const AnomaliesSuivi = Object.freeze({
  concurrence_alimentaire: "Concurrence alimentaire sous les éléments avec la ou les zones",
  trous_sol: "Trous sol (avec les zones)",
  trous_mur: "Trous mur (avec les zones)",
  passages_cables: "Trou sol avec les passages de câbles ou tuyaux (avec les zones)",
  debarras_zone: "Prévoir de faire débarrasser la zone",
  bouchon_curage: "Bouchon de curage cassé, manquant ou non hermétique",
  porte_acces: "Porte accès (avec les zones) non hermétique",
  siphon_sol: "Siphon sol (avec la zone) manquant, cassé ou abîmé",
  tuyaux: "Tuyaux cassés (avec la zone), abîmés ou manquants",
  autre: "Autre",
});

export const Zones = Object.freeze({
      cuisine : "Cuisine",
      reserve : "Réserve",
      bar : "Bar",
      salle : "Salle",
      vestiaires_h : "Vestiaires H",
      vestiaires_f : "Vestiaires F",
      local_poubelle : "Local poubelle",
      bureaux : "Bureaux",
      local_technique : "Local technique",
      local_tgbt : "Local tgbt",
      local_telecom : "Local telecom",
      local_archive : "Local Archive",
      local_tout : "Local tout",
      zone_prepa_chaude : "Zone préparation chaude",
      zone_prepa_froide : "Zone préparation froide",
      zone_prepa_patisserie : "Zone préparation pâtisserie",
      surface_de_vente : "Surface de vente",
      tout_a_egouts : "Tout à égouts",
      plonge : "Plonge",
      couloir_cave : "Couloir de cave",
      parking : "Parking",
      exterieur : "Extérieur",
      paliers : "Paliers",
});

export const Etages = [
  "Sous-sol (-3)",
  "Sous-sol (-2)",
  "Sous-sol (-1)",
  "RDC",
  "Étage 1",
  "Étage 2",
  "Étage 3",
];


const HistoryItem = Object.freeze({
  order: 0,
  timestamp: null,
  statut: null,
  comment: "",
  data: {},
});

export function newHistoryEntry(poste, comment = "") {
  const { id, creeLe, history, statut, ...usefulData } = poste;
  const newEntry = Object.seal(Object.assign({}, HistoryItem));

  newEntry.timestamp = new Date();
  newEntry.order = posteData.history.length + 1;
  newEntry.comment = comment;
  newEntry.statut = poste.statut;
  newEntry.data = { ...usefulData };

  return Object.freeze(newEntry);
}

export const posteData = reactive({
  statut: PosteStatuts.A_FAIRE,
  etage: null,
  zone: null,
  typePoste: null,
  idPoste: "0",
  photo: null,
  coordonnees: null, // { lat, lng } rempli dans addCoordonneesPoste.vue
  pourcentage_conso: 0,
  commentaire_suivi_conso: "",
  anomalies: {},
  history: [],
});

export function reinitialiserPosteData() {
  posteData.statut = PosteStatuts.A_FAIRE;
  posteData.etage = null;
  posteData.zone = "";
  posteData.typePoste = "";
  posteData.idPoste = null;
  posteData.photo = null;
  posteData.coordonnees = null;
  posteData.pourcentage_conso = 0;
  posteData.commentaire_suivi_conso = "";
  posteData.anomalies = {};
  posteData.history = [];
}

export function getGroupementPoste(type) {
  switch (getNomPoste(type)) {
    case NomPoste.wisebox:
      return "Wisebox"
    case NomPoste.mimetic:
      return "Mimetic"
    case NomPoste.ekomille:
      return "Ekomille"
    default:
      return "Boite"
  }
}

export function getPrefixPoste(typePoste) {
  if (!typePoste) {
    return "";
  }
  if (typePoste.startsWith("boite_")) {
    return PrefixPoste.boite;
  }
  if (typePoste.startsWith("wisebox")) {
    return PrefixPoste.wisebox;
  }
  return PrefixPoste[typePoste] ?? "";
}

export function getNomPoste(typePoste) {
  return NomPoste[typePoste];
}
