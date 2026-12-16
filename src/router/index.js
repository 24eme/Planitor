import { createRouter, createWebHistory } from "vue-router";
import {
  setCurrentPassage,
  getCurrentPassageId,
  importFromServer,
} from "@/store/postes.js";
import { importEtagesDepuisStorage } from "@/store/etages.js";

const routes = [
  {
    path: "/:passageId",
    name: "home",
    component: () => import("@/views/HomeView.vue"),
  },
  {
    path: "/:passageId/etage/:etage",
    name: "etage",
    component: () => import("@/views/EtageView.vue"),
    children: [
      {
        path: "p/:poste",
        name: "posteInfos",
        component: () => import("@/components/TableInfoPoste.vue"),
      },
      {
        path: "p/:poste/history",
        name: "posteHistory",
        component: () => import("@/components/TableHistoryPoste.vue"),
      },
    ],
  },
  {
    path: "/:passageId/etage/:etage/p/add",
    name: "addInfoPoste",
    component: () => import("@/views/AddInfoPosteView.vue"),
    props: { isExistingPoste: false },
  },
  {
    path: "/:passageId/etage/:etage/p/add/coordonnees",
    name: "addCoordonneesPoste",
    component: () => import("@/views/AddCoordonneesPosteView.vue"),
    props: { isExistingPoste: false },
  },
  {
    path: "/:passageId/etage/:etage/p/:poste/edit",
    name: "editInfoPoste",
    component: () => import("@/views/AddInfoPosteView.vue"),
    props: { isExistingPoste: true },
  },
  {
    path: "/:passageId/etage/:etage/p/:poste/move",
    name: "updateCoordonneesPoste",
    component: () => import("@/views/AddCoordonneesPosteView.vue"),
    props: { isExistingPoste: true },
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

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
});

export default router
