export const payments = (api, params) => api.get('/payments', { params }).then((r) => r.data);
export const verifyPayment = (api, id, body) => api.post(`/payments/${id}/verify`, body).then((r) => r.data);
export const reversePayment = (api, id, reason) => api.post(`/payments/${id}/reverse`, { reason }).then((r) => r.data);
export const accounts = (api) => api.get('/accounts').then((r) => r.data);
