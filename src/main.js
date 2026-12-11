import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

async function begin() {
  await importFromServer();
  importEtagesDepuisStorage();

  const app = createApp(App);
  app.use(router);
  app.mount('#app');
}

begin();
