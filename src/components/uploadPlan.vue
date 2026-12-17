<script setup>
import { ref } from 'vue'
import { ajouterEtage } from '../store/etages.js'
import { Etages } from '@/store/posteData.js';

//avec vue on fait remonter les evenements
//la on envoit levenement pour fermer la modale
const emit = defineEmits(['fermer']);

const checkPlan = ref(false)
const nomPlan = ref('');
const fichier = ref(null);

function onFichierSelectionne(event) {
  fichier.value = event.target.files[0] ?? null;
}

function lireDimensions(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')) }
    img.src = url;
  })
}

async function ajouter() {

  let blob = null;
  let bounds = null;

  if (fichier.value) {
    try {
      const img = await lireDimensions(fichier.value);
      bounds = [[0, 0], [img.naturalHeight, img.naturalWidth]];
      blob = fichier.value;
    } catch (e) {
      console.error(e);
      return;
    }
  }

  try {
    await ajouterEtage(nomPlan.value.trim(), blob, bounds);
    emit('fermer');
  } catch (e) {
    console.error(e);
  }
}
</script>

<template>
  <div class="modal d-block" style="background: rgba(0,0,0,0.5)">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">Ajout d'un plan</h5>
          <button class="btn-close" @click="emit('fermer')"></button>
        </div>
        <form @submit.prevent="ajouter">
          <div class="modal-body">
            <div class="mb-3">
              <label for="nomEtage" class="form-label">Nom de l'étage</label>
              <input id="nomEtage" type="text" class="form-control" list="etagesParDefaut" v-model="nomPlan" required/>
              <datalist id="etagesParDefaut">
                  <option v-for="etage in Etages" :value="etage"></option>
              </datalist>
            </div>
            <div class="mb-3 form-check">
              <input class="form-check-input" id="needPlan" type="checkbox" v-model="checkPlan" />
              <label class="form-check-label" for="needPlan" >Cocher si pas de plan</label>
            </div>
            <div class="mb-3">
              <label for="imageEtage" class="form-label">
                Image du plan <small class="text-muted">(optionnelle)</small>
              </label>
              <input id="imageEtage" type="file" accept="image/*" class="form-control" @change="onFichierSelectionne"
                    :class="{ 'disabled opacity-50': checkPlan }" :disabled="checkPlan" :required="!checkPlan"
              />
              <small class="text-muted">Sans image, l'étage sera créé sans fond de carte. Vous pourrez en ajouter une plus tard.</small>
            </div>
            <button type="submit" class="btn btn-primary">
              Ajouter
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
