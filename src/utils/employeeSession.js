// The employee sign-in token lives in this browser only. It expires on its own, and the server can end it at any time
// (logout, password change, deactivation), after which every request with it is refused.
const KEY = "ihp_emp_session";

export const getEmployeeSession = () => {
    try {
        const s = JSON.parse(localStorage.getItem(KEY));
        if (!s?.token) return null;
        if (s.expiresAt && new Date(s.expiresAt).getTime() <= Date.now()) { localStorage.removeItem(KEY); return null; }
        return s;
    } catch { return null; }
};
export const setEmployeeSession = ({ token, expiresAt }) => localStorage.setItem(KEY, JSON.stringify({ token, expiresAt }));
export const clearEmployeeSession = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
