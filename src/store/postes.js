import { ref, computed, watch } from "vue";
import {
  getPlanImage,
  putPlanImage,
  dataURLtoBlob,
  deletePlanImages,
} from "./db.js";
import { APIConfig } from "./APIConfig.js";

const STORAGE_KEY = "datas";
const urlGetApi = APIConfig.baseURL + APIConfig.urlGet;
const urlSendToApi = APIConfig.baseURL + APIConfig.urlSave

function createEmptyPassage() {
  return { plan: null, postes: [], brouillon: false, lastSyncedAt: null };
}

function lireStorage() {
  const brut = localStorage.getItem(STORAGE_KEY);
  if (!brut) {
    return {};
  }
  try {
    const parsed = JSON.parse(brut);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      console.error("Format de storage invalide, réinitialisation.");
      return {};
    }

    return parsed;
  } catch (e) {
    console.error("Données corrompues dans localStorage, réinitialisation.", e);
    return {};
  }
}

const storageRef = ref(lireStorage());
const currentPassageIdRef = ref(null);

watch(
  storageRef,
  (v) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
  },
  { deep: true },
);

export function setCurrentPassage(passageId) {
  if (!passageId) {
    currentPassageIdRef.value = null;
    return;
  }
  if (!storageRef.value[passageId]) {
    storageRef.value[passageId] = createEmptyPassage();
  }
  currentPassageIdRef.value = passageId;
}

export function getCurrentPassageId() {
  return currentPassageIdRef.value;
}

const datasRef = computed(() => {
  const id = currentPassageIdRef.value;
  return (id && storageRef.value[id]) || createEmptyPassage();
});

const postesRef = computed({
  get: () => datasRef.value.postes ?? [],
  set: (value) => {
    const id = currentPassageIdRef.value;
    if (!id) {
      return;
    }
    if (!storageRef.value[id]) {
      storageRef.value[id] = createEmptyPassage();
    }
    storageRef.value[id].postes = value;
  },
});

export { postesRef, datasRef, storageRef, currentPassageIdRef };

function marquerEnModif() {
  const id = currentPassageIdRef.value;
  if (!id) {
    return;
  }
  if (!storageRef.value[id]) {
    storageRef.value[id] = createEmptyPassage();
  }
  storageRef.value[id].brouillon = true;
}

export function isCurrentPassageBrouillon() {
  const id = currentPassageIdRef.value;
  return Boolean(storageRef.value[id]?.brouillon);
}

export function passagesEnAttente() {
  return Object.entries(storageRef.value)
    .filter(([, p]) => p.brouillon)
    .map(([id]) => id);
}

function toArray(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (value && typeof value === "object") {
    return Object.values(value);
  }
  return [];
}

