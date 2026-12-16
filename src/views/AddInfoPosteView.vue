<script setup>
import {
  posteData,
  PosteStatuts,
  getPrefixPoste,
  NomPoste,
  newHistoryEntry,
  Zones,
} from "@/store/posteData.js";
import { etagesConfig, etageid2label } from "@/store/etages.js";
import { useRoute, useRouter } from "vue-router";
import { ref, computed, watch, onMounted, reactive } from "vue";
import Autocomplete from "@/components/Autocomplete.vue";
import { fetchPostes, range, fetchDatas } from "@/store/postes";

const props = defineProps({
  isExistingPoste: Boolean,
});

const route = useRoute();
const router = useRouter();
const clientNomenclature = ref(fetchDatas()).value.nomenclature;
const allPostes = ref(fetchPostes());
const existingZones = ref([]);

const posteToEdit = props.isExistingPoste
  ? allPostes.value.find((p) => p.id === route.params.poste) || posteData
  : posteData
  ;

const etage = etagesConfig.find(
  (e) => String(e.id) === String(route.params.etage)
);
posteToEdit.etage = etage?.label ?? null;


if (!posteToEdit.etage) {
  posteToEdit.etage = etage?.label ?? null;
}

const zonesCatalogue = Object.values(Zones);
const zonesPersonnalisees = [...new Set(allPostes.value.map((p) => p.zone))]
    .filter((z) => z && !zonesCatalogue.includes(z));

existingZones.value = [...zonesCatalogue, ...zonesPersonnalisees];

const lastZone = computed(() => {
  if (posteToEdit.zone) {
    return posteToEdit.zone;
  }
  const filtered = allPostes.value.filter((p) => p.etage === posteToEdit.etage);
  return filtered.length ? filtered.at(-1).zone : "";
});

const lastType = computed(() => {
  if (posteToEdit.typePoste) {
    return posteToEdit.typePoste;
  }
  const filtered = allPostes.value.filter((p) => p.etage === posteToEdit.etage);
  return filtered.length ? filtered.at(-1).typePoste : null;
});

if (!posteToEdit.typePoste) {
  posteToEdit.typePoste = lastType.value;
}
if (!posteToEdit.zone) {
  posteToEdit.zone = lastZone.value;
}

const etageLabel = computed(() => {
  const label = etageid2label(route.params.etage);
  return label.match(/^[aeéiouh]/i) ? "à l'" + label : "au " + label;
});

const availablePosteNumbers = computed(() => {
    const prefix = getPrefixPoste(posteToEdit.typePoste);
    if (! prefix) {
      return [];
    }

    const currentId = props.isExistingPoste ? route.params.poste : null;

    const etagePostes = allPostes.value.filter(
        (p) => p.etage === posteToEdit.etage
               && getPrefixPoste(p.typePoste) === prefix,
    );

    const used = etagePostes
        .filter((p) => p.id !== currentId)
        .map((p) => parseInt(p.idPoste))
        .filter(Number.isInteger);

    const allNums = etagePostes
        .filter((p) => p.id !== currentId)
        .map((p) => parseInt(p.idPoste))
        .filter(Number.isInteger);
    const max = allNums.length > 0 ? Math.max(...allNums) : 0;

    return range(1, max + 1).filter((i) => !used.includes(i));
});

watch(
    () => posteToEdit.typePoste,
    () => {
        posteToEdit.idPoste = availablePosteNumbers.value.at(0);
    },
);

if (!props.isExistingPoste) {
    posteToEdit.idPoste = availablePosteNumbers.value.at(0) ?? null;
} else if (!posteToEdit.idPoste || posteToEdit.idPoste === "0") {
    posteToEdit.idPoste = availablePosteNumbers.value.at(0);
}

const isValidPosteId = computed(() => {
    return availablePosteNumbers.value.includes(parseInt(posteToEdit.idPoste));
});

const prefixPoste = computed (() => getPrefixPoste(posteToEdit.typePoste));


const autocompleteZones = ref();
const isDisabled = ref(false);

const nomenclatureOuverte = ref(false);


onMounted(() => {
  const autocompleteOptions = autocompleteZones.value.children[1].children[1];
  const config = { attributes: true, attributeFilter: ["style"] };

  const callback = (mutationList, observer) => {
    const autocompleteOptionsDisplay = window.getComputedStyle(autocompleteOptions).getPropertyValue("display");

    for (const mutation of mutationList) {
      if (mutation.type === "attributes") {
        if (autocompleteOptionsDisplay == "block") {
          isDisabled.value = true;
        } else {
          isDisabled.value = false;
        }
      }
    }
  }
  const observer = new MutationObserver(callback);
  observer.observe(autocompleteOptions, config);
});

function archive() {
  if (window.confirm("Archiver le poste ?")) {
    posteToEdit.statut = PosteStatuts.ARCHIVE;
    posteToEdit.history.push(newHistoryEntry(posteToEdit))
    router.push({ name: "etage" });
  }
}

function update() {
    try {
        posteToEdit.statut = PosteStatuts.MODIFICATION;
        posteToEdit.history.push(newHistoryEntry(posteToEdit))
        router.push({ name: "posteInfos", params: { poste: posteToEdit.id } });
    } catch (e) {
      console.log(e)
    } finally {
    }
}

const backLink = props.isExistingPoste ? { name: 'posteInfos' } : { name: 'etage' }
const pageTitle = props.isExistingPoste ? "Modifier un poste" : "Ajouter un poste"

