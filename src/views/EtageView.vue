<script setup>
import Carte from "../components/carte.vue";
import Liste from "../components/Liste.vue";
import TableInfoPoste from "@/components/TableInfoPoste.vue";
import OverCard from "@/components/OverCard.vue"
import FAB from "@/components/FAB.vue"
import Filters from "@/components/Filters.vue";
import { etagesConfig, normalizeLabel } from "@/store/etages";
import { ecrirePostes, fetchPostes, fetchDatas } from "@/store/postes";
import { provide, readonly, ref, unref, watch, computed, capitalize } from "vue";
import { useRoute, useRouter } from "vue-router";
import { newHistoryEntry, PosteStatuts } from "@/store/posteData";
import { passagePush } from "@/utils/router.js";

const route = useRoute();
const router = useRouter();

const clientName = ref(fetchDatas()).value.etablissementRS;
const postes = ref(fetchPostes());
const selectedPoste = ref(null);
const selectedFilters = ref([]);
const loadedEtage = ref();
const loadedEtageId = ref();

const showListe = ref(false);

const nextPoste = computed(() => {
    const etagePostes = postes.value.filter((p) => p.etage === loadedEtage.value)
    let currentPosteIndex = etagePostes.findIndex((p) => p.id === selectedPoste.value.id)
    currentPosteIndex++

    if (currentPosteIndex >= etagePostes.length) {
        currentPosteIndex = 0;
    }

    return etagePostes.at(currentPosteIndex);
})

const prevPoste = computed(() => {
    const etagePostes = postes.value.filter((p) => p.etage === loadedEtage.value)
    let currentPosteIndex = etagePostes.findIndex((p) => p.id === selectedPoste.value.id)
    currentPosteIndex--

    if (currentPosteIndex < 0) {
        currentPosteIndex = etagePostes.length - 1;
    }

    return etagePostes.at(currentPosteIndex);
})

const postesEtageCourant = computed(() =>
  postes.value.filter((p) => p.etage === loadedEtage.value)
)

const filteredPostes = computed(() => {
  const base = postesEtageCourant.value;

  if (!selectedFilters.value?.length) {
    return base;
  }

  return base.filter((p) => selectedFilters.value.includes(p.typePoste));
})

const filtersList = computed(() => {
  const etagePostes = postes.value.filter((p) => p.etage === loadedEtage.value)
  return [...new Set(etagePostes.map((p) => p.typePoste))].sort().map((t) => {
    return Object.fromEntries([
      ["key", t],
      ["value", capitalize(t)],
    ])
  })
})

watch(() => route.params.etage, checkEtage, { immediate: true });
watch(selectedPoste, (poste) => {
    if (poste === undefined) {
      passagePush(router, { name: "etage", params: { etage: loadedEtageId.value } });
    } else {
      passagePush(router, { name: "posteInfos", params: { etage: loadedEtageId.value, poste: poste.id } });
    }
});

selectedPoste.value = postes.value.find((p) => p.id === route.params.poste);

provide("selectedPoste", readonly(selectedPoste))
provide("filteredPostes", readonly(filteredPostes))

function checkEtage(paramEtageId) {
    const etage = etagesConfig.find((e) => String(e.id) === String(paramEtageId));
    if (!etage) {
      passagePush(router, { name: 'home' });
      return;
    }
    loadedEtageId.value = etage.id;
    loadedEtage.value = etage.label;
}

function updateFilters(filters) {
  selectedFilters.value = unref(filters); // unref, sinon obligé de faire
                                          // selectedFilters.value.value
                                          // dans les autres fonctions
}

function startNewTournee() {
    postesEtageCourant.value.forEach((poste) => {
        poste.statut = PosteStatuts.A_FAIRE;
        poste.history.push(newHistoryEntry(poste, "Nouveau passage"));
    });
    ecrirePostes(postes.value)
}
</script>

<template>
    <main class="container-fluid g-0 vstack fullscreen">
        <nav class="navbar bg-body-tertiary">
            <div class="container justify-content-start margin-container">
                <div class="col-auto d-flex me-3">
                    <RouterLink :to="{ name: 'home', params: { passageId: route.params.passageId } }">
                        <i
                            class="bi bi-arrow-left-square fs-1 align-self-center"
                        ></i
                    ></RouterLink>
                </div>
                <div class="col-auto flex-grow-1">
                    <h1 class="m-0">{{ loadedEtage }}</h1>
                </div>
                <div class="col-auto">
                      <button class="btn btn-sm px-3 rounded-0 rounded-start" :class="!showListe ? 'btn-dark' : 'btn-outline-dark'" @click="showListe = !showListe"><i
                      class="bi fs-3 bi-map"
                      title="Voir la carte"
                      ></i></button>
                      <button class="btn btn-sm px-3 rounded-0 rounded-end"  :class="showListe ? 'btn-dark' : 'btn-outline-dark'" @click="showListe = !showListe"><i
                      class="bi fs-3 bi-list"
                      title="Voir la liste"
                      ></i></button>
                </div>
            </div>
        </nav>

        <Carte
            v-if="!showListe"
            :key="`${route.params.passageId}::${loadedEtage}`"
            carteId="carte"
            carteHeight="100%"
            carteWidth="100%"
            :layer="loadedEtage"
            @posteSelected="(poste) => (selectedPoste = poste)"
        >
        <template #filters>
          <Filters
            :filtersList="filtersList"
            :selected="selectedFilters"
            @filter="updateFilters"
          />
        </template>
        </Carte>

        <Liste
            v-else
            :postes="filteredPostes"
            @posteSelected="(poste) => (selectedPoste = poste)"
        />

        <FAB
            mainTitle="Ajouter un poste"
            :mainLink="{ name: 'addInfoPoste', params: { passageId: route.params.passageId } }"
            :mainIcons="{ main: 'bi-geo-alt', stack: 'bi-plus' }"
        />

        <button class="btn btn-link opacity-50 position-absolute bottom-0" @click="startNewTournee">[RESET]</button>

        <OverCard v-if="selectedPoste" @close="selectedPoste = undefined">
            <!-- <router-view> => Nested view visible dans router/index.js -->
            <!-- correspond à /:etage/p/:poste et charge TableInfoPoste -->
            <!-- évite de reconstruire une view complète avec une nouvelle -->
            <!-- carte juste pour afficher les infos d'un poste -->
            <router-view
                @next="selectedPoste = nextPoste"
                @prev="selectedPoste = prevPoste"
            ></router-view>
        </OverCard>
    </main>
</template>

<style>
</style>
