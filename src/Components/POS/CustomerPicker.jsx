import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { FaPhoneAlt, FaUserPlus, FaUserSlash, FaSearch } from "react-icons/fa";
import toast from "react-hot-toast";
import { tr } from "../../Providers/LangProvider";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import LoadingButton from "../LoadingButton";
import { errMsg } from "../../utils/format";

const MOBILE = /^(\+?88)?0?1\d{9}$/;

// value = { customer: null | {...}, addressIndex?: number }  -> null customer means Walk-in
const CustomerPicker = ({ value, onChange, allowWalkIn = true, onPicked }) => {
    const api = useAxiosSecure();
    const [mode, setMode] = useState(value.customer ? "registered" : allowWalkIn ? "walkin" : "registered");
    const [term, setTerm] = useState("");
    const [debounced, setDebounced] = useState("");
    const [page, setPage] = useState(1);
    const [adding, setAdding] = useState(false);
    const [hi, setHi] = useState(0); // highlighted result (arrow keys); the last row is "add new customer"
    const inputRef = useRef(null);
    const wantFocus = useRef(false);

    // F3 in the POS: jump here, ready to type a mobile number
    useEffect(() => {
        const go = () => {
            wantFocus.current = true;
            setMode("registered");
            if (value.customer) onChange({ customer: null });
            setTimeout(() => {
                if (inputRef.current) {
                    inputRef.current.focus();
                    inputRef.current.select();
                    wantFocus.current = false;
                }
            }, 30);
        };
        window.addEventListener("pos:focus-customer", go);
        return () => window.removeEventListener("pos:focus-customer", go);
    });

    useEffect(() => {
        const t = setTimeout(() => {
            setDebounced(term.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [term]);

    const { data, isFetching, error } = useQuery({
        queryKey: ["pos-customers", debounced, page],
        queryFn: () => api.get("/customers", { params: { q: debounced, page, limit: 5 } }).then((r) => r.data),
        enabled: mode === "registered" && !value.customer && debounced.length >= 3,
        placeholderData: (previous) => previous,
    });

    useEffect(() => {
        setHi(0);
    }, [data]);

    const onTermKey = (e) => {
        const n = (data?.items?.length || 0) + 1; // results + "add new customer"
        if (debounced.length < 3 || !data) {
            if (e.key === "Escape") {
                toWalkIn();
                onPicked?.();
            }
            return;
        }
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setHi((h) => (h + 1) % n);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHi((h) => (h - 1 + n) % n);
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (hi < data.items.length) select(data.items[hi]);
            else setAdding(true);
        } else if (e.key === "Escape") {
            toWalkIn();
            onPicked?.();
        }
    };

    const select = (customer) => {
        const def = customer.addresses?.findIndex((a) => a.isDefault);
        onChange({ customer, addressIndex: customer.addresses?.length ? (def >= 0 ? def : 0) : undefined });
        setAdding(false);
        onPicked?.();
    };
    const toWalkIn = () => {
        setMode("walkin");
        onChange({ customer: null });
        setAdding(false);
    };

    if (value.customer) {
        const c = value.customer;
        return (
            <div className="space-y-2">
                <div className="p-3 rounded-box bg-success/10 border border-success/30">
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-sm flex items-center gap-1">
                        <FaPhoneAlt className="text-xs" /> {c.phone}
                    </div>
                    {c.addresses?.length > 1 ? (
                        <>
                        <span className="pos-label block mt-2">Billing address</span>
                        <select
                            className="select select-bordered select-sm w-full"
                            aria-label="Billing address"
                            value={value.addressIndex ?? 0}
                            onChange={(e) => onChange({ ...value, addressIndex: Number(e.target.value) })}
                        >
                            {c.addresses.map((a, i) => (
                                <option key={i} value={i}>
                                    {a.label ? `${a.label}: ` : ""}
                                    {[a.address, a.area].filter(Boolean).join(", ")}
                                </option>
                            ))}
                        </select>
                        </>
                    ) : (
                        <div className="text-sm opacity-70">{c.primaryAddress || "No address on file"}</div>
                    )}
                </div>
                <div className="flex gap-2 flex-wrap">
                    <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                            onChange({ customer: null });
                            setTimeout(() => inputRef.current?.focus(), 30);
                        }}
                    >
                        Change customer
                    </button>
                    {allowWalkIn && (
                        <button type="button" className="btn btn-sm btn-ghost" onClick={toWalkIn}>
                            Use walk-in
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {allowWalkIn && (
                <div role="tablist" className="tabs tabs-box w-full">
                    <button type="button" role="tab" className={`tab flex-1 ${mode === "walkin" ? "tab-active" : ""}`} onClick={toWalkIn}>
                        <FaUserSlash className="mr-1" /> Walk-in
                    </button>
                    <button type="button" role="tab" className={`tab flex-1 ${mode === "registered" ? "tab-active" : ""}`} onClick={() => {
                            setMode("registered");
                            setTimeout(() => inputRef.current?.focus(), 30);
                        }}>
                        <FaSearch className="mr-1" /> Registered
                    </button>
                </div>
            )}

            {mode === "walkin" ? (
                <p className="text-sm opacity-70">
                    Walk-in customer: no name, phone or address needed and no customer record is created. Walk-in sales must be paid in full.
                </p>
            ) : (
                <>
                    <label className="flex flex-col gap-1">
                        <span className="pos-label">Search customer by mobile number (or name)</span>
                        <input id="pos-customer-search" ref={inputRef} className="input input-bordered w-full" inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="off" value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={onTermKey} />
                    </label>
                    {debounced.length > 0 && debounced.length < 3 && <p className="text-xs opacity-60">Type at least 3 digits.</p>}
                    <p className="text-xs text-black/70">↑ ↓ choose · Enter select · Esc = walk-in customer</p>
                    {isFetching && <div className="skeleton h-12 w-full" aria-busy="true" />}
                    {error && <p className="text-error text-sm">{errMsg(error)}</p>}

                    {data && debounced.length >= 3 && (
                        <div className="space-y-2">
                            {data.total > 1 && (
                                <div className="text-xs text-warning">
                                    {data.total} customers match. Pick the right one — nothing is selected automatically.
                                </div>
                            )}
                            {data.items.map((c, n) => (
                                <div key={c._id} className={`flex items-center gap-2 p-2 rounded-box ${n === hi ? "bg-primary/15 ring-2 ring-primary" : "bg-base-200"}`} aria-selected={n === hi} onMouseEnter={() => setHi(n)}>
                                    <div className="min-w-0 flex-1 text-sm">
                                        <div className="font-medium truncate">{c.name}</div>
                                        <div className="opacity-70">{c.phone}</div>
                                        <div className="opacity-60 truncate">{c.primaryAddress || "No address"}</div>
                                    </div>
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => select(c)}>
                                        Select
                                    </button>
                                </div>
                            ))}
                            {!data.items.length && <p className="text-sm opacity-70">No customer found for “{debounced}”.</p>}
                            {data.pages > 1 && (
                                <div className="join">
                                    <button type="button" className="join-item btn btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                                        «
                                    </button>
                                    <span className="join-item btn btn-sm no-animation">
                                        {page} / {data.pages}
                                    </span>
                                    <button type="button" className="join-item btn btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                                        »
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {!adding && (
                        <button type="button" className={`btn btn-outline btn-sm w-full ${data && hi === data.items.length ? "ring-2 ring-primary" : ""}`} onClick={() => setAdding(true)}>
                            <FaUserPlus />
                            {data?.total > 0 ? "Different person — add another customer" : "Add new customer"}
                        </button>
                    )}
                    {adding && <NewCustomerForm api={api} initialPhone={/\d{3}/.test(term) ? term : ""} existing={data?.total || 0} onCreated={select} onCancel={() => setAdding(false)} />}
                </>
            )}
        </div>
    );
};

const NewCustomerForm = ({ api, initialPhone, existing, onCreated, onCancel }) => {
    const {
        register,
        handleSubmit,
        setFocus,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: { name: "", phone: initialPhone, address: "" } });
    useEffect(() => {
        setFocus("name");
    }, [setFocus]);

    // the form keeps its values when the server rejects the request, so nothing has to be retyped
    const onSubmit = async (v) => {
        try {
            const body = { name: v.name.trim(), phone: v.phone.trim(), address: v.address.trim() };
            const { data } = await api.post("/customers", body);
            toast.success(tr("Customer added"));
            onCreated(data);
        } catch (e) {
            toast.error(tr(errMsg(e)));
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2 p-3 rounded-box border border-base-300">
            <div className="pos-title">New customer</div>
            {existing > 0 && <p className="text-xs opacity-70">This creates a separate record, even if the mobile number is already used.</p>}
            <div>
                <span className="pos-label">Full name *</span>
                <input
                    className="input input-bordered w-full"
                    placeholder="Full name"
                    aria-label="Full name"
                    onKeyDown={(e) => {
                        if (e.key !== "Enter") return;
                        e.preventDefault(); // Enter on the name only moves to the mobile number
                        setFocus("phone", { shouldSelect: true });
                    }}
                    {...register("name", { required: "Name is required", minLength: { value: 2, message: "Too short" } })} />
                {errors.name && <span className="text-error text-xs">{errors.name.message}</span>}
            </div>
            <div>
                <span className="pos-label">Mobile number *</span>
                <input className="input input-bordered w-full" inputMode="tel" placeholder="01XXXXXXXXX" aria-label="Mobile number" onKeyDown={(e) => {
                        if (e.key === "Escape") onCancel();
                        else if (e.key === "Enter") {
                            e.preventDefault(); // Enter on the mobile number moves to the address
                            setFocus("address");
                        }
                    }}
                    {...register("phone", { required: "Mobile number is required", validate: (v) => MOBILE.test(v.replace(/[\s-]/g, "")) || "Enter a valid mobile number (01XXXXXXXXX)" })} />
                {errors.phone && <span className="text-error text-xs">{errors.phone.message}</span>}
            </div>
            <div>
                <span className="pos-label">Address * (Enter saves)</span>
                <input
                    className="input input-bordered w-full"
                    placeholder="Address"
                    aria-label="Address"
                    onKeyDown={(e) => e.key === "Escape" && onCancel()}
                    {...register("address", { required: "Address is required", validate: (v) => v.trim().length >= 3 || "Enter the address" })}
                />
                {errors.address && <span className="text-error text-xs">{errors.address.message}</span>}
            </div>
            <div className="flex gap-2">
                <LoadingButton type="submit" loading={isSubmitting} loadingText="Saving…">
                    Save & select
                </LoadingButton>
                <button type="button" className="btn" disabled={isSubmitting} onClick={onCancel}>
                    Cancel
                </button>
            </div>
        </form>
    );
};

export default CustomerPicker;
