<script setup>
import Carte from "../components/carte.vue";
import Liste from "../components/Liste.vue";
import TableInfoPoste from "@/components/TableInfoPoste.vue";
import OverCard from "@/components/OverCard.vue"
import FAB from "@/components/FAB.vue"
import Filters from "@/components/Filters.vue";
import { etagesConfig } from "@/store/etages";
import { ecrirePostes, fetchPostes, range } from "@/store/postes";
import { provide, readonly, ref, unref, watch, computed, capitalize } from "vue";
import { useRoute, useRouter } from "vue-router";
import { newHistoryEntry, PosteStatuts, getNomPoste, getGroupementPoste } from "@/store/posteData";
import { passagePush } from "@/utils/router.js";
import Notification from "@/components/Notification.vue";

const route = useRoute();
const router = useRouter();

const postes = ref(fetchPostes());
const selectedPoste = ref(null);
const selectedFilters = ref([]);
const loadedEtage = ref();
const loadedEtageId = ref();
const notification = ref([]);
const loadedEtageBounds = ref(null);
const withArchived = ref(false)
const showListe = ref(false);

const nextPoste = computed(() => {
    let currentPosteIndex = postesEtageCourant.value.findIndex((p) => p.id === selectedPoste.value.id)
    currentPosteIndex++

    if (currentPosteIndex >= postesEtageCourant.value.length) {
        currentPosteIndex = 0;
    }

    return postesEtageCourant.value.at(currentPosteIndex);
})

const prevPoste = computed(() => {
    let currentPosteIndex = postesEtageCourant.value.findIndex((p) => p.id === selectedPoste.value.id)
    currentPosteIndex--

    if (currentPosteIndex < 0) {
        currentPosteIndex = postesEtageCourant.value.length - 1;
    }

    return postesEtageCourant.value.at(currentPosteIndex);
})

const postesEtageCourant = computed(() =>
  postes.value
    .filter((p) => p.etage === loadedEtage.value)
    .filter(p => {
      if (withArchived.value === true) { return true; }
        return p.statut !== PosteStatuts.ARCHIVE
    })
)

const filteredPostes = computed(() => {
  const base = postesEtageCourant.value;

  if (!selectedFilters.value?.length) {
    return base;
  }

  return base.filter((p) => selectedFilters.value.includes(p.typePoste));
})

const filtersList = computed(() => {
  return [...new Set(postesEtageCourant.value.map((p) => p.typePoste))].sort().map((t) => {
    return Object.fromEntries([
      ["key", t],
      ["value", capitalize(t)],
    ])
  })
})

const checkPostesCoherence = computed(() => {
  const coherence = []

  const types = [...new Set(postes.value.map((p) => getGroupementPoste(p.typePoste)))].sort()
  types.forEach((type) => {
    const allIds = postes.value
      .filter(p => p.statut !== PosteStatuts.ARCHIVE)
      .filter(p => getGroupementPoste(p.typePoste) === type)
      .map(p => parseInt(p.idPoste))
      .sort()

    const shouldBe = range(1, allIds.length)

    if (
      allIds.length !== shouldBe.length
      || ! allIds.every((element, index) => element === shouldBe[index])
    ) {
      coherence.push(`${type} : numéro manquant : [ ${shouldBe.filter(x => !allIds.includes(x))} ]`)
    }
  })

  return coherence
})

watch(() => route.params.etage, checkEtage, { immediate: true });
watch(selectedPoste, (poste) => {
    if (poste === undefined) {
      passagePush(router, { name: "etage", params: { etage: loadedEtageId.value } });
    } else {
      passagePush(router, { name: "posteInfos", params: { etage: loadedEtageId.value, poste: poste.id } });
    }
});
watch(checkPostesCoherence, (msg) => notification.value = msg, { immediate: true })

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
    loadedEtageBounds.value = etage.bounds ?? null;
    showListe.value = (etage.bounds == null);
}

const etageHasImage = computed(() => loadedEtageBounds.value != null);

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
        <nav class="navbar bg-body-tertiary sticky-top border-bottom">
            <div class="container flex-nowrap justify-content-start ">
                <div class="">
                    <RouterLink class="btn px-0 me-3" :to="{ name: 'home', params: { passageId: route.params.passageId } }">
                        <i
                            class="bi bi-arrow-left-square fs-1 align-self-center"
                        ></i
                    ></RouterLink>
                </div>
                <div class="">
                    <h1 class="m-0">{{ loadedEtage }}</h1>
                </div>
                <div class="ms-auto" v-if="etageHasImage">
                      <button class="btn btn-sm px-3 rounded-0 rounded-start" :class="!showListe ? 'btn-dark' : 'btn-outline-dark'" @click="showListe = !showListe"><i
                      class="bi fs-3 bi-map"
                      title="Voir la carte"
                      ></i></button>
                      <button class="btn btn-sm px-3 rounded-0 rounded-end" :class="showListe ? 'btn-dark' : 'btn-outline-dark'" @click="showListe = !showListe"><i
                      class="bi fs-3 bi-list"
                      title="Voir la liste"
                      ></i></button>
                </div>
            </div>
        </nav>

        <Notification v-if="notification.length"
            title="Incohérence"
            :message="notification"
            level="danger"
            @close="notification = []"
        ></Notification>

        <Carte
            v-if="!showListe"
            carteId="carte"
            carteHeight="100%"
            carteWidth="100%"
            :layer="loadedEtage"
            :withArchived="withArchived"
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
