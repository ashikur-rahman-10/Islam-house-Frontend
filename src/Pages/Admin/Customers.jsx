import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { DataTable, ErrorBox, Field, Page, Pager, Spinner, act, useDocTitle } from "../../Components/Ui";
import { money } from "../../utils/format";

const addressOf = (c) => c.addresses?.find((a) => a.isDefault)?.address || c.addresses?.[0]?.address || c.addressText || "";

const CustomerForm = ({ api, customer, onDone }) => {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { name: customer.name, phone: customer.phone, email: customer.email || "", address: addressOf(customer), notes: customer.notes || "" },
    });
    const save = async (form) => {
        const ok = await act(() => api.patch(`/customers/${customer._id}`, form).then((r) => r.data), "Customer updated");
        if (ok) onDone();
    };
    return (
        <dialog open className="modal modal-open">
            <form onSubmit={handleSubmit(save)} className="modal-box w-full max-w-lg grid gap-2">
                <h3 className="font-bold text-lg">Edit customer</h3>
                <p className="text-xs opacity-70">Old invoices and orders keep the name, phone and address they were issued with. Other customers may share this mobile number.</p>
                <Field label="Name" error={errors.name?.message}><input className="input input-bordered w-full" {...register("name", { required: "Required", minLength: { value: 2, message: "At least 2 characters" } })} /></Field>
                <Field label="Mobile" error={errors.phone?.message}><input className="input input-bordered w-full" inputMode="tel" {...register("phone", { required: "Required" })} /></Field>
                <Field label="Email"><input type="email" className="input input-bordered w-full" {...register("email")} /></Field>
                <Field label="Address"><input className="input input-bordered w-full" {...register("address")} /></Field>
                <Field label="Notes"><textarea className="textarea textarea-bordered w-full" rows={2} {...register("notes")} /></Field>
                <div className="modal-action">
                    <button type="button" className="btn" onClick={onDone} disabled={isSubmitting}>Cancel</button>
                    <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</button>
                </div>
            </form>
        </dialog>
    );
};

const Customers = () => {
    useDocTitle("Customers");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState(null);
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-customers", q, page], queryFn: () => api.get("/customers", { params: { q, page, limit: 20 } }).then((r) => r.data) });
    const phoneCount = (phone) => (data?.items || []).filter((c) => c.phone === phone).length;

    return (
        <Page title="Customers" actions={<input className="input input-bordered input-sm" placeholder="Search name or mobile" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}>
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <>
                    <DataTable
                        rows={data.items}
                        empty="No customers found"
                        columns={[
                            { key: "name", label: "Name" },
                            { key: "phone", label: "Mobile", render: (c) => <span>{c.phone}{phoneCount(c.phone) > 1 && <span className="badge badge-ghost badge-sm ml-1">shared</span>}</span> },
                            { key: "address", label: "Address", render: (c) => addressOf(c) },
                            { key: "due", label: "Due", render: (c) => (c.dueAmount ? money(c.dueAmount) : "") },
                            ...(can("customers.edit") ? [{ key: "act", label: "", render: (c) => <button className="btn btn-xs min-h-8" onClick={() => setEditing(c)}>Edit</button> }] : []),
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
            {editing && <CustomerForm api={api} customer={editing} onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ["admin-customers"] }); }} />}
        </Page>
    );
};

export default Customers;
