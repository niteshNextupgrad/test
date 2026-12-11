'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw, Trash2, UploadCloud, X, Package, Pencil, ImagePlus } from 'lucide-react';
import ProductVariantManager from '@/components/admin/ProductVariantManager';
import { toast } from 'sonner';
import {
  getSellerProducts, createSellerProduct, updateSellerProduct,
  deleteSellerProduct, restoreSellerProduct, uploadSellerImages, getCategories, importSellerProductsCsv,
} from '@/services/api';

const emptyForm = () => ({ name: '', description: '', brand: '', category: '', price: '', discountedPrice: '', stock: 0, isActive: true });
const emptyVariant = () => ({ label: '', color: '', colorCode: '#777777', size: '', material: '', unit: '', value: '', sku: '', price: '', discountedPrice: '', stock: 0, images: [] });
const field = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const suggestedFields = (name = '') => {
  const category = name.toLowerCase();
  if (/cloth|fashion|apparel|garment|t-?shirt|shirt|jeans|trouser|pants|dress|kurta|ethnic|footwear|shoe|sneaker|sandal|boot/.test(category)) return ['Fabric', 'Fit', 'Pattern', 'Gender', 'Care instructions'];
  if (/electronic|mobile|computer|laptop|audio|camera/.test(category)) return ['Model', 'RAM', 'Storage', 'Warranty', 'Connectivity', 'Screen size'];
  if (/furniture|home|decor|kitchen/.test(category)) return ['Material', 'Dimensions', 'Weight capacity', 'Finish', 'Care instructions'];
  if (/grocery|food|beauty|personal|health/.test(category)) return ['Net quantity', 'Unit', 'Ingredients', 'Shelf life', 'Usage instructions'];
  return ['Material', 'Dimensions', 'Unit', 'Care instructions'];
};

