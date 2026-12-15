export const lookupBook = (api, code) => api.get('/books/lookup', { params: { code } }).then((r) => r.data);
export const searchBooks = (api, q) => api.get('/books/manage', { params: { q, limit: 8 } }).then((r) => r.data);
export const searchCustomers = (api, q) => api.get('/customers', { params: { q, limit: 8 } }).then((r) => r.data);
export const createSale = (api, body) => api.post('/pos/sales', body).then((r) => r.data);
export const getInvoice = (api, number) => api.get(`/invoices/${number}`).then((r) => r.data);
export const qrToken = (api, id) => api.post(`/invoices/${id}/qr-token`).then((r) => r.data.token);
export const settle = (api, id, body) => api.post(`/invoices/${id}/settlements`, body).then((r) => r.data);
export const createReturn = (api, body) => api.post('/returns', body).then((r) => r.data);
