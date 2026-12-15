import React, { useState } from "react";
import toast from "react-hot-toast";
import { act } from "../Ui";

// An administrator gives the employee a temporary password. The employee must change it at the next sign-in,
// and every session they had is ended. A generated password is shown ONCE here and never again.
const ResetPasswordModal = ({ api, employee, onClose }) => {
    const [mode, setMode] = useState("generate");
    const [typed, setTyped] = useState("");
    const [force, setForce] = useState(true);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState(null);

    const submit = async () => {
        setBusy(true);
        const body = { forcePasswordChange: force, ...(mode === "generate" ? { generate: true } : { password: typed }) };
        const r = await act(() => api.post(`/employees/${employee._id}/reset-password`, body).then((x) => x.data), "Password reset");
        setBusy(false);
        if (r) setResult(r);
    };
    const copy = async () => { try { await navigator.clipboard.writeText(result.temporaryPassword); toast.success("Copied"); } catch { toast.error("Select the password and copy it by hand"); } };

    return (
        <dialog open className="modal modal-open">
            <div className="modal-box w-full max-w-md grid gap-3">
                <h3 className="font-bold text-lg">Reset password for {employee.name}</h3>
                {result ? (
                    <>
                        {result.temporaryPassword ? (
                            <>
                                <p className="text-sm">Give this temporary password to {employee.name}. It is shown only now.</p>
                                <div className="flex items-center gap-2"><code className="text-xl font-mono bg-base-200 rounded px-3 py-2 break-all select-all">{result.temporaryPassword}</code><button type="button" className="btn btn-sm" onClick={copy}>Copy</button></div>
                            </>
                        ) : <p className="text-sm">The new password is set.</p>}
                        <p className="text-xs opacity-70">All their sessions were ended. They sign in with the new password{force ? " and must choose their own" : ""}.</p>
                        <div className="modal-action"><button type="button" className="btn btn-primary" onClick={onClose}>Done</button></div>
                    </>
                ) : (
                    <>
                        <label className="label cursor-pointer justify-start gap-2"><input type="radio" className="radio radio-sm" checked={mode === "generate"} onChange={() => setMode("generate")} />Generate a temporary password for me</label>
                        <label className="label cursor-pointer justify-start gap-2"><input type="radio" className="radio radio-sm" checked={mode === "type"} onChange={() => setMode("type")} />I will type one</label>
                        {mode === "type" && <input className="input input-bordered w-full" autoComplete="off" placeholder="At least 8 characters" value={typed} onChange={(e) => setTyped(e.target.value)} />}
                        <label className="label cursor-pointer justify-start gap-2"><input type="checkbox" className="checkbox checkbox-sm" checked={force} onChange={(e) => setForce(e.target.checked)} />They must choose a new password at the next sign-in</label>
                        <div className="modal-action">
                            <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
                            <button type="button" className="btn btn-primary" onClick={submit} disabled={busy || (mode === "type" && typed.length < 8)}>{busy ? "Saving…" : "Reset password"}</button>
                        </div>
                    </>
                )}
            </div>
        </dialog>
    );
};

export default ResetPasswordModal;
