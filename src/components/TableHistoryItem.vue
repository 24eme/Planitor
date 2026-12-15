<script setup>
import { ref } from 'vue'
import { PosteStatuts } from '@/store/posteData';

const props = defineProps({
  entry: { type: Object, required: true, },
  diff: { type: Array, required: false, },
})

const TypeLibelles = Object.freeze({
  "pourcentage_conso": "Consommation",
  "coordonnees.lat": "Position",
  "coordonnees.lng": "Position",
  "typePoste": "Type",
  "idPoste": "Numéro",
  "zone": "Zone",
})

const open = ref(false)

const dateTimeLocale = globalThis.navigator.language;
const timeOptions = {
    hour: "numeric",
    minute: "numeric",
};

function formatTime(date) {
    const d = new Date(date);
    return d.toLocaleTimeString(dateTimeLocale, timeOptions);
}

function getStatutInfo(statut) {
    return PosteStatuts.getInfos(statut);
}

function hasBeenMoved() {
  return props.diff.some((d) => String(d.type).startsWith('coordonnees'))
}

function hasConso() {
  return props.diff.some((d) => d.type === "pourcentage_conso")
}

function getConso() {
  console.log( props.diff.find((d) => d.type === "pourcentage_conso") )
  return  props.diff.find((d) => d.type === "pourcentage_conso")
}
</script>

<template>
<div class="hstack gap-2 flex-wrap">
    <div class="text-secondary">
        {{ formatTime(entry.timestamp) }}
    </div>
    <div class="border border-subtle rounded p-2 lh-1">
        <span :class="getStatutInfo(entry.statut).icon"></span>
    </div>
    <div>
        <p class="m-0 fw-bold">
            {{ getStatutInfo(entry.statut).description }}
        </p>
        <p v-if="entry.comment" class="m-0 text-secondary">
            {{ entry.comment }}
        </p>
        <p v-if="diff.length && hasBeenMoved()" class="m-0 text-secondary">
            Déplacé
        </p>
    </div>
    <div v-if="entry.statut === PosteStatuts.FAIT && hasConso() && getConso().new >= 0" class="flex-grow-1 text-center">
        <p class="fw-bold">Consommation</p>
        <span
            class="badge text-decoration-line-through bg-secondary-subtle border border-secondary-subtle text-secondary-emphasis"
        >
            {{ getConso().old }}%
        </span>
        <span class="mx-2 bi bi-arrow-right"></span>
        <span
            class="badge bg-success-subtle border border-success-subtle text-success-emphasis"
        >
            {{ getConso().new }}%
        </span>
    </div>
    <div v-else-if="entry.statut === PosteStatuts.MODIFICATION" class="flex-grow-1 text-end">
        <button class="border border-subtle rounded p-2 lh-1" @click="open = !open">
            <span class="bi" :class="{ 'bi-plus': !open, 'bi-dash': open }"></span>
        </button>
    </div>
</div>
<div v-if="diff.length" class="more" :class="{ open: open }">
    <div v-for="v in diff" class="d-block my-2">
        <p class="fw-bold">
            {{ TypeLibelles[v.type] }} :
            <span
                class="badge text-decoration-line-through bg-secondary-subtle border border-secondary-subtle text-secondary-emphasis"
            >
                {{ v.old }}
            </span>
            <span class="mx-2 bi bi-arrow-right"></span>
            <span
                class="badge bg-success-subtle border border-success-subtle text-success-emphasis"
            >
                {{ v.new }}
            </span>
        </p>
    </div>
</div>
</template>

<style>
.more {
    display: none;

    &.open {
        display: block;
    }
}
</style>
