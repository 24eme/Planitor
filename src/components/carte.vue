<script setup>
import { onMounted, onUnmounted, watch, inject } from "vue";
import { etagesConfig, normalizeLabel } from "@/store/etages.js";
import { posteData, PosteStatuts, getPrefixPoste } from "@/store/posteData.js";
import { postesRef, datasRef } from "@/store/postes.js";
import { getPlanImage } from "@/store/db.js";
import {
    toLeafletMarker,
    selectPoste,
    setFiltered,
    leafletAddClass,
    _debounce,
} from "@/leaflet/utils.js";
import { useRoute } from 'vue-router';

const route = useRoute();

const props = defineProps({
    carteId: String,
    carteWidth: String,
    carteHeight: String,
    hasCoordinatesSelector: Boolean,
    withArchived: Boolean,
    layer: String,
    selectorPoste: { type: Object, required: false },
});

const emit = defineEmits(["move", "posteSelected", "userMoved"]);

const groupes = [];
const imageObjectUrls = [];
const selectedPoste = inject("selectedPoste", undefined);
const filteredPostes = inject("filteredPostes", []);

function construireCleImage(etage) {
  const planId = datasRef.value.plan?.id;
  if (planId == null) {
    return null;
  }
  return `${planId}::${etage.id}`;
}

async function resoudreImage(etage) {
  const cle = construireCleImage(etage);
  if (!cle) {
    console.warn("Clé non construite");
    return null;
  }

  const blob = await getPlanImage(cle);
  if (!blob) {
    console.warn(`Pas d'image en Indexed Base pour la clé ${cle}`);
    return null;
  }

  const url = URL.createObjectURL(blob);
  imageObjectUrls.push(url);
  return url;
}

async function construireGroupeEtage(etage) {
  const imageSrc = await resoudreImage(etage);
  if (!imageSrc) {
    console.warn(`Pas d'image pour l'étage ${etage.id}`);
    return null;
  }
  const calque = L.imageOverlay(imageSrc, etage.bounds);
  const marqueurs = L.layerGroup();
  const layerGroupe = L.layerGroup([calque, marqueurs]);
  layerGroupe.bounds = etage.bounds;
  groupes.push({ layerGroupe, label: etage.label, id: etage.id });
  return groupes.at(-1);
}

onMounted(async () => {
  for (const etage of etagesConfig) {
    if (etage.id === route.params.etage) {
      await construireGroupeEtage(etage);
    }
  }

  const map = L.map(props.carteId, {
    contextmenu: true,
    zoomControl: true,
    minZoom: -3,
    maxZoom: 10,
    maxNativeZoom: 5,
    zoomSnap: 0,
    boxZoom: false,
    wheelDebounceTime: 100,
    crs: L.CRS.Simple,
    attributionControl: false,
    zoomControl: false,
  });

  L.control.attribution({ position: "bottomleft" }).addTo(map);
  L.control.zoom({ position: "topright" }).addTo(map);

  function mettreAJourCoordonnees() {
    const centre = map.getCenter();
    emit("move", { lat: centre.lat, lng: centre.lng });
  }

  const initialLayerIndex = groupes.findIndex(g => g.label === props.layer);
  const initialLayer = initialLayerIndex !== -1 ? groupes[initialLayerIndex] : groupes[0];

  if (!initialLayer) {
    console.warn('Aucun étage disponible pour construire la carte');
    return;
  }

  initialLayer.layerGroupe.addTo(map);
  map.fitBounds(initialLayer.layerGroupe.bounds);

  chargerPostes();
  mettreAJourCoordonnees();
  map.on("move", _debounce(mettreAJourCoordonnees));
  map.on("dragstart", () => emit("userMoved"));

  watch(selectedPoste, (poste) => selectPoste(map, poste), { immediate: true });
  watch(filteredPostes, (postes) => setFiltered(map, postes), { immediate: true });
  watch(postesRef, () => {
    removeAllMarkers(map, initialLayer);
    chargerPostes();
  }, { deep: true });

});

onUnmounted(() => {
  imageObjectUrls.forEach(url => URL.revokeObjectURL(url));
  imageObjectUrls.length = 0;
});

function chargerPostes() {
    try {
        postesRef.value.forEach((poste) => {
            const groupe = groupes.find((g) => normalizeLabel(g.label) === normalizeLabel(poste.etage));
            if (!groupe || !poste.coordonnees) return;
            if (props.withArchived === false && poste.statut === PosteStatuts.ARCHIVE) {
                return
            }

            const leafletMarker = toLeafletMarker(poste)
                .on("click", () => emit("posteSelected", poste))
                .addTo(groupe.layerGroupe);

            leafletAddClass(
                leafletMarker._icon,
                PosteStatuts.getInfos(poste.statut).class,
            );

            if (props.selectorPoste && props.selectorPoste.id === poste.id) {
                leafletAddClass(leafletMarker._icon, "opacity-25")
            }
        });
    } catch (e) {
        console.error("Impossible de charger les postes :", e);
    }
}

function removeAllMarkers(map, initialLayer) {
    initialLayer.layerGroupe.eachLayer((layer) => {
        if (!(layer instanceof L.Marker)) {
            return;
        }
        initialLayer.layerGroupe.removeLayer(layer)
    })
    map.eachLayer((layer) => {
        if (!(layer instanceof L.Marker)) {
            return;
        }
        map.removeLayer(layer)
    })
}

</script>

<template>
    <div :id="carteId" :style="{ height: carteHeight, width: carteWidth }">
        <slot name="filters"></slot>
    </div>

    <div v-if="hasCoordinatesSelector" class="viseur">
        <span>{{getPrefixPoste(selectorPoste.typePoste)}}{{ selectorPoste.idPoste }}</span>
    </div>
</template>

<style>
.leaflet-marker-poste > div {
    color: #fff;
    border: 2px solid;
    border-radius: 50%;

    width: 100%;
    height: 100%;

    display: flex;
    justify-content: center;
    align-items: center;

    background-color: lch(from var(--accent) l c h);
    border-color: lch(from var(--accent) calc(l - 20) calc(c + 40) h);
    color: black;
}

.leaflet-marker-poste-selected > div {
    --accent: lch(94 17 82) !important;
    color: #111 !important;
}

.leaflet-marker-done > div {
    --accent: lch(68 30 144);
    color: #111;
}
.leaflet-marker-todo > div {
    --accent: lch(48 61 24);
    color: #eee;
}
.leaflet-marker-missing > div,
.leaflet-marker-archived > div {
    --accent: lch(88 0 0);
    border-color: lch(from var(--accent) calc(l - 20) c h);
    border-style: dashed;
    color: #333;
}
.leaflet-marker-swapped > div {
    --accent: lch(79 35 242);
    color: #eee;
}
.leaflet-marker-filtered > div {
    opacity: 0.2;
}
</style>
