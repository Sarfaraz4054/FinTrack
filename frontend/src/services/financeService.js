import api from "./api";

// Remove empty filters so we never send ?search=&type=
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));

const get = (url, params) => api.get(url, { params: clean(params) }).then((r) => r.data);
const send = (method, url, data) => api[method](url, data).then((r) => r.data);

export const transactions = {
  list: (params) => get("/transactions", params),
  get: (id) => get(`/transactions/${id}`),
  create: (data) => send("post", "/transactions", data),
  update: (id, data) => send("put", `/transactions/${id}`, data),
  remove: (id) => api.delete(`/transactions/${id}`),
};

export const categories = {
  list: (type) => get("/categories", { type }),
  create: (data) => send("post", "/categories", data),
  update: (id, data) => send("put", `/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const budgets = {
  list: (params) => get("/budgets", params),
  create: (data) => send("post", "/budgets", data),
  update: (id, data) => send("put", `/budgets/${id}`, data),
  remove: (id) => api.delete(`/budgets/${id}`),
};

export const goals = {
  list: () => get("/goals"),
  get: (id) => get(`/goals/${id}`),
  create: (data) => send("post", "/goals", data),
  update: (id, data) => send("put", `/goals/${id}`, data),
  remove: (id) => api.delete(`/goals/${id}`),
  contribute: (id, data) => send("post", `/goals/${id}/contributions`, data),
};

export const dashboard = {
  summary: (params) => get("/dashboard/summary", params),
  monthlyOverview: (params) => get("/dashboard/monthly-overview", params),
  categoryBreakdown: (params) => get("/dashboard/category-breakdown", params),
  recent: (params) => get("/dashboard/recent-transactions", params),
};

export const reports = {
  monthly: (params) => get("/reports/monthly", params),
  yearly: (params) => get("/reports/yearly", params),
  range: (params) => get("/reports/category", params),
  async exportCsv(params) {
    const response = await api.get("/reports/export", {
      params: clean(params),
      responseType: "blob",
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fintrack-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
