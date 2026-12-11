import api from "../api/axios";
import { normalizeBlobError } from "../utilits/apiError";

// Contact Book (sidebar). Everybody who registered for Let's Run, ONE row per
// mobile number. Rows are added automatically by the backend when somebody
// registers; the same number with another name is merged into the same row.

// params: { page, limit, search }
// -> { success, data: { items, total, totalPages, page } }
export const getContactBookApi = async (params) => {
  const response = await api.get("/contact-book", { params });
  return response.data;
};

// { name?, email? }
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
