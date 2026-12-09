import api from "../api/axios";

// Open / Close switch of the public Let's Run form (/lets-run).
// -> { success, data: { letsRun: { open: true|false } } }
export const getFormSwitchesApi = async () => {
  const response = await api.get("/form-switches");
  return response.data;
};

// name: "letsRun", open: true | false (admin only)
export const setFormSwitchApi = async (name, open) => {
  const response = await api.put(`/form-switches/${name}`, { open });
  return response.data;
};
