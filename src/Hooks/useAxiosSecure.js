import { useMemo } from 'react';
import axios from 'axios';
import { auth } from '../firebase/firebase.config';
import { clearEmployeeSession, getEmployeeSession } from '../utils/employeeSession';

// One axios instance. Employees send their own token; customers (and old staff accounts) send a fresh Firebase ID token.
const instance = axios.create({ baseURL: import.meta.env.VITE_API_URL });
instance.interceptors.request.use(async (config) => {
  const emp = getEmployeeSession();
  if (emp) { config.headers.Authorization = `Bearer ${emp.token}`; return config; }
  const u = auth.currentUser;
  if (u) config.headers.Authorization = `Bearer ${await u.getIdToken()}`;
  return config;
});
instance.interceptors.response.use((r) => r, (error) => {
  const status = error?.response?.status;
  if (getEmployeeSession()) {
    // the server ended this session (logged out elsewhere, deactivated, password changed, expired): go back to the login page
    if (status === 401) { clearEmployeeSession(); window.dispatchEvent(new Event('ihp:employee-expired')); }
    if (status === 403 && error.response.data?.details?.code === 'PASSWORD_CHANGE_REQUIRED') window.dispatchEvent(new Event('ihp:password-change-required'));
    if (status === 403 && error.response.data?.details?.code === 'DEACTIVATED') { clearEmployeeSession(); window.dispatchEvent(new Event('ihp:employee-expired')); }
  }
  return Promise.reject(error);
});

export const publicApi = axios.create({ baseURL: import.meta.env.VITE_API_URL });

export default function useAxiosSecure() {
  return useMemo(() => instance, []);
}
