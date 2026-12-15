export const stockList = (api, params) => api.get('/inventory', { params }).then((r) => r.data);
export const movements = (api, params) => api.get('/inventory/movements', { params }).then((r) => r.data);
export const adjust = (api, body) => api.post('/inventory/adjustments', body).then((r) => r.data);
export const suppliers = (api) => api.get('/suppliers').then((r) => r.data);
export const purchases = (api, params) => api.get('/purchases', { params }).then((r) => r.data);
