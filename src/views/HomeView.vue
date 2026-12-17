<script setup>
import UploadPlan from "../components/uploadPlan.vue";
import { etagesConfig } from "@/store/etages";
import { fetchDatas, fetchPostes, isCurrentPassageBrouillon, envoyerTousPassagesBrouillon } from "@/store/postes";
import { NomPoste, PosteStatuts, getNomPoste } from "@/store/posteData";
import { ref, computed, onMounted } from "vue";
import AnnexesPDF from "@/components/AnnexesPDF.vue";
import { jsPDF } from "jspdf";

const urlBack = ref(fetchDatas()).value.urlBack;
const clientName = ref(fetchDatas()).value.raisonSociale;
const clientAdresse = ref(fetchDatas()).value.adresse;
const clientNomenclature = ref(fetchDatas()).value.nomenclature;
const etages = ref(etagesConfig);
const modaleOuverte = ref(false);
const nomenclatureOuverte = ref(false);
const sending = ref(false);
const datas = ref(fetchDatas());
const postes = ref(fetchPostes());

const currentIsBrouillon = computed(() => isCurrentPassageBrouillon());


function getNbPostes(etage) {
    return postes.value
      .filter(p => p.etage === etage)
      .filter(p => p.statut !== PosteStatuts.ARCHIVE)
      .length;
}

function generateStats() {
    const stats = [];

    const types = [...new Set(Object.keys(NomPoste))];

    types.forEach((t) => {
        const filtered = postes.value
          .filter(p => p.typePoste === t)
          .filter(p => p.statut !== PosteStatuts.ARCHIVE)

        if(filtered.length == 0) {
          return;
        }
        stats.push({
            name: `${getNomPoste(t)}`,
            value: filtered.length,
        });

    });

    return stats;
}

const annexesPdfRef = ref();
const pdfGenerationButton = ref();

const show = false;


onMounted(() => {
  const annexesHtml = annexesPdfRef.value.annexesHtml;
  window.addEventListener("click", function (e) {
    if (e.target == pdfGenerationButton.value) {
      // generatePdfAnnexes(annexesHtml);
    }
  });
});


function generatePdfAnnexes(annexesHtml) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format:"a4",
  });

  const annexesContent = annexesHtml.innerHTML

  doc.html("<div style='display:flex; flex-direction:column;'>" + annexesContent + "</div>", {
    callback: function (doc) {
      doc.save("rapport_annexes.pdf");
    },
    x: 20,
    y: 20,
    width: 750,
    windowWidth: 750,
  });
}


async function save() {
  sending.value = true
  try {
    await envoyerTousPassagesBrouillon();
  } catch (e) {
    console.error("Envoi échoué :", e);
    alert("Envoi échoué, veuillez réessayer");
  } finally {
    sending.value = false
  }
}

</script>

<template>
    <main class="container-fluid g-0 vstack fullscreen">
        <nav class="navbar bg-body-tertiary sticky-top border-bottom">
            <div class="container flex-nowrap justify-content-start mb-0">
                <div class="align-self-stretch">
                  <a class="btn ms-0 px-0 me-3" :href="urlBack"><i class="bi bi-arrow-left-square fs-1 align-self-center"></i></a>
                </div>
                <div class="flex-fill"><h1>{{ clientName }}</h1><p class="text-muted mb-0 small">{{ clientAdresse }}</p></div>
            </div>
        </nav>

        <div class="container">
            <h2 class="mt-4">Liste des étages</h2>

            <div class="fs-4 mt-4 mb-4" v-if="etages.length">
                <div class="list-group shadow-sm">
                    <RouterLink class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" v-for="(etage, rang) in etages"
                      :to="{
                          name: 'etage',
                          params: { etage: etage.id },
                      }"
                      ><i class="bi bi-chevron-right"></i> {{ etage.label }} <span class="badge text-bg-primary rounded-pill">{{ getNbPostes(etage.label) }} poste(s)</span>
                    </RouterLink>
                </div>

              <button
              @click="modaleOuverte = true"
              class="btn btn-outline-primary btn-lg mt-5">
                <i class="bi bi-plus"></i>
                  Ajouter un étage
              </button>
            </div>
            <div v-else>
                <div class="card border-0 shadow-sm">
                    <div class="card-body p-5 text-center">
                        <div class="mb-3" style="font-size:3rem;"><span class="bi bi-map"></span></div>
                        <h6 class="fw-bold mb-2">Pas encore d'étage</h6>
                        <p class="text-muted small mb-4">
                            L'établissement n'a pas d'étage configuré pour le moment. Utilisez le bouton pour en ajouter un.
                        </p>
                        <button
                            @click="modaleOuverte = true"
                            class="btn btn-outline-primary btn-sm"
                        >
                            <i class="bi bi-plus"></i>
                            Ajouter un étage
                        </button>
                    </div>
                </div>
            </div>


            <div>
              <AnnexesPDF v-show="show" ref="annexesPdfRef"
              :postes="postes"
              >

              </AnnexesPDF>
            </div>

            <div v-if="etages.length">
              <h2 class="mt-4">Type de postes</h2>
              <ul class="list-group">
                  <li class="list-group-item d-flex justify-content-between align-items-center" v-for="stat in generateStats()">
                    {{ stat.name }}
                    <span class="badge text-bg-primary rounded-pill">{{ stat.value }}</span>
                  </li>
              </ul>
            </div>

            <hr class="my-4" />

            <div class="card border-0 mb-5">
                <div class="card-header" @click="nomenclatureOuverte = !nomenclatureOuverte">
                    Nomenclature
                    <i class="bi bi-chevron-down transition-rotate nomenclature-chevron float-end"
                        :class="{ 'rotate-180': nomenclatureOuverte }"
                    ></i>
                </div>
                <div class="card-body border transition-display" :class="{ 'd-none': !nomenclatureOuverte , 'd-block': nomenclatureOuverte }" >
                    <pre>{{ clientNomenclature }}</pre>
                </div>
            </div>
        </div>

        <div class="sticky-bottom bg-body-tertiary w-100 p-2 d-grid gap-2 border-top mt-auto">
          <p v-if="currentIsBrouillon" class="alert alert-warning mb-2 mt-2">
            Ce passage n'a pas encore été transmis
          </p>

          <button class="btn btn-primary btn-send-tournee"
            :class="{ disabled: sending }"
            ref="pdfGenerationButton"
            @click="save"
          >
            <span :class="{ 'disabled spinner-border spinner-border-sm': sending }"></span>
            Envoyer dans la tournée
          </button>
        </div>
    </main>

    <UploadPlan
        v-if="modaleOuverte"
        @fermer="modaleOuverte = false"
    ></UploadPlan>

</template>

<style scoped>
.transition-rotate, .transition-display {
    transition: transform 0.2s ease, display 0.5s linear;
}
.rotate-180 {
    transform: rotate(180deg);
}
</style>
