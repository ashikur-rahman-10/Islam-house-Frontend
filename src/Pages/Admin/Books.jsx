import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import usePermissions from '../../Hooks/usePermissions';
import { fetchCatalog } from '../../api/booksApi';
import { Badge, DataTable, ErrorBox, Field, Page, Pager, Spinner, act, confirm, useDocTitle } from '../../Components/Ui';
import { errMsg, money } from '../../utils/format';
import { fileToUploadBase64 } from '../../utils/image';
import useSite from '../../Hooks/useSite';
import useFeatures from '../../Hooks/useFeatures';
import SearchSelect from '../../Components/SearchSelect';
import ComboEditor from '../../Components/ComboEditor';
import BulkImport from '../../Components/Books/BulkImport';
import BookModal from '../../Components/Books/BookModal';
import BulkDiscount from '../../Components/Books/BulkDiscount';
import { discountedPrice } from '../../utils/price';

const CATALOGS = [['authors', 'Author'], ['translators', 'Translator'], ['editors', 'Editor'], ['publishers', 'Publisher'], ['categories', 'Category']];

function CatalogAdder({ api }) {
  const qc = useQueryClient();
  const { L, catalog } = useSite();
  const [chosen, setChosen] = useState('categories'); const [name, setName] = useState(''); const [nameAlt, setNameAlt] = useState('');
  const opts = [['authors', L.creator, catalog.showCreator], ['translators', L.translator, catalog.showTranslator], ['editors', L.editor, catalog.showEditor], ['publishers', L.publisher, catalog.showPublisher], ['categories', L.category, true]].filter((o) => o[2]);
  const type = opts.some((o) => o[0] === chosen) ? chosen : opts[0][0];
  const setType = setChosen;
  const add = async () => { if (await act(() => api.post(`/catalog/${type}`, { name, ...(nameAlt.trim() && { nameAlt: nameAlt.trim() }) }).then((r) => r.data), 'Added')) { setName(''); setNameAlt(''); qc.invalidateQueries({ queryKey: ['catalog'] }); } };
  return (<div className="flex gap-2 items-end bg-base-100 p-3 rounded-box flex-wrap">
    <select className="select select-bordered select-sm" value={type} onChange={(e) => setType(e.target.value)}>{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    <input className="input input-bordered input-sm" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
    <input className="input input-bordered input-sm" placeholder="Same name in the other language (optional)" value={nameAlt} onChange={(e) => setNameAlt(e.target.value)} />
    <button className="btn btn-sm" disabled={name.trim().length < 1} onClick={add}>Add to catalog</button></div>);
}

function BookForm({ api, book, onDone, dirtyRef }) {
  const features = useFeatures();
  const { can } = usePermissions();
  const { L, catalog } = useSite();
  const attrDefaults = (b) => Object.fromEntries(catalog.customFields.map((f) => [`attr_${f.key}`, b?.attributes?.[f.key] ?? (f.type === 'yesno' ? false : '')]));
  const cats = Object.fromEntries(CATALOGS.map(([k]) => [k, useQuery({ queryKey: ['catalog', k], queryFn: () => fetchCatalog(k) }).data || []])); // eslint-disable-line react-hooks/rules-of-hooks
  const [uploading, setUploading] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({ defaultValues: book ? {
    ...book, authorIds: (book.authorIds || []).map(String), translatorIds: (book.translatorIds || []).map(String), editorIds: (book.editorIds || []).map(String), categoryIds: (book.categoryIds || []).map(String),
    publisherId: book.publisherId ? String(book.publisherId) : '', coverImage: book.coverImages?.[0] || '', salePrice: book.salePrice ?? '', wholesalePrice: book.wholesalePrice ?? '', discountType: book.discountType || 'percent', discountValue: book.discountValue ?? '', ...attrDefaults(book),
  } : { discountType: 'percent', language: 'bn', binding: 'paperback', reorderLevel: 10, isPublished: true, authorIds: [], translatorIds: [], editorIds: [], categoryIds: [] } });
  const coverUrl = watch('coverImage');
  // "unsaved changes" = something the person typed or picked (not what the form fills in by itself)
  const touched = () => { dirtyRef.current = true; };
  useEffect(() => { dirtyRef.current = false; }, [dirtyRef]);
  const choose = (name, v) => { touched(); setValue(name, v); };
  const [mrp, discountType, discountValue] = watch(['sellingPrice', 'discountType', 'discountValue']);
  const discounted = Number(discountValue) > 0;
  const autoPrice = discountedPrice(Number(mrp), discountType, Number(discountValue));
  useEffect(() => { if (discounted) setValue('salePrice', autoPrice ?? ''); }, [discounted, autoPrice, setValue]);
  // picture goes to OUR API, which sends it to ImgBB (the ImgBB key never reaches the browser)
  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const image = await fileToUploadBase64(file);
      const r = await api.post('/uploads/cover', { image, name: file.name.replace(/\.[^.]+$/, '') });
      choose('coverImage', r.data.url);
      toast.success('Cover uploaded');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setUploading(false);
    }
  };
  const submit = async (v) => {
    const body = {
      title: v.title, titleAlt: v.titleAlt || '', keywords: v.keywords || '', sellingPrice: Number(v.sellingPrice), purchaseCost: Number(v.purchaseCost || 0), reorderLevel: Number(v.reorderLevel || 0),
      salePrice: v.salePrice === '' || v.salePrice == null ? null : Number(v.salePrice),
      discountType: Number(v.discountValue) > 0 ? v.discountType : null, discountValue: Number(v.discountValue) > 0 ? Number(v.discountValue) : null,
      ...(features.enabled('wholesale') && { wholesalePrice: v.wholesalePrice === '' || v.wholesalePrice == null ? null : Number(v.wholesalePrice) }), isbn: v.isbn || '', description: v.description || '', language: v.language, edition: v.edition || '',
      binding: v.binding, pages: v.pages ? Number(v.pages) : null, isPublished: !!v.isPublished, isFeatured: !!v.isFeatured, isPackage: !!v.isPackage,
      components: v.isPackage ? (v.components || []).map((c) => ({ bookId: c.bookId, quantity: Number(c.quantity) || 1 })) : [],
      authorIds: v.authorIds || [], translatorIds: v.translatorIds || [], editorIds: v.editorIds || [], categoryIds: v.categoryIds || [], publisherId: v.publisherId || null,
      coverImages: v.coverImage ? [v.coverImage] : [],
      // extra fields chosen in Settings -> Catalog type (generic name, warranty ...)
      attributes: Object.fromEntries(catalog.customFields.flatMap((f) => {
        const val = v[`attr_${f.key}`];
        if (f.type === 'yesno') return [[f.key, !!val]];
        if (val === '' || val == null) return [];
        return [[f.key, f.type === 'number' ? Number(val) : String(val).trim()]];
      })),
    };
    const r = await act(() => (book ? api.patch(`/books/${book._id}`, body) : api.post('/books', body)).then((x) => x.data), 'Saved');
    if (r) onDone();
  };
  const qc = useQueryClient();
  const canCreate = can('books.manage');
  const makeEntry = (type) => async (name) => {
    const r = await act(() => api.post(`/catalog/${type}`, { name }).then((x) => x.data), 'Added');
    if (r) await qc.invalidateQueries({ queryKey: ['catalog', type] });
    return r;
  };
  const multi = (name, label, list, type) => (<SearchSelect multiple label={label} options={list} value={watch(name) || []} onChange={(v) => choose(name, v)} onCreate={canCreate ? makeEntry(type) : undefined} />);
  return (
    <form onSubmit={handleSubmit(submit)} onInput={touched} className="p-4 pb-0 grid md:grid-cols-3 gap-3">
      <div className="md:col-span-3"><Field label={catalog.preset === 'books' ? 'Title' : `${L.item} name`} error={errors.title?.message}><input className="input input-bordered w-full" {...register('title', { required: 'Required' })} /></Field></div>
      <div className="md:col-span-2"><Field label="Name in the other language (optional) — customers can then find it in either language"><input className="input input-bordered w-full" {...register('titleAlt')} /></Field></div>
      <Field label="Extra search spellings (comma separated)"><input className="input input-bordered w-full" {...register('keywords')} /></Field>
      <Field label="MRP (মুদ্রিত মূল্য)" error={errors.sellingPrice?.message}><input type="number" step="0.01" className="input input-bordered w-full" {...register('sellingPrice', { required: 'Required', min: { value: 0.01, message: 'Must be positive' } })} /></Field>
      <Field label="Discount">
        <div className="join w-full">
          <select aria-label="Discount type" className="select select-bordered join-item w-24 shrink-0" {...register('discountType')}><option value="percent">%</option><option value="amount">৳</option></select>
          <input type="number" step="0.01" min="0" aria-label="Discount" className="input input-bordered join-item w-full min-w-0" {...register('discountValue')} />
        </div>
      </Field>
      {features.enabled('wholesale') && <Field label="Wholesale price (optional)"><input type="number" step="0.01" className="input input-bordered w-full" {...register('wholesalePrice')} /></Field>}
      <Field label="Sale price (optional, lower)"><input type="number" step="0.01" className={`input input-bordered w-full ${discounted ? 'bg-base-200' : ''}`} readOnly={discounted} {...register('salePrice')} /></Field>
      <Field label="Purchase cost (private)"><input type="number" step="0.01" className="input input-bordered w-full" {...register('purchaseCost')} /></Field>
      {catalog.showCode && <Field label={L.code}><input className="input input-bordered w-full" {...register('isbn')} /></Field>}
      {catalog.showLanguage && <Field label="Language"><input className="input input-bordered w-full" {...register('language')} /></Field>}
      {catalog.showEdition && <Field label="Edition"><input className="input input-bordered w-full" {...register('edition')} /></Field>}
      {catalog.showPages && <Field label="Pages"><input type="number" className="input input-bordered w-full" {...register('pages')} /></Field>}
      {catalog.showBinding && <Field label="Binding"><select className="select select-bordered w-full" {...register('binding')}><option>paperback</option><option>hardcover</option><option>other</option></select></Field>}
      <Field label="Reorder level"><input type="number" className="input input-bordered w-full" {...register('reorderLevel')} /></Field>
      {catalog.showCreator && multi('authorIds', L.creators, cats.authors, 'authors')}{catalog.showTranslator && multi('translatorIds', L.translators, cats.translators, 'translators')}{catalog.showEditor && multi('editorIds', L.editors, cats.editors, 'editors')}{multi('categoryIds', L.categories, cats.categories, 'categories')}
      {catalog.showPublisher && <SearchSelect label={L.publisher} options={cats.publishers} value={watch('publisherId') || ''} onChange={(v) => choose('publisherId', v)} onCreate={canCreate ? makeEntry('publishers') : undefined} />}
      <div className="md:col-span-2 space-y-2">
        <Field label="Cover image (uploaded to ImgBB)">
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="file-input file-input-bordered w-full" onChange={upload} disabled={uploading || isSubmitting} />
        </Field>
        {uploading && <div className="flex items-center gap-2 text-sm" role="status"><span className="loading loading-spinner loading-sm" />Uploading cover…</div>}
        {coverUrl && !uploading && (
          <div className="flex items-center gap-3">
            <img src={coverUrl} alt="Cover preview" className="h-28 w-auto rounded border" />
            <button type="button" className="btn btn-sm" onClick={() => choose('coverImage', '')}>Remove</button>
          </div>
        )}
        <Field label="…or paste an image link (https)" error={errors.coverImage?.message}>
          <input className="input input-bordered w-full" {...register('coverImage', { pattern: { value: /^(https:\/\/.+)?$/, message: 'Must be an https URL' } })} />
        </Field>
      </div>
      {catalog.customFields.map((f) => {
        const name = `attr_${f.key}`;
        const rules = { required: f.required ? 'Required' : false };
        return (
          <Field key={f.key} label={f.label} error={errors[name]?.message}>
            {f.type === 'select' ? <select className="select select-bordered w-full" {...register(name, rules)}><option value="">—</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
              : f.type === 'yesno' ? <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox" {...register(name)} />Yes</label>
              : <input type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} step={f.type === 'number' ? 'any' : undefined} className="input input-bordered w-full" {...register(name, rules)} />}
          </Field>
        );
      })}
      <div className="md:col-span-3"><Field label="Description"><textarea className="textarea textarea-bordered w-full" rows="3" {...register('description')} /></Field></div>
      <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox" {...register('isPublished')} />Published on website</label>
      <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox" {...register('isFeatured')} />Featured</label>
      <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox" {...register('isPackage')} />Package / combo</label>
      {watch('isPackage') && <ComboEditor api={api} selfId={book?._id} value={watch('components') || []} onChange={(v) => choose('components', v)} />}
      <div className="md:col-span-3 flex gap-2 sticky bottom-0 z-10 -mx-4 px-4 py-3 bg-base-100 border-t border-base-300"><button className="btn btn-primary allow-while-saving" disabled={isSubmitting || uploading} aria-busy={isSubmitting}>{isSubmitting && <span className="loading loading-spinner loading-sm" />}{isSubmitting ? 'Saving…' : 'Save book'}</button><button type="button" className="btn" onClick={onDone}>Cancel</button></div>
    </form>
  );
}

