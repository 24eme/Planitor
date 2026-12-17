<script setup>
import { computed } from "vue";
import { PrefixPoste, getPrefixPoste, getNomPoste, newHistoryEntry, PosteStatuts } from "@/store/posteData.js";
import { postesRef, ecrirePostes } from "@/store/postes.js";


const props = defineProps({
  postes: { type: Array, default: () => [] },
});

const emit = defineEmits(["posteSelected"]);

const ORDRE_TYPES = Object.keys(PrefixPoste);

const sortedPostes = computed(() => {
  let postes = {};

  for(let p of props.postes) {
    if(!postes[p.zone]) {
      postes[p.zone] = [];
    }
    postes[p.zone].push(p);
    postes[p.zone] = postes[p.zone].sort((a, b) => {
      const ia = ORDRE_TYPES.indexOf(a.typePoste);
      const ib = ORDRE_TYPES.indexOf(b.typePoste);
      const ka = ia === -1 ? Infinity : ia;
      const kb = ib === -1 ? Infinity : ib;
      if (ka !== kb) return ka - kb;
      return (parseInt(a.idPoste) || 0) - (parseInt(b.idPoste) || 0);
    })
  }
  return postes;
});

function setAllConso(zone, event) {
  const val = event.target.value;

  const nouvelleValeur = val === "NPPS" ? -1 : Number(val);

  props.postes
    .filter((p) => p.zone === zone && p.statut === PosteStatuts.A_FAIRE)
    .forEach((p) => {
      p.pourcentage_conso = nouvelleValeur;
      p.statut = PosteStatuts.FAIT;
      p.history.push(newHistoryEntry(p));
    });

  ecrirePostes([...postesRef.value]);
}
</script>

<template>
  <div class="px-2 mt-3">
  <h1>Liste des postes</h1>
  <div v-for="(postes,zonePoste) in sortedPostes">
    <div class="d-flex justify-content-between align-items-center mt-3 mb-1">
      <h2 class="m-0">{{ zonePoste }}</h2>
      <select
        @change="setAllConso(zonePoste, $event)"
      >
        <option value="" selected></option>
        <option value="NPPS">NPPS</option>
        <option v-for="v in [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]" :value="v">
          {{ v }} %
        </option>
      </select>
    </div>
    <div class="list-group fs-5">
      <button class="list-group-item list-group-item-action" v-for="poste in postes" :key="poste.id" @click="emit('posteSelected', poste)" :class="poste.statut == 'FAIT' ? 'list-group-item-success' : ''">
      <div class="d-flex w-100 justify-content-between">
        <span><span class="badge rounded-pill text-bg-dark">{{getPrefixPoste(poste.typePoste)}}{{ poste.idPoste }}</span><span class="ms-4">{{ getNomPoste(poste.typePoste) }}</span></span>
        <span class="font-monospace" v-if="poste.pourcentage_conso == -1">NPPS</span>
        <span class="font-monospace" v-else>{{ poste.pourcentage_conso }} %</span>
      </div>
      </button>
    </div>
  </div>
  </div>
</template>
