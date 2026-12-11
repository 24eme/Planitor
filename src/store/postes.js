import { ref } from 'vue'
import { normalizeLabel } from './etages.js'
import { getPlanImage } from './db.js'
import { APIConfig } from "./APIConfig.js";

const STORAGE_KEY = "datas";
const urlGetApi = APIConfig.baseURL + APIConfig.urlGet;

let enModif = false;

function marquerEnModif() {
  enModif = true;
}

function lireStorage() {
  const brut = localStorage.getItem(STORAGE_KEY);
  if (!brut) {
    return { plan: null, passageId: null, postes: [] };
  }
  try {
    const parsed = JSON.parse(brut);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      console.error("Format de storage invalide, réinitialisation.");
      return { plan: null, passageId: null, postes: [] };
    }

    return {
      plan: parsed.plan ?? null,
      passageId: parsed.passageId ?? null,
      postes: parsed.postes ?? [],
    };
  } catch (e) {
    console.error("Données corrompues dans localStorage, réinitialisation.", e);
    return { plan: null, passageId: null, postes: [] };
  }
}

const datasRef = ref(lireStorage());
const postesRef = ref(datasRef.value.postes);

export { postesRef, datasRef }

import { putPlanImage, dataURLtoBlob } from './db.js'

function toArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === 'object') {
    return Object.values(value);
  }

  return [];
}

export async function importFromServer() {
  if (enModif) {
    console.warn("importFromServer ignorée : modifications locales en cours");
    return;
  }

  try {
    const res = await fetch(urlGetApi + datasRef.value.passageId, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const datas = await res.json();

    const planFromServer = toArray(datas.plan)[0];
    const postesArray = toArray(datas.postes);

    let planMeta = null;
    const imagesToStore = [];

    if (planFromServer) {
      const planId = planFromServer.id;
      const etagesMeta = {};

      (planFromServer.etages).forEach((etage, index) => {
        etagesMeta[index] = {
          label:  etage.label,
          bounds: etage.bounds,
        };
        if (etage.image) {
          try {
            imagesToStore.push({
              id: `${planId}::${normalizeLabel(etage.label)}::${index}`,
              blob: dataURLtoBlob(etage.image),
            });
          } catch (e) {
            console.error(`Image invalide ${planId} étage ${index}`, e);
          }
        }
      });

      planMeta = {
        id:           planId,
        dateCreation:  planFromServer.dateCreation,
        etablissement: planFromServer.etablissement,
        identifiant:   planFromServer.identifiant,
        etages:        etagesMeta,
      };
    }

    await Promise.all(
      imagesToStore.map(({ id, blob }) => putPlanImage(id, blob))
    );

    datasRef.value = {
      plan: planMeta,
      passageId: datas.passageId,
      etablissementRS: datas.etablissementRS.replaceAll(" ", "\u00A0"),
      postes: postesArray,
    };
    postesRef.value = postesArray;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(datasRef.value));
  } catch (e) {
    console.error('mauvaise réception des données : ', e);
  }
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

export function ecrirePostes(postes) {
  marquerEnModif();
  datasRef.value.postes = postes;
  postesRef.value = postes;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(datasRef.value));
}

export function ecrirePlan(plan) {
  marquerEnModif();
  datasRef.value.plan = plan;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(datasRef.value));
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
  }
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
  })
}

export async function construirePayloadPourServeur() {
  const datas = datasRef.value;
  const plan = datas.plan;

  if (!plan) {
    return {
      passageId: datas.passageId,
      etablissementRS: datas.etablissementRS,
      postes: datas.postes,
      plan: [],
    };
  }

  const planId = plan.id;
  const etagesArray = await Promise.all(
    Object.entries(plan.etages).map(async ([index, etage]) => {
      const blob = await getPlanImage(`${planId}::${normalizeLabel(etage.label)}::${index}`);
      if (!blob) {
        return { label: etage.label, bounds: etage.bounds };
      }
      return {
        label:  etage.label,
        bounds: etage.bounds,
        image:  await blobToBase64(blob),
      };
    })
  );

  return {
    passageId: datas.passageId,
    etablissementRS: datas.etablissementRS,
    postes: datas.postes,
    plan: {
      id:            plan.id,
      dateCreation:  plan.dateCreation,
      etablissement: plan.etablissement,
      identifiant:   plan.identifiant,
      etages:        etagesArray,
    },
  };
}