</script>

<template>
    <div class="vstack fullscreen">
        <nav class="navbar bg-body-tertiary sticky-top border-bottom">
            <div class="container justify-content-start margin-container">
                <div class="col-auto d-flex me-3">
                  <RouterLink :to="backLink">
                      <i class="bi bi-arrow-left-square fs-1 align-self-center" style="color: black;"></i>
                  </RouterLink>
                </div>
                <div class="col-auto flex-grow-1">
                    <h1 class="m-0">{{ pageTitle }}</h1>
                </div>
            </div>
        </nav>

        <div class="container vstack justify-content-start">
            <div class="my-0">
                <!-- mettre par défaut l'étage sur lequel il est -->
                <hr />

                <h3>Le poste sera placé {{ etageLabel }}</h3>
                <hr />

            </div>

            <div class="my-2" ref="autocompleteZones">

                <label for="zoneText" class="h4 form-label fw-bold">Zone</label>

                <Autocomplete required="required"
                    id="zoneText"
                    class="mt-0 mb-3"
                    @filter="(zone) => (posteToEdit.zone = zone)"
                    name="autocomplete-zones"
                    placeholder="Cuisine, Réserve, etc ..."
                    :options="existingZones"
                    :initial-value="lastZone"
                ></Autocomplete>
            </div>

            <div class="my-2">
                <label for="typeSelect" class="h4 form-label fw-bold">
                    Type de poste
                </label>
                <select
                    id="typeSelect"
                    class="form-select"
                    aria-label="select-type-poste"
                    v-model="posteToEdit.typePoste"
                    :disabled="isDisabled"
                    :style="{ 'background-color': isDisabled ? 'white' : null }"
                >
                  <option v-for="(nomType, valueType) in NomPoste" :value="valueType">{{ nomType }}</option>
                </select>
            </div>

            <div class="my-2" :class="!getPrefixPoste(posteToEdit.typePoste) ? 'opacity-25' : ''">
              <p class="fs-4 fw-bold mb-2">
                Numéro interne de la machine
              </p>
              <input :disabled="!getPrefixPoste(posteToEdit.typePoste)" class="form-control"
              ></input>

            </div>

            <hr />

            <div class="my-2">
                <button
                    type="button"
                    class="btn btn-link p-0 w-100 text-decoration-none text-reset d-flex justify-content-between align-items-center nomenclature-toggle"
                    :aria-expanded="nomenclatureOuverte"
                    aria-controls="nomenclature-content"
                    @click="nomenclatureOuverte = !nomenclatureOuverte"
                >
                    <h5 class="fw-bold">Nomenclature</h5>
                    <i
                        class="bi bi-chevron-down fs-5 transition-rotate nomenclature-chevron"
                        :class="{ 'rotate-180': nomenclatureOuverte }"
                    ></i>
                </button>

                <div
                    v-show="nomenclatureOuverte"
                    id="nomenclature-content"
                    class="border rounded p-2 mt-2"
                >
                    <pre class="m-0">{{ clientNomenclature }}</pre>
                </div>
            </div>

            <div class="my-2 mt-auto">
                <hr />
                <p class="fs-4 fw-bold mb-2">
                    Numéro du poste<br />
                    <small>- à reporter sur l'installation - </small>
                </p>

                <div class="poste-id-wrapper">
                  <span class="poste-id-prefix display-1">{{ prefixPoste }}</span>
                  <input
                  v-model="posteToEdit.idPoste"
                  class="display-1 bg-secondary-subtle py-2 text-center w-100 rounded-1 poste-id-input"
                  :class="isValidPosteId ? '' : 'border-danger'"
                  inputmode="numeric"
                  @input="posteToEdit.idPoste = posteToEdit.idPoste.replace(/\D/g, '')"
                  />
                </div>

                <div class="m-2">
                  Numéros disponibles : {{ availablePosteNumbers }}
                </div>
            </div>
            <hr />
        </div>

        <div class="sticky-bottom bg-body-tertiary w-100 p-2 d-grid gap-2 border-top">
            <component v-if="!isExistingPoste"
                :is="isValidPosteId ? 'router-link' : 'span'"
                :to="{ name: 'addCoordonneesPoste' }"
                class="btn btn-primary custom-btn-primary"
                :class="isValidPosteId ? '' : 'disabled'"
            >
                Continuer
            </component>
            <div v-else class="btn-group" role="group">
                <button @click="update" type="button"
                    :class="{ disabled: !isValidPosteId }"
                    class="btn btn-primary custom-btn-primary"
                >
                    Modifier
                </button>
                <button @pointerdown="archive" type="button"
                    class="btn btn-light border ms-1 custom-btn-primary flex-grow-0"
                >
                    <span class="bi bi-archive"></span>
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.poste-id-wrapper {
    position: relative;
}

.poste-id-prefix {
    position: absolute;
    left: 8rem;
    top: 50%;
    transform: translateY(-50%);
    color: var(--bs-secondary-color);
    pointer-events: none;
    user-select: none;
}

.poste-id-input {
  text-indent: 1rem;
}

.nomenclature-chevron {
    color: #000;
    display: inline-block;
    transition: transform 0.2s ease;
}

.rotate-180 {
    transform: rotate(180deg);
}

pre {
    white-space: pre-wrap;
}
</style>