export default function SellerProducts() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const visibleItems = items;
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [variantGroups, setVariantGroups] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);
  const csvInput = useRef(null);

  const categoryName = categories.find((category) => String(category._id) === String(form.category))?.name || '';
  const suggestions = suggestedFields(categoryName);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productResponse, categoryResponse] = await Promise.all([getSellerProducts({page,limit:pageSize,q:search,status:statusFilter,stock:stockFilter,category:categoryFilter}), getCategories()]);
      if (!productResponse?.success) throw new Error(productResponse?.message || 'Could not load seller products');
      setItems(Array.isArray(productResponse.data) ? productResponse.data : []);
      setPagination(productResponse.pagination || { total: (productResponse.data || []).length, pages: 1 });
      setCategories(Array.isArray(categoryResponse?.data) ? categoryResponse.data : []);
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to load products');
    } finally { setLoading(false); }
  }, [page, search, statusFilter, stockFilter, categoryFilter]);

  useEffect(() => { setPage(1); }, [search, statusFilter, stockFilter, categoryFilter]);
  useEffect(() => { const timer = setTimeout(() => { load(); }, 250); return () => clearTimeout(timer); }, [load]);

  const importCsv = async (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; if (!file.name.toLowerCase().endsWith('.csv')) return toast.error('Please choose a CSV file'); setImportingCsv(true); try { const result = await importSellerProductsCsv(await file.text()); const count = result.data?.created?.length || 0; toast.success(`Imported ${count} product(s)`); if (result.data?.errors?.length) toast.warning(`${result.data.errors.length} row(s) could not be imported; review the row errors returned by the API.`); await load(); } catch (error) { toast.error(error?.response?.data?.message || error.message || 'CSV import failed'); } finally { setImportingCsv(false); } };

  const start = (product = null) => {
    setEditing(product);
    setForm(product ? {
      ...emptyForm(), name: product.name || '', description: product.description || '', brand: product.brand || '',
      category: product.category?._id || product.category || '', price: product.price ?? '',
      discountedPrice: product.discountedPrice ?? '', stock: product.stock ?? 0, isActive: product.isActive !== false,
    } : emptyForm());
    setImages(Array.isArray(product?.images) ? [...product.images] : []);
    setVariants(Array.isArray(product?.variants) ? product.variants.map((variant) => ({ ...emptyVariant(), ...variant, price: variant.price ?? '', discountedPrice: variant.discountedPrice ?? '', stock: variant.stock ?? 0, images: variant.images || [] })) : []);
    setVariantGroups(Array.isArray(product?.variantGroups) ? product.variantGroups.map((group) => ({ ...group, images: group.images || [] })) : []);
    setAttributes(Object.entries(product?.attributes || {}).map(([key, value]) => ({ key, value: String(value ?? '') })));
    setOpen(true);
  };

  const upload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    if (images.length + files.length > 10) { toast.error('A product can have up to 10 images.'); event.target.value = ''; return; }
    const invalid = files.find((file) => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024);
    if (invalid) { toast.error('Choose image files smaller than 5 MB each.'); event.target.value = ''; return; }
    setUploading(true);
    try {
      const response = await uploadSellerImages(files);
      if (!response?.success || !Array.isArray(response.data)) throw new Error(response?.message || 'Image upload failed');
      setImages((current) => [...current, ...response.data.map((file) => file.url).filter(Boolean)].slice(0, 10));
      toast.success('Product images uploaded');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to upload images'); }
    finally { setUploading(false); event.target.value = ''; }
  };

  const uploadVariantImages = async (files) => {
    if (!files?.length) return [];
    const invalid = files.find((file) => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024);
    if (invalid) throw new Error('Choose image files smaller than 5 MB each.');
    setUploading(true);
    try {
      const response = await uploadSellerImages(files);
      if (!response?.success || !Array.isArray(response.data)) throw new Error(response?.message || 'Image upload failed');
      return response.data.map((file) => file.url).filter(Boolean);
    } finally { setUploading(false); }
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving || uploading) return;
    if (!form.category) return toast.error('Select a category.');
    if (images.length < 1) return toast.error('Upload at least one product image.');
    if (images.length > 10) return toast.error('A product can have up to 10 images.');
    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) return toast.error('Enter a valid product price.');
    if (form.discountedPrice !== '' && Number(form.discountedPrice) >= Number(form.price)) return toast.error('Discounted price must be lower than regular price.');
    const activeVariants = variants.filter((variant) => [variant.label, variant.color, variant.size, variant.material, variant.unit, variant.value, variant.sku, variant.price].some((value) => String(value ?? '').trim()) || Number(variant.stock) > 0);
    const skus = activeVariants.map((variant) => String(variant.sku || '').trim().toLowerCase()).filter(Boolean);
    if (new Set(skus).size !== skus.length) return toast.error('Each option must have a unique SKU.');
    if (activeVariants.some((variant) => !Number.isInteger(Number(variant.stock)) || Number(variant.stock) < 0)) return toast.error('Option stock must be a non-negative whole number.');
    if (activeVariants.some((variant) => variant.price !== '' && Number(variant.price) <= 0)) return toast.error('Each option price must be greater than zero.');
    if (variantGroups.some((group) => !String(group.value || '').trim())) return toast.error('Enter a name for each colour group.');
    if (variantGroups.some((group) => !(group.images || []).length)) return toast.error('Upload at least one photo for every colour.');
    const groupNames = variantGroups.map((group) => String(group.value || '').trim().toLowerCase());
    if (new Set(groupNames).size !== groupNames.length) return toast.error('Each colour can only be added once.');
    if (variantGroups.some((group) => !activeVariants.some((variant) => variant.groupKey === group.key || (!variant.groupKey && variant.color === group.value)))) return toast.error('Add at least one available size or option to every colour group.');

    const normalizedVariants = activeVariants.map((variant) => ({
      ...variant,
      price: variant.price === '' ? Number(form.price) : Number(variant.price),
      discountedPrice: variant.discountedPrice === '' ? '' : Number(variant.discountedPrice),
      stock: Number(variant.stock || 0),
      images: variant.images || [],
    }));

    
    const cleanAttributes = attributes.filter((attribute) => attribute.key.trim() && attribute.value.trim());
    const payload = {
      ...form,
      price: Number(form.price),
      discountedPrice: form.discountedPrice === '' ? '' : Number(form.discountedPrice),
      stock: normalizedVariants.length ? normalizedVariants.reduce((sum, variant) => sum + variant.stock, 0) : Number(form.stock),
      images,
      variants: normalizedVariants,
      variantGroups: variantGroups.filter((group) => String(group.value || '').trim()).map((group) => ({ ...group, name: 'Color', value: String(group.value).trim(), images: (group.images || []).slice(0, 10) })),
      attributes: Object.fromEntries(cleanAttributes.map((attribute) => [attribute.key.trim(), attribute.value.trim()])),
      specifications: cleanAttributes.map((attribute) => ({ key: attribute.key.trim(), value: attribute.value.trim() })),
    };
    setSaving(true);
    try {
      const response = editing ? await updateSellerProduct(editing._id, payload) : await createSellerProduct(payload);
      if (!response?.success) throw new Error(response?.message || 'Unable to save product');
      toast.success(response.message || (editing ? 'Product updated' : 'Product created'));
      setOpen(false); setEditing(null); await load();
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Product could not be saved'); }
    finally { setSaving(false); }
  };

  const restore = async (product) => { try { await restoreSellerProduct(product._id); toast.success('Product restored'); await load(); } catch (error) { toast.error(error?.response?.data?.message || 'Could not restore product'); } };

  const remove = async (product) => {
    if (!window.confirm(`Remove ${product.name}?`)) return;
    try {
      const response = await deleteSellerProduct(product._id);
      if (!response?.success) throw new Error(response?.message || 'Delete failed');
      setItems((current) => current.filter((item) => item._id !== product._id));
      toast.success('Product removed');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to remove product'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Catalogue</p><h1 className="mt-1 text-3xl font-bold text-gray-900">My products</h1><p className="mt-1 text-sm text-gray-500">Manage your listings, photos, sellable options and stock.</p></div>
        <div className="flex flex-wrap gap-2"><input ref={csvInput} type="file" accept=".csv,text/csv" hidden onChange={importCsv}/><button onClick={() => csvInput.current?.click()} disabled={importingCsv} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm">{importingCsv ? 'Importing...' : 'Import CSV'}</button><button onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/>Refresh</button><button onClick={() => start()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"><Plus size={17}/>Add product</button></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="My listings" value={pagination.total}/><Stat label="Active on this page" value={items.filter((item) => item.isActive).length}/><Stat label="Units on this page" value={items.reduce((sum, item) => sum + Number(item.stock || 0), 0)}/></div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 p-4 space-y-3"><input value={search} onChange={e => {setSearch(e.target.value);setPage(1);}} placeholder="Search products, brand or SKU…" className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"/><div className="grid gap-2 sm:grid-cols-3"><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm"><option value="">All categories</option>{categories.map(c=><option key={c._id} value={c._id}>{c.name}</option>)}</select><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm"><option value="">All listing statuses</option><option value="active">Active</option><option value="inactive">Archived / inactive</option></select><select value={stockFilter} onChange={e=>setStockFilter(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm"><option value="">All stock levels</option><option value="available">In stock</option><option value="low">Low stock (1–5)</option><option value="out">Out of stock</option></select></div><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-gray-500">Showing {visibleItems.length} of {pagination.total} matching products.</p><label className="text-xs text-gray-500">Rows <select value={pageSize} onChange={e=>{setPageSize(Number(e.target.value));setPage(1);}} className="ml-2 rounded-lg border px-2 py-1"><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select></label></div></div>
        <div className="hidden grid-cols-[minmax(0,1fr)_120px_90px_120px] gap-3 border-b bg-gray-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 md:grid"><span>Product</span><span>Price</span><span>Stock</span><span>Actions</span></div>
        {loading ? <p className="p-10 text-center text-sm text-gray-500">Loading products…</p> : visibleItems.length ? visibleItems.map((product) => (
          <div key={product._id} className="grid gap-3 border-b p-4 last:border-0 md:grid-cols-[minmax(0,1fr)_120px_90px_120px] md:items-center md:px-5">
            <div className="flex min-w-0 items-center gap-3"><img src={product.images?.[0] || '/file.svg'} alt={product.name} className="h-14 w-14 shrink-0 rounded-xl object-cover"/><div className="min-w-0"><p className="truncate text-sm font-semibold text-gray-900">{product.name}</p><p className="mt-1 truncate text-xs text-gray-500">{product.category?.name || 'Uncategorised'} · {product.variants?.length || 0} options · {product.images?.length || 0} photos</p></div></div>
            <p className="text-sm font-semibold text-gray-800">{money(product.discountedPrice || product.price)}</p><p className="text-sm text-gray-600">{Number(product.stock || 0)} units</p>
            <div className="flex gap-2">{product.isActive===false?<button onClick={()=>restore(product)} className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">Restore</button>:<><button onClick={() => start(product)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"><Pencil size={13}/>Edit</button><button onClick={() => remove(product)} aria-label={`Archive ${product.name}`} className="rounded-lg border border-rose-100 px-3 py-2 text-rose-600 hover:bg-rose-50"><Trash2 size={14}/></button></>}</div>
          </div>
        )) : <div className="p-12 text-center"><Package className="mx-auto text-gray-300" size={34}/><p className="mt-3 font-semibold text-gray-800">No products yet</p><p className="mt-1 text-sm text-gray-500">Add your first product to start selling.</p></div>}
      </div>

      {pagination.pages > 1 && <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3"><p className="text-xs text-gray-500">Page {page} of {pagination.pages}</p><div className="flex gap-2"><button disabled={page===1} onClick={()=>setPage(v=>Math.max(1,v-1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Previous</button><button disabled={page>=pagination.pages} onClick={()=>setPage(v=>Math.min(pagination.pages,v+1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Next</button></div></div>}

      {open && <div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-3">
        <form onSubmit={save} className="max-h-[94vh] w-full max-w-4xl space-y-5 overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit product' : 'Add product'}</h2><p className="mt-1 text-xs text-gray-500">Fields marked by your category are suggestions; add only the details that apply.</p></div><button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={19}/></button></div>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[["name","Product name","text"],["brand","Brand","text"],["price","Base price (₹)","number"],["discountedPrice","Base sale price (₹)","number"],["stock","Stock for standard product","number"]].map(([key,label,type]) => <label key={key} className="text-xs font-semibold text-gray-600">{label}<input required={['name','brand','price'].includes(key)} type={type} min={type==='number'?'0':undefined} step={key.includes('price')?'0.01':'1'} value={form[key]} onChange={(event) => setForm((current) => ({...current,[key]:event.target.value}))} className={`${field} mt-1.5`}/></label>)}
            <label className="text-xs font-semibold text-gray-600">Category<select required value={form.category} onChange={(event) => setForm((current) => ({...current,category:event.target.value}))} className={`${field} mt-1.5`}><option value="">Choose category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label>
          </section>
          <label className="block text-xs font-semibold text-gray-600">Description<textarea required minLength={10} rows={3} value={form.description} onChange={(event) => setForm((current) => ({...current,description:event.target.value}))} className={`${field} mt-1.5`}/></label>
          <section className="rounded-2xl border border-gray-200 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-gray-900">Product photos</p><p className="mt-1 text-xs text-gray-500">Upload up to 10 images. The first image is the main listing image.</p></div><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700"><UploadCloud size={15}/>{uploading ? 'Uploading…' : 'Choose images'}<input type="file" multiple accept="image/*" onChange={upload} className="hidden"/></label></div><div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">{images.map((url,index) => <div key={`${url}-${index}`} className="relative"><img src={url} alt={`Product photo ${index+1}`} className="h-24 w-full rounded-xl object-cover"/><button type="button" onClick={() => setImages((current) => current.filter((_,i) => i !== index))} className="absolute right-1 top-1 rounded-full bg-white p-1.5 text-rose-600 shadow"><X size={13}/></button><span className="mt-1 block text-center text-[10px] text-gray-500">{index === 0 ? 'Main photo' : `Photo ${index+1}`}</span></div>)}{images.length === 0 && <div className="col-span-full rounded-xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-400"><ImagePlus className="mx-auto mb-2" size={22}/>No photos uploaded yet</div>}</div></section>
          <ProductVariantManager
            categoryName={categoryName}
            productName={form.name}
            variants={variants}
            onVariantsChange={setVariants}
            variantGroups={variantGroups}
            onVariantGroupsChange={setVariantGroups}
            uploadImages={uploadVariantImages}
            uploading={uploading}
          />
          <section className="rounded-2xl border border-gray-200 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-gray-900">Category specifications</p><p className="mt-1 text-xs text-gray-500">{categoryName ? `Suggested fields for ${categoryName}; customise these values.` : 'Choose a category to see suggested fields.'}</p></div><button type="button" onClick={() => setAttributes((current) => [...current,{key:'',value:''}])} className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700"><Plus size={14} className="mr-1 inline"/>Add field</button></div><div className="mt-3 flex flex-wrap gap-2">{suggestions.filter((suggestion) => !attributes.some((item) => item.key.toLowerCase() === suggestion.toLowerCase())).map((suggestion) => <button key={suggestion} type="button" onClick={() => setAttributes((current) => [...current,{key:suggestion,value:''}])} className="rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-200">+ {suggestion}</button>)}</div>{attributes.map((attribute,index) => <div key={index} className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2"><input value={attribute.key} onChange={(event) => setAttributes((current) => current.map((item,i) => i === index ? {...item,key:event.target.value} : item))} placeholder="Specification" className={field}/><input value={attribute.value} onChange={(event) => setAttributes((current) => current.map((item,i) => i === index ? {...item,value:event.target.value} : item))} placeholder="Value" className={field}/><button type="button" onClick={() => setAttributes((current) => current.filter((_,i) => i !== index))} className="px-2 text-rose-600"><X size={15}/></button></div>)}</section>
          <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({...current,isActive:event.target.checked}))}/>Active and visible in the store</label>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm">Cancel</button><button disabled={saving || uploading} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : editing ? 'Save changes' : 'Create listing'}</button></div>
        </form>
      </div>}
    </div>
  );
}

function Stat({ label, value }) {
  return <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">{label}</p><p className="mt-2 text-2xl font-bold text-gray-900">{Number(value || 0).toLocaleString('en-IN')}</p></div>;
}