export async function importFromServer(options = {}) {
  const force = options.force ?? false;

  const passageId = currentPassageIdRef.value;
  if (!passageId) {
    console.error("importFromServer : aucun passage courant défini");
    return;
  }
  if (storageRef.value[passageId]?.brouillon && !force) {
    console.warn(
      `importFromServer ignorée pour ${passageId} : modifications locales en cours`,
    );
    return;
  }

  try {
    const res = await fetch(urlGetApi + passageId, { method: "GET" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const datas = await res.json();

    const planFromServer = toArray(datas.plan)[0];
    const postesArray = toArray(datas.postes);
    const raisonSociale = datas.raisonSociale;
    const adresse = datas.adresse;
    const nomenclature = datas.nomenclature;
    const urlBack = datas.url;

    let planMeta = null;
    const imagesToStore = [];

    if (planFromServer) {
      const planId = planFromServer.id;
      const etagesMeta = {};

      (planFromServer.etages ?? []).forEach((etage, index) => {
        etagesMeta[index] = { label: etage.label, bounds: etage.bounds };
        if (etage.image) {
          try {
            imagesToStore.push({
              id: `${planId}::${index}`,
              blob: dataURLtoBlob(etage.image),
            });
          } catch (e) {
            console.error(`Image invalide ${planId} étage ${index}`, e);
          }
        }
      });

      planMeta = {
        id: planId,
        dateCreation: planFromServer.dateCreation,
        etablissement: planFromServer.etablissement,
        identifiant: planFromServer.identifiant,
        etages: etagesMeta,
      };
    }

    await Promise.all(
      imagesToStore.map(({ id, blob }) => putPlanImage(id, blob)),
    );

    if (!storageRef.value[passageId]) {
      storageRef.value[passageId] = createEmptyPassage();
    }
    storageRef.value[passageId].plan = planMeta;
    storageRef.value[passageId].postes = postesArray;
    storageRef.value[passageId].brouillon = false;
    storageRef.value[passageId].lastSyncedAt = new Date().toISOString();
    storageRef.value[passageId].raisonSociale = raisonSociale;
    storageRef.value[passageId].adresse = adresse;
    storageRef.value[passageId].nomenclature = nomenclature;
    storageRef.value[passageId].urlBack = urlBack;
  } catch (e) {
    console.error("mauvaise réception des données : ", e);
  }
}

export function ecrirePostes(postes) {
  marquerEnModif();
  postesRef.value = postes;
}

export function ecrirePlan(plan) {
  marquerEnModif();
  const id = currentPassageIdRef.value;
  if (!id) {
    return;
  }
  if (!storageRef.value[id]) {
    storageRef.value[id] = createEmptyPassage();
  }
  storageRef.value[id].plan = plan;
}

export function fetchPostes() {
  return postesRef.value;
}

export function fetchDatas() {
  return datasRef.value;
}

export function createPoste(poste) {
  const nouveauPoste = {
    ...poste,
    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
    creeLe: new Date().toISOString(),
  };
  ecrirePostes([...postesRef.value, nouveauPoste]);
  return nouveauPoste;
}

export function updateConsommation(id, pourcentage, commentaire, anomalies) {
  const nouveaux = postesRef.value.map((p) => {
    if (p.id !== id) {
      return p;
    }

    const maj = { ...p, pourcentage_conso: pourcentage };

    if (commentaire !== undefined) {
      maj.commentaire_suivi_conso = commentaire;
    }
    if (anomalies !== undefined) {
      maj.anomalies = anomalies;
    }

    return maj;
  });

  ecrirePostes(nouveaux);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function construirePayloadUnPassage(passageId, passage) {
  const plan = passage.plan;
  let passagePayload = [];

  if (plan && plan.etages && Object.keys(plan.etages).length > 0) {
    const planId = plan.id;
    const etagesArray = await Promise.all(
      Object.entries(plan.etages).map(async ([index, etage]) => {
        const blob = await getPlanImage(
          `${planId}::${index}`,
        );
        if (!blob) {
          return { label: etage.label, bounds: etage.bounds };
        }
        return {
          label: etage.label,
          bounds: etage.bounds,
          image: await blobToBase64(blob),
        };
      }),
    );
    passagePayload = [
      {
        id: plan.id,
        dateCreation: plan.dateCreation,
        etablissement: plan.etablissement,
        raisonSociale: plan.raisonSociale,
        adresse: plan.adresse,
        nomenclature: plan.nomenclature,
        identifiant: plan.identifiant,
        etages: etagesArray,
      },
    ];
  }

  return { passageId, postes: passage.postes, plan: passagePayload };
}

export async function construirePayloadTousPassagesBrouillon() {
  const entrees = Object.entries(storageRef.value).filter(
    ([, p]) => p.brouillon,
  );
  return Promise.all(
    entrees.map(([id, p]) => construirePayloadUnPassage(id, p)),
  );
}

async function nettoyerPassagesSynchronises(passageIds) {
  for (const id of passageIds) {
    const passage = storageRef.value[id];
    if (!passage) {
      continue;
    }
    const planId = passage.plan?.id;
    if (planId) {
      try {
        await deletePlanImages(planId);
      } catch (e) {
        console.error(`Erreur suppression images ${planId}`, e);
      }
    }
    delete storageRef.value[id];
  }
}

export async function envoyerTousPassagesBrouillon() {
  const payloads = await construirePayloadTousPassagesBrouillon();
  if (payloads.length === 0) {
    return { envoyes: [] };
  }

  const passageId = currentPassageIdRef.value;
  if (!passageId) {
    console.error(
      "envoyerTousPassagesBrouillon : aucun passage courant défini",
    );
    return;
  }

  const urlEnvoi = urlSendToApi + passageId
  const res = await fetch(urlEnvoi, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passages: payloads }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const ids = payloads.map((p) => p.passageId);
  await nettoyerPassagesSynchronises(ids);
  return { envoyes: ids };
}

// les valeurs de start et end sont incluses
export const range = (start, end, step = 1) => {
  let output = [];

  if (typeof end === "undefined") {
    end = start;
    start = 0;
  }

  for (let i = start; i <= end; i += step) {
    output.push(i);
  }

  return output;
};
