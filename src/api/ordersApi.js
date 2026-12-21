export const placeOrder = (api, body) => api.post('/orders', body).then((r) => r.data);
export const myOrders = (api, params) => api.get('/orders/my', { params }).then((r) => r.data);
export const myOrder = (api, id) => api.get(`/orders/my/${id}`).then((r) => r.data);
export const cancelMyOrder = (api, id, reason) => api.post(`/orders/my/${id}/cancel`, { reason }).then((r) => r.data);
export const submitOrderPayment = (api, id, body) => api.post(`/orders/my/${id}/payment`, body).then((r) => r.data);
export const adminOrders = (api, params) => api.get('/orders', { params }).then((r) => r.data);
export const setOrderStatus = (api, id, body) => api.patch(`/orders/${id}/status`, body).then((r) => r.data);
export const adminOrder = (api, id) => api.get(`/orders/${id}`).then((r) => r.data);
