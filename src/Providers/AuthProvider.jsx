import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
} from 'firebase/auth';
import axios from 'axios';
import { auth, googleProvider } from '../firebase/firebase.config';
import { clearEmployeeSession, getEmployeeSession, setEmployeeSession } from '../utils/employeeSession';

export const AuthContext = createContext(null);
const API = import.meta.env.VITE_API_URL;

// Two separate ways to be signed in:
//   customers      -> Firebase (Google / email), as before
//   employees      -> username + password, our own token (no Firebase involved)
// Only one can be active in a browser at a time, so a customer session can never be mistaken for an employee one.
export default function AuthProvider({ children }) {
  const [fbUser, setFbUser] = useState(null);
  const [empSession, setEmpSession] = useState(() => getEmployeeSession());
  const [profile, setProfile] = useState(null); // { user, permissions } from OUR database
  const [mustChangePassword, setMustChange] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const registering = useRef(false); // while a new account is being set up, wait for its name before syncing with our database

  // never stay on the loading screen forever if Firebase or the API is unreachable
  useEffect(() => {
    const t = setTimeout(() => { setLoading(false); }, 8000);
    return () => clearTimeout(t);
  }, []);

  // ---- employee session: restore it when the page opens
  useEffect(() => {
    if (!empSession) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await axios.get(`${API}/employee-auth/me`, { headers: { Authorization: `Bearer ${empSession.token}` } });
        if (cancelled) return;
        setProfile({ user: data.user, permissions: data.permissions });
        setMustChange(!!data.user.mustChangePassword);
      } catch (e) {
        if (cancelled) return;
        if (e?.response?.status === 401 || e?.response?.status === 403) { clearEmployeeSession(); setEmpSession(null); setProfile(null); }
        else setAuthError('Could not reach the server. Check your connection and try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [empSession]);

  // the API told us the session is over (expired, deactivated, logged out elsewhere)
  useEffect(() => {
    const ended = () => { clearEmployeeSession(); setEmpSession(null); setProfile(null); setMustChange(false); };
    const mustChange = () => setMustChange(true);
    window.addEventListener('ihp:employee-expired', ended);
    window.addEventListener('ihp:password-change-required', mustChange);
    return () => { window.removeEventListener('ihp:employee-expired', ended); window.removeEventListener('ihp:password-change-required', mustChange); };
  }, []);

  // ---- customer session (Firebase)
  const syncCustomer = useCallback(async (u) => {
    setAuthError('');
    try {
      const token = await u.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };
      // creates a customer account on first login, or links a pre-created staff account
      await axios.post(`${API}/auth/register`, {}, { headers });
      const { data } = await axios.get(`${API}/auth/me`, { headers });
      setProfile(data);
    } catch (e) {
      setProfile(null);
      setAuthError(e?.response?.status === 403 ? (e.response.data?.message || 'This account is not allowed to sign in.') : 'Could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    if (getEmployeeSession()) { setFbUser(null); return; } // an employee session wins; the effect above handles it
    setFbUser(u);
    if (!u) { setProfile(null); setLoading(false); setAuthError(''); return; }
    if (registering.current) return; // registerWithEmail finishes the job itself, once the name is saved
    await syncCustomer(u);
  }), [syncCustomer]);

  const login = useCallback(async () => {
    clearEmployeeSession(); setEmpSession(null); setMustChange(false);
    return signInWithPopup(auth, googleProvider);
  }, []);

  // ---- customers with an email address (Firebase does the password handling; we never see the password)
  const loginWithEmail = useCallback(async (email, password) => {
    clearEmployeeSession(); setEmpSession(null); setMustChange(false);
    return signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(async ({ name, email, password }) => {
    clearEmployeeSession(); setEmpSession(null); setMustChange(false);
    registering.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user).catch(() => {}); // the account is fine even if this mail fails: they can resend it
      await cred.user.getIdToken(true); // refresh so the token carries the name
      registering.current = false;
      await syncCustomer(cred.user);
      return cred.user;
    } finally {
      registering.current = false;
    }
  }, [syncCustomer]);

  const resetPassword = useCallback((email) => sendPasswordResetEmail(auth, email.trim()), []);
  const resendVerification = useCallback(async () => { if (auth.currentUser) await sendEmailVerification(auth.currentUser); }, []);
  const refreshVerification = useCallback(async () => { if (auth.currentUser) { await auth.currentUser.reload(); setFbUser({ ...auth.currentUser }); } }, []);

  // throws the server's message on failure (wrong details, locked, deactivated) so the form can show it
  const employeeLogin = useCallback(async (username, password) => {
    const { data } = await axios.post(`${API}/employee-auth/login`, { username, password });
    await signOut(auth).catch(() => {});
    setEmployeeSession({ token: data.token, expiresAt: data.expiresAt });
    setFbUser(null);
    setAuthError('');
    setProfile({ user: data.user, permissions: data.permissions });
    setMustChange(!!data.mustChangePassword);
    setEmpSession({ token: data.token, expiresAt: data.expiresAt });
    return data;
  }, []);

  const logout = useCallback(async () => {
    const emp = getEmployeeSession();
    if (emp) {
      try { await axios.post(`${API}/employee-auth/logout`, {}, { headers: { Authorization: `Bearer ${emp.token}` } }); } catch { /* the token is dropped here either way */ }
      clearEmployeeSession(); setEmpSession(null); setProfile(null); setMustChange(false);
      return undefined;
    }
    return signOut(auth);
  }, []);

  const value = useMemo(() => ({
    fbUser, user: profile?.user || null, permissions: profile?.permissions || [], loading, authError, login, logout,
    authType: empSession ? 'employee' : fbUser ? 'firebase' : null, employeeLogin, mustChangePassword, setMustChange,
    loginWithEmail, registerWithEmail, resetPassword, resendVerification, refreshVerification,
    needsEmailVerification: !!fbUser && !empSession && !fbUser.emailVerified && fbUser.providerData?.some((p) => p.providerId === 'password'),
  }), [fbUser, profile, loading, authError, login, logout, empSession, employeeLogin, mustChangePassword, loginWithEmail, registerWithEmail, resetPassword, resendVerification, refreshVerification]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
