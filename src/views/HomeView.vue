<script setup>
import UploadPlan from "../components/uploadPlan.vue";
import { etagesConfig } from "@/store/etages";
import { fetchDatas, fetchPostes, isCurrentPassageBrouillon, envoyerTousPassagesBrouillon } from "@/store/postes";
import { NomPoste, getNomPoste } from "@/store/posteData";
import { ref, computed, onMounted } from "vue";
import AnnexesPDF from "@/components/AnnexesPDF.vue";
import { jsPDF } from "jspdf";

const clientName = ref(fetchDatas()).value.raisonSociale;
const clientAdresse = ref(fetchDatas()).value.adresse;
const clientNomenclature = ref(fetchDatas()).value.nomenclature;
const etages = ref(etagesConfig);
const modaleOuverte = ref(false);
const datas = ref(fetchDatas());
const postes = ref(fetchPostes());

const currentIsBrouillon = computed(() => isCurrentPassageBrouillon());


function getNbPostes(etage) {
    return postes.value.filter((p) => p.etage === etage).length;
}

function generateStats() {
    const stats = [];

    const types = [...new Set(Object.keys(NomPoste))];

    types.forEach((t) => {
        const filtered = postes.value.filter((p) => p.typePoste === t);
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
  const params = new URLSearchParams(window.location.search);
  if(params.get('url')) {
    localStorage.setItem("url", params.get('url'));
  }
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
  try {
    await envoyerTousPassagesBrouillon();
    location.reload();
  } catch (e) {
    console.error("Envoi échoué :", e);
    alert("Envoi échoué, veuillez réessayer");
  }
}

</script>

<template>
    <main class="container-fluid g-0 vstack fullscreen">
        <nav class="navbar bg-body-tertiary sticky-top border-bottom">
            <div class="container flex-nowrap justify-content-start mb-0">
                <div class="align-self-stretch">
                  <button class="btn ms-0 px-0 me-3" onclick="document.location.href = localStorage.getItem('url');" ><i class="bi bi-arrow-left-square fs-1 align-self-center"></i></button>
                </div>
                <div class="flex-fill"><h1>{{ clientName }}</h1><p class="text-muted mb-0 small">{{ clientAdresse }}</p></div>
            </div>
        </nav>

        <div class="container">
            <h2 class="mt-3">Liste des étages</h2>

            <div class="list-group fs-5 mt-2 mb-4">
              <RouterLink class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" v-for="(etage, rang) in etages"
                  :to="{
                      name: 'etage',
                      params: { etage: etage.id },
                  }"
                  >{{ etage.label }} <span class="badge text-bg-primary rounded-pill">{{ getNbPostes(etage.label) }} poste(s)</span>
              </RouterLink>
            </div>


              <button
              @click="modaleOuverte = true"
              class="btn btn-outline-primary fs-6">
                <i class="bi bi-plus"></i>
                  Ajouter un étage
              </button>

            <div>
              <AnnexesPDF v-show="show" ref="annexesPdfRef"
              :postes="postes"
              >

              </AnnexesPDF>
            </div>

              <h2 class="mt-4">Type de postes</h2>
              <ul class="list-group">
                  <li class="list-group-item d-flex justify-content-between align-items-center" v-for="stat in generateStats()">
                    {{ stat.name }}
                    <span class="badge text-bg-primary rounded-pill">{{ stat.value }}</span>
                  </li>
              </ul>

              <h2 class="mt-4">Nomenclature</h2>
            <pre>{{ clientNomenclature }}</pre>
        </div>

        <div class="fixed-bottom bg-body-tertiary w-100 p-2 d-grid gap-2 border-top">
          <p v-if="currentIsBrouillon" class="alert alert-warning mb-2 mt-2">
            Ce passage n'a pas encore été transmis
          </p>

          <button class="btn btn-primary btn-send-tournee" ref="pdfGenerationButton" @click="save"
          >
            Envoyer dans la tournée
          </button>
        </div>
    </main>

    <UploadPlan
        v-if="modaleOuverte"
        @fermer="modaleOuverte = false"
    ></UploadPlan>

</template>
