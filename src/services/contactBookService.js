import api from "../api/axios";
import { normalizeBlobError } from "../utilits/apiError";

// Contact Book (sidebar): same fields as the City Lifestyle Contact Book.
// Rows are added automatically when somebody registers for Let's Run (one row
// per mobile number, names merged); an admin can also add / edit by hand.

// params: { page, limit, search, status, source, profession, reference, sortBy, sortOrder }
// profession / reference = several values joined with "|"
// -> { success, data: { items, total, totalPages, page, summary: { all, active, inactive } } }
export const getContactBookApi = async (params) => {
  const response = await api.get("/contact-book", { params });
  return response.data;
};

// Options of the Company Category / References filters -> { data: { professions: [], references: [] } }
export const getContactBookFiltersApi = async () => {
  const response = await api.get("/contact-book/filters");
  return response.data;
};

// payload = plain object, or FormData when a photo is picked / removed.
export const createContactBookApi = async (payload) => {
  const response = await api.post("/contact-book", payload);
  return response.data;
};

export const updateContactBookApi = async (id, payload) => {
  const response = await api.put(`/contact-book/${id}`, payload);
  return response.data;
};

export const deleteContactBookApi = async (ids) => {
  const response = await api.post("/contact-book/bulk-delete", { ids });
  return response.data;
};

export const exportContactBookApi = async (params) => {
  try {
    const response = await api.get("/contact-book/export", { params, responseType: "blob" });
    return { blob: response.data, fileName: "Contact_Book.xlsx" };
  } catch (error) {
    throw await normalizeBlobError(error);
  }
};

// Import a .xlsx / .csv. tag = "cl" (saved in City Lifestyle) or "lr" (Let's Run).
// -> { success, message, data: { tagLabel, total, added, merged, unchanged, skipped, problems: [{ row, name, mobile, reason }] } }
export const importContactBookApi = async (file, tag) => {
  const form = new FormData();
  form.append("file", file);
  form.append("tag", tag);
  const response = await api.post("/contact-book/import", form);
  return response.data;
};

// Copy the City Lifestyle Contact Book in now.
export const syncCityLifestyleApi = async () => {
  const response = await api.post("/contact-book/sync-city-lifestyle");
  return response.data;
};
