import { reactive } from 'vue'
import { datasRef, ecrirePlan, getCurrentPassageId } from './postes.js'
import { putPlanImage } from './db.js'

export const etagesConfig = reactive([]);

export function etageid2label(etageId) {
  const found = etagesConfig.find((etage) => String(etage.id) === String(etageId));
  return found?.label ?? null;
}

export function normalizeLabel(label) {
  return String(label)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export async function ajouterEtage(label, blob, bounds) {
  let plan = datasRef.value.plan;

  if (!plan) {
      const passageId = getCurrentPassageId();
      if (!passageId) {
        console.error("Aucun passage courant");
        return null;
      }
      const parts = passageId.split('-');
      plan = {
        id: 'PLAN-' + parts[1] + '-' + parts[2],
        dateCreation: null,
        etablissement: 'ETABLISSEMENT-' + parts[1],
        identifiant: parts[1] + '-' + parts[2],
        etages: {},
      };
    }

  const planId = plan.id;
  const etages = { ...(plan.etages) };
  const nextIndex = Object.keys(etages).reduce(
    (max, k) => Math.max(max, Number(k)), -1
  ) + 1

  const boundsFinal = bounds ?? null;
  etages[nextIndex] = { label, bounds: boundsFinal };

  if (blob) {
    await putPlanImage(`${planId}::${nextIndex}`, blob);
  }

  ecrirePlan({ ...plan, etages })
  etagesConfig.push({ id: String(nextIndex), label, bounds: boundsFinal })

  return nextIndex
}

export function importEtagesDepuisStorage() {
  const etages = datasRef.value.plan?.etages ?? {};
  const config = Object.entries(etages).map(([index, e]) => ({
    id: index,
    label: e.label,
    bounds: e.bounds,
  }))
  etagesConfig.splice(0, etagesConfig.length, ...config);
}
