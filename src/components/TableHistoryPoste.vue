<script setup>
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { PosteStatuts } from "@/store/posteData";
import { postesRef } from "@/store/postes";

const route = useRoute();

const dateTimeLocale = globalThis.navigator.language;
const dateOptions = {
    weekday: "short",
    year: "numeric",
    month: "long",
    day: "numeric",
};
const timeOptions = {
    hour: "numeric",
    minute: "numeric",
};

const poste = computed(() =>
    postesRef.value.find((p) => p.id === route.params.poste)
);

const history = computed(() => poste.value.history ?? []);
const diff = [];

buildDiff();

function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString(dateTimeLocale, dateOptions);
}

function formatTime(date) {
    const d = new Date(date);
    return d.toLocaleTimeString(dateTimeLocale, timeOptions);
}

function getStatutInfo(statut) {
    return PosteStatuts.getInfos(statut);
}

function hasBeenMoved(index) {
  return diff[index].some((d) => String(d.type).startsWith('coordonnees'))
}

function hasConso(index) {
  return diff[index].some((d) => d.type === "pourcentage_conso")
}

function diffGet(index, type) {
  return diff[index].find((d) => d.type === type) ?? type
}

function buildDiff() {
  history.value.forEach((_h, i) => {
    diff[i] = getDiff(i)
  })
}

function getDiff(index) {
    if (index === 0) {
        return []
    }

    const o1 = Object.fromEntries(_flatten(history.value[index].data));
    const o2 = Object.fromEntries(_flatten(history.value[index - 1].data));

    const diff = calculateDiff(o1, o2);
    const current = o1;
    let build = [];

    Object.keys(diff)
      .filter((k) =>
          ["pourcentage_conso", "coordonnees.lat", "coordonnees.lng"].includes(k)
      )
      .forEach((k) => {
          build.push({ type: k, old: diff[k], new: current[k] });
      });

    return build;
}

function calculateDiff(o1, o2) {
    return Object.fromEntries(
        Object.entries(o2).filter(([k, v]) => {
            return o1[k] !== v;
        }),
    );
}

function _flatten(o, prefix = '') {
  return Object.entries(o).flatMap(([k, v]) =>
    Object(v) === v  ? _flatten(v, `${prefix}${k}.`) : [ [`${prefix}${k}`, v] ]
  )
}
</script>

<template>
    <div class="p-3 full-card">
        <div class="fs-3">
            <span class="cursor-pointer bi bi-clock-history"></span>
            Historique du poste
        </div>

        <div class="fs-6">
          <RouterLink :to="{
            name: 'posteInfos', params: { passageId: route.params.passageId, etage: route.params.etage, poste: route.params.poste, } }">
                <span class="cursor-pointer bi bi-arrow-left"></span> Retour
            </RouterLink>
        </div>

        <hr class="mb-0" />

        <div class="vstack">
            <div class="history-item" v-for="(item, index) in history">
                <p>{{ formatDate(item.timestamp) }}</p>
                <div class="hstack gap-2 flex-wrap">
                    <div class="text-secondary">
                        {{ formatTime(item.timestamp) }}
                    </div>
                    <div class="border border-subtle rounded p-2 lh-1">
                        <span :class="getStatutInfo(item.statut).icon"></span>
                    </div>
                    <div>
                        <p class="m-0 fw-bold">
                            {{ getStatutInfo(item.statut).description }}
                        </p>
                        <p v-if="item.comment" class="m-0 text-secondary">
                            {{ item.comment }}
                        </p>
                        <p v-if="diff[index].length && hasBeenMoved(index)" class="m-0 text-secondary">
                            Déplacé
                        </p>
                    </div>
                    <div v-if="diff[index].length && hasConso(index)">
                        <p class="m-0 fw-bold text-center">Conso.</p>
                        <span
                            class="badge text-decoration-line-through bg-secondary-subtle border border-secondary-subtle text-secondary-emphasis"
                        >
                            {{ diffGet(index, 'pourcentage_conso').old || "null" }}%
                        </span>
                        <span class="mx-2 bi bi-arrow-right"></span>
                        <span
                            class="badge bg-success-subtle border border-success-subtle text-success-emphasis"
                        >
                            {{ diffGet(index, 'pourcentage_conso').new || "null" }}%
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style>
.full-card {
    overflow-y: auto;
}

.history-item {
    padding: 10px 0px;

    &:not(:last-child) {
        border-bottom: 1px lch(88 0 0) solid;
    }
}
</style>
