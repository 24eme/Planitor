export const APIConfig = {
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: new Headers({
    "Content-Type": "application/json",
  }),

  urlGet: "/tournee-technicien/planitor/suivi_infestation/get_in_app/",
  urlSave: "/tournee-technicien/planitor/suivi_infestation/save_in_tournee/",
};

console.log(APIConfig.headers);
console.log(APIConfig.baseURL)
