<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
    posteData,
    PosteStatuts,
    reinitialiserPosteData,
    newHistoryEntry,
} from "@/store/posteData.js";
import { createPoste, fetchPostes } from "@/store/postes.js";
import Carte from "../components/carte.vue";
import Notification from "@/components/Notification.vue";
import FAB from "@/components/FAB.vue";
import { etagesConfig } from "@/store/etages.js";
import { passagePush } from "@/utils/router.js";

const props = defineProps({
    isExistingPoste: Boolean,
});

const router = useRouter();
const route = useRoute();
const enregistrement = ref(false);
const erreur = ref(null);
const allPostes = ref(fetchPostes())
const coordonneesToStore = ref({})

const posteToPin = (props.isExistingPoste)
  ? allPostes.value.find((p) => p.id === route.params.poste)
  : posteData
;

const backLink = (props.isExistingPoste)
  ? { name: 'etage' }
  : { name: 'addInfoPoste' }
  ;

function valider() {
  posteToPin.coordonnees = coordonneesToStore.value;
  if (props.isExistingPoste === false) {
      create()
  } else {
      update()
  }
}

const etageCourant = etagesConfig.find(
    (e) => String(e.label) === String(posteToPin.etage)
);
const etageSansImage = etageCourant?.bounds == null;
if(etageSansImage) {
  valider()
}

function create() {
    enregistrement.value = true;
    erreur.value = null;
    try {
      if (etageSansImage) {
        posteToPin.coordonnees = null;
      }
      posteToPin.statut = PosteStatuts.CREE;
      posteToPin.history.push(newHistoryEntry(posteToPin));
      posteToPin.statut = PosteStatuts.FAIT;
      posteToPin.history.push(newHistoryEntry(posteToPin, posteToPin.commentaire_suivi_conso))
      const newPoste = createPoste({ ...posteToPin });
      reinitialiserPosteData();
      passagePush(router, { name: "etage", params: { etage: route.params.etage } });
    } catch (e) {
        erreur.value = "Impossible d'enregistrer le poste. Réessaie.";
    } finally {
      enregistrement.value = false;
    }
}

function update() {
    enregistrement.value = true;
    erreur.value = null;

    try {
        posteToPin.statut = PosteStatuts.MODIFICATION;
        posteToPin.history.push(newHistoryEntry(posteToPin))
        posteToPin.statut = PosteStatuts.FAIT;
        posteToPin.history.push(newHistoryEntry(posteToPin))
        router.push({ name: "posteInfos", params: { poste: posteToPin.id } });
    } catch (e) {
        erreur.value = "Impossible d'enregistrer le poste. Réessaie.";
    } finally {
        enregistrement.value = false;
    }
}

function updatePosteCoordinate(coordinates) {
  if (carteBougee.value) {
    coordonneesToStore.value = coordinates;
  }
}

const carteBougee = ref(false);

function onUserMoved() {
    carteBougee.value = true;
}
</script>

<template>
    <main class="container-fluid g-0 vstack fullscreen">
      <nav class="navbar bg-body-tertiary">
          <div class="container justify-content-start flex-nowrap margin-container">
              <div class="col-auto d-flex me-3">
                  <RouterLink :to="backLink">
                      <i class="bi bi-arrow-left-square fs-1 align-self-center"></i>
                  </RouterLink>
              </div>
              <div class="col-auto flex-grow-1 flex-fill">
                  <h1 class="m-0">
                      {{ etageSansImage ? "Créer le poste" : "Positionner le poste" }}
                  </h1>
                  <small v-if="!etageSansImage">
                      Fais défiler la carte pour placer le viseur au bon endroit
                  </small>
                  <small v-else>
                      Pas de plan pour cet étage. Le poste sera positionné plus tard.
                  </small>
              </div>
          </div>
      </nav>


        <div v-if="!etageSansImage" class="text-center flex-grow-1">
            <div class="carte-wrapper">
                <Carte
                    carteId="carte"
                    carteHeight="100%"
                    carteWidth="100%"
                    :hasCoordinatesSelector="true"
                    :layer="posteToPin.etage"
                    :selectorPoste="posteToPin"
                    @move="updatePosteCoordinate"
                    @userMoved="onUserMoved"
                ></Carte>
            </div>
        </div>

        <Notification
            v-if="erreur"
            level="danger"
            :message="erreur"
            @close="erreur = null"
        />

        <div :class="{ 'fab-inactif': !etageSansImage && !carteBougee }">
          <FAB
              :mainTitle="etageSansImage ? 'Créer le poste' : 'Valider le placement'"
              :mainIcons="{ main: 'bi-geo-alt', stack: 'bi-check' }"
              @click="valider"
          ></FAB>
        </div>
    </main>
</template>

<style>

.fab-inactif {
    opacity: 0.45;
    pointer-events: none;
    filter: grayscale(1);
}

.carte-wrapper {
    position: relative;
    height: 100%;
}

.viseur {
    position: absolute;
    place-self: center;
    inset: 0;

    background: var(--bs-warning-bg-subtle);
    font-size: 12px;

    border: 2px solid var(--bs-warning);
    border-radius: 50%;
    width: 28px;
    height: 25px;

    pointer-events: none;
    z-index: 1000;
    user-select: none;

    & > span {
        margin-left: -100%;
        margin-right: -100%;
        text-align: center;
    }
}
</style>
