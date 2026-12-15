import { publicApi } from '../Hooks/useAxiosSecure';

export const fetchBooks = (params) => publicApi.get('/books', { params }).then((r) => r.data);
export const fetchBook = (slug) => publicApi.get(`/books/${slug}`).then((r) => r.data);
export const fetchBestsellers = () => publicApi.get('/books/bestsellers').then((r) => r.data);
export const fetchCatalog = (type) => publicApi.get(`/catalog/${type}`).then((r) => r.data);
export const fetchPublicSettings = () => publicApi.get('/settings/public').then((r) => r.data);

export const fetchBanners = () => publicApi.get('/banners').then((r) => r.data);
