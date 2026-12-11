import { createRouter, createWebHistory } from 'vue-router'
import { setCurrentPassage, getCurrentPassageId, importFromServer } from '@/store/postes.js'
import { importEtagesDepuisStorage } from '@/store/etages.js'

const routes = [
  { path: '/:passageId/home', name: 'home', component: () => import('@/views/HomeView.vue') },
  { path: '/:passageId/etage/:etage', name: 'etage', component: () => import('@/views/EtageView.vue') },
  { path: '/:passageId/etage/:etage/p/:poste', name: 'posteInfos', component: () => import('@/components/TableInfoPoste.vue') },
  { path: '/:passageId/addInfoPoste', name: 'addInfoPoste', component: () => import('@/views/AddInfoPoste.vue') },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const passageId = to.params.passageId;
  if (!passageId) {
    return true;
  }

  const isNewPassage = passageId !== getCurrentPassageId();
  if (isNewPassage) {
    setCurrentPassage(passageId);
    await importFromServer();
    importEtagesDepuisStorage();
  }
  return true;
})

export default router