export default function AdminBooks() {
  const { L, loaded } = useSite();
  useDocTitle(L.items);
  const api = useAxiosSecure(); const qc = useQueryClient(); const { can, isSuperAdmin } = usePermissions();
  const [bulk, setBulk] = useState(false);
  const [offer, setOffer] = useState(false);
  const dirtyRef = useRef(false);
  const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [editing, setEditing] = useState(null); const [status, setStatus] = useState('');
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['admin-books', q, page, status], queryFn: () => api.get('/books/manage', { params: { q, page, ...(status && { status }) } }).then((r) => r.data) });
  const manage = can('books.manage');
  const archiver = can('books.archive');
  const changeLife = async (b, action, text) => {
    if (!(await confirm(`${text} "${b.title}"?`, action === 'archive' ? 'It disappears from the website, POS and normal lists. Old invoices and reports keep it. You can restore it later.' : ''))) return;
    if (await act(() => api.post(`/books/${b._id}/${action}`).then((r) => r.data), 'Updated')) qc.invalidateQueries({ queryKey: ['admin-books'] });
  };
  return (
    <Page title={`${L.items} & catalog`} actions={<>{archiver && <select className="select select-bordered select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter"><option value="">Active & inactive</option><option value="archived">Archived</option><option value="all">Everything</option></select>}{<input className="input input-bordered input-sm" placeholder={`Search name / SKU / ${L.code}`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}{manage && <button className="btn btn-primary btn-sm" onClick={() => setEditing({})}>+ New {L.itemLower}</button>}{manage && <button className="btn btn-outline btn-sm" onClick={() => setOffer(true)}>Discount on many</button>}{isSuperAdmin && <button className="btn btn-outline btn-sm" onClick={() => setBulk(true)}>Excel bulk entry</button>}</>}>
      {isSuperAdmin && bulk && <BulkImport onClose={() => setBulk(false)} onImported={() => { qc.invalidateQueries({ queryKey: ['admin-books'] }); qc.invalidateQueries({ queryKey: ['catalog'] }); }} />}
      {manage && offer && <BulkDiscount onClose={() => setOffer(false)} onChanged={() => qc.invalidateQueries({ queryKey: ['admin-books'] })} />}
      {manage && <CatalogAdder api={api} />}
      {editing && loaded && (
        <BookModal key={editing._id || 'new'} title={editing._id ? `Edit: ${editing.title}` : `New ${L.itemLower}`} dirtyRef={dirtyRef} onClose={() => setEditing(null)}>
          <BookForm api={api} dirtyRef={dirtyRef} book={editing._id ? editing : null} onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ['admin-books'] }); }} />
        </BookModal>
      )}
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (<>
        <DataTable rows={data.items} columns={[
          { key: 'sku', label: 'SKU' }, { key: 'title', label: 'Title' }, { key: 'sellingPrice', label: 'MRP', render: (b) => money(b.sellingPrice) }, { key: 'price', label: 'Sale price', render: (b) => money(b.price) },
          ...(can('purchases.manage', 'stock.view', 'profit.view') ? [{ key: 'purchaseCost', label: 'Cost', render: (b) => money(b.purchaseCost) }] : []),
          { key: 'available', label: 'Available' }, { key: 'isPublished', label: 'Web', render: (b) => <Badge status={b.status === 'archived' ? 'archived' : b.status === 'inactive' ? 'inactive' : b.isPublished ? 'active' : 'disabled'} /> },
          ...(manage || archiver ? [{ key: 'edit', label: '', render: (b) => (<div className="flex gap-1 flex-wrap">
            {manage && b.status !== 'archived' && <button className="btn btn-xs min-h-8" onClick={() => setEditing(b)}>Edit</button>}
            {archiver && b.status === 'archived' && <button className="btn btn-xs btn-success min-h-8" onClick={() => changeLife(b, 'restore', 'Restore')}>Restore</button>}
            {archiver && b.status === 'inactive' && <button className="btn btn-xs btn-success min-h-8" onClick={() => changeLife(b, 'restore', 'Make active')}>Activate</button>}
            {archiver && (b.status || 'active') === 'active' && <button className="btn btn-xs min-h-8" onClick={() => changeLife(b, 'deactivate', 'Deactivate')}>Deactivate</button>}
            {archiver && b.status !== 'archived' && <button className="btn btn-xs btn-outline btn-error min-h-8" onClick={() => changeLife(b, 'archive', 'Archive')}>Archive</button>}
          </div>) }] : []),
        ]} /><Pager data={data} page={page} setPage={setPage} /></>)}
    </Page>
  );
}
