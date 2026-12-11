'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import AdminDataTable from '@/components/admin/AdminDataTable';
import ProductVariantManager from '@/components/admin/ProductVariantManager';
import { toast } from 'sonner';
import {
  Plus, Search, Package, Boxes, AlertTriangle, IndianRupee,
  Pencil, Trash2, X, RefreshCw, UploadCloud, ImagePlus, ArrowUp, ArrowDown,
} from 'lucide-react';
import {
  getAdminProducts, createAdminProduct, updateAdminProduct, deleteAdminProduct,
  getAdminCategories, uploadAdminImages, importAdminProductsCsv, exportAdminProductsCsv,
} from '@/services/api';

const emptyForm = () => ({ name: '', description: '', brand: '', category: '', price: '', discountedPrice: '', stock: 0, isActive: true });
const emptyVariant = () => ({ label: '', color: '', colorCode: '#777777', size: '', material: '', unit: '', value: '', sku: '', price: '', discountedPrice: '', stock: 0, images: [] });
const input = 'mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);

const categorySuggestions = (name = '') => {
  const value = name.toLowerCase();
  if (/cloth|fashion|apparel|garment|t-?shirt|shirt|jeans|trouser|pants|dress|kurta|ethnic|footwear|shoe|sneaker|sandal|boot/.test(value)) return ['Fabric', 'Fit', 'Care instructions', 'Gender', 'Pattern'];
  if (/electronic|mobile|computer|laptop|audio|camera/.test(value)) return ['Model', 'RAM', 'Storage', 'Warranty', 'Connectivity', 'Screen size'];
  if (/furniture|home|decor|kitchen/.test(value)) return ['Material', 'Dimensions', 'Weight capacity', 'Finish', 'Care instructions'];
  if (/grocery|food|beauty|personal|health/.test(value)) return ['Net quantity', 'Unit', 'Ingredients', 'Shelf life', 'Usage instructions'];
  return ['Material', 'Dimensions', 'Unit', 'Care instructions'];
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [variantGroups, setVariantGroups] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const fileInput = useRef(null);
  const csvInput = useRef(null);
  const [importingCsv, setImportingCsv] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [productResponse, categoryResponse] = await Promise.all([getAdminProducts({ limit: 100 }), getAdminCategories()]);
      if (!productResponse?.success) throw new Error(productResponse?.message || 'Could not load products');
      setProducts(Array.isArray(productResponse.data) ? productResponse.data : []);
      setCategories(Array.isArray(categoryResponse?.data) ? categoryResponse.data.filter((item) => item.isActive !== false) : []);
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to load product data');
    } finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => { const initial = new URLSearchParams(window.location.search).get('search'); if (initial) setSearch(initial); }, []);

  const categoryName = categories.find((item) => String(item._id) === String(form.category))?.name || '';
  const suggestions = categorySuggestions(categoryName);
  const filteredProducts = useMemo(() => products.filter((product) => !search.trim() || [product.name, product.brand, product.slug, product.category?.name].some((value) => String(value || '').toLowerCase().includes(search.trim().toLowerCase()))), [products, search]);
  const lowStock = products.filter((item) => Number(item.stock) > 0 && Number(item.stock) <= 10).length;
  const outOfStock = products.filter((item) => Number(item.stock) === 0).length;
  const totalStock = products.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);

  const exportCsv = async () => { try { const blob = await exportAdminProductsCsv(); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'mystore-products.csv'; link.click(); URL.revokeObjectURL(url); toast.success('Product CSV exported'); } catch (error) { toast.error(error?.response?.data?.message || 'Could not export products'); } };
  const importCsv = async (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; if (!file.name.toLowerCase().endsWith('.csv')) return toast.error('Please choose a CSV file'); setImportingCsv(true); try { const result = await importAdminProductsCsv(await file.text()); const created = result.data?.created?.length || 0; const errors = result.data?.errors || []; toast.success(`Imported ${created} product(s)`); if (errors.length) toast.warning(`${errors.length} row(s) were skipped. Check the import response for row errors.`); await loadData(); } catch (error) { toast.error(error?.response?.data?.message || error.message || 'CSV import failed'); } finally { setImportingCsv(false); } };

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setImages([]); setVariants([]); setVariantGroups([]); setAttributes([]); setModalOpen(true); };
  const openEdit = (product) => {
    setEditing(product);
    setForm({ name: product.name || '', description: product.description || '', brand: product.brand || '', category: product.category?._id || product.category || '', price: product.price ?? '', discountedPrice: product.discountedPrice ?? '', stock: product.stock ?? 0, isActive: product.isActive !== false });
    setImages(Array.isArray(product.images) ? [...product.images] : []);
    setVariants(Array.isArray(product.variants) ? product.variants.map((variant) => ({ ...emptyVariant(), ...variant, price: variant.price ?? '', discountedPrice: variant.discountedPrice ?? '', stock: variant.stock ?? 0, images: variant.images || [] })) : []);
    setVariantGroups(Array.isArray(product.variantGroups) ? product.variantGroups.map((group) => ({ ...group, images: group.images || [] })) : []);
    const source = product.attributes && typeof product.attributes === 'object' ? Object.entries(product.attributes) : [];
    setAttributes(source.map(([key, value]) => ({ key, value: String(value ?? '') })));
    setModalOpen(true);
  };

  const uploadImages = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    if (images.length + files.length > 10) { toast.error('A product can have up to 10 images.'); event.target.value = ''; return; }
    const invalid = files.find((file) => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024);
    if (invalid) { toast.error('Choose image files smaller than 5 MB each.'); event.target.value = ''; return; }
    setUploading(true);
    try {
      const response = await uploadAdminImages(files);
      if (!response?.success || !Array.isArray(response.data)) throw new Error(response?.message || 'Image upload failed');
      setImages((current) => [...current, ...response.data.map((item) => item.url).filter(Boolean)].slice(0, 10));
      toast.success(`${response.data.length} image(s) uploaded`);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to upload images'); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ''; }
  };

  const uploadVariantImages = async (files) => {
    if (!files?.length) return [];
    const invalid = files.find((file) => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024);
    if (invalid) throw new Error('Choose image files smaller than 5 MB each.');
    setUploading(true);
    try {
      const response = await uploadAdminImages(files);
      if (!response?.success || !Array.isArray(response.data)) throw new Error(response?.message || 'Image upload failed');
      return response.data.map((item) => item.url).filter(Boolean);
    } finally { setUploading(false); }
  };

  const moveImage = (index, direction) => setImages((current) => {
    const next = [...current]; const target = index + direction;
    if (target < 0 || target >= next.length) return current;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

  const saveProduct = async (event) => {
    event.preventDefault();
    if (saving || uploading) return;
    if (!form.category) return toast.error('Choose a category.');
    if (images.length === 0) return toast.error('Upload at least one product image.');
    if (images.length > 10) return toast.error('A product can have up to 10 images.');
    if (Number(form.discountedPrice) > 0 && Number(form.discountedPrice) >= Number(form.price)) return toast.error('Discounted price must be lower than regular price.');
    const activeVariants = variants.filter((item) => [item.label, item.color, item.size, item.material, item.unit, item.value, item.sku, item.price].some((value) => String(value ?? '').trim()) || Number(item.stock) > 0);
    const seenSkus = activeVariants.map((item) => String(item.sku || '').trim().toLowerCase()).filter(Boolean);
    if (new Set(seenSkus).size !== seenSkus.length) return toast.error('Each variant must have a unique SKU.');
    if (activeVariants.some((item) => item.price !== '' && Number(item.price) <= 0)) return toast.error('Each variant price must be greater than zero.');
    if (activeVariants.some((item) => Number(item.stock) < 0 || !Number.isInteger(Number(item.stock)))) return toast.error('Variant stock must be a non-negative whole number.');
    if (variantGroups.some((group) => !String(group.value || '').trim())) return toast.error('Enter a name for each colour group.');
    if (variantGroups.some((group) => !(group.images || []).length)) return toast.error('Upload at least one photo for every colour.');
    const groupNames = variantGroups.map((group) => String(group.value || '').trim().toLowerCase());
    if (new Set(groupNames).size !== groupNames.length) return toast.error('Each colour can only be added once.');
    if (variantGroups.some((group) => !activeVariants.some((variant) => variant.groupKey === group.key || (!variant.groupKey && variant.color === group.value)))) return toast.error('Add at least one available size or option to every colour group.');
    const payload = {
      ...form,
      price: Number(form.price),
      discountedPrice: form.discountedPrice === '' ? '' : Number(form.discountedPrice),
      stock: activeVariants.length ? activeVariants.reduce((sum, item) => sum + Number(item.stock || 0), 0) : Number(form.stock),
      images,
      variants: activeVariants.map((item) => ({ ...item, price: item.price === '' ? Number(form.price) : Number(item.price), discountedPrice: item.discountedPrice === '' ? '' : Number(item.discountedPrice), stock: Number(item.stock || 0), images: item.images || [] })),
      variantGroups: variantGroups.filter((group) => String(group.value || '').trim()).map((group) => ({ ...group, name: 'Color', value: String(group.value).trim(), images: (group.images || []).slice(0, 10) })),
      attributes: Object.fromEntries(attributes.filter((item) => item.key.trim() && item.value.trim()).map((item) => [item.key.trim(), item.value.trim()])),
      specifications: attributes.filter((item) => item.key.trim() && item.value.trim()).map((item) => ({ key: item.key.trim(), value: item.value.trim() })),
    };
    setSaving(true);
    try {
      const response = editing ? await updateAdminProduct(editing._id, payload) : await createAdminProduct(payload);
      if (!response?.success) throw new Error(response?.message || 'Unable to save product');
      toast.success(response.message || (editing ? 'Product updated' : 'Product created'));
      setModalOpen(false); setEditing(null); await loadData();
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Product could not be saved'); }
    finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      const response = await deleteAdminProduct(deleting._id);
      if (!response?.success) throw new Error(response?.message || 'Unable to delete product');
      setProducts((current) => current.filter((item) => item._id !== deleting._id));
      toast.success('Product deleted successfully'); setDeleting(null);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Delete failed'); }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">Catalogue management</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Products</h1><p className="mt-1 text-sm text-gray-500">Manage product photos, sellable options, stock and category-specific specifications.</p></div><div className="flex flex-wrap gap-2"><input ref={csvInput} type="file" accept=".csv,text/csv" hidden onChange={importCsv} /><button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm font-semibold text-gray-700">Export CSV</button>
        {/* <button onClick={() => csvInput.current?.click()} disabled={importingCsv} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm font-semibold text-gray-700">{importingCsv ? 'Importing...' : 'Import CSV'}</button> */}
        <button onClick={loadData} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Refresh</button><button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"><Plus size={18} />Add product</button></div></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Total products', products.length, Package, 'bg-blue-50 text-blue-600'], ['Total stock', totalStock.toLocaleString('en-IN'), Boxes, 'bg-emerald-50 text-emerald-700'], ['Low stock', lowStock, AlertTriangle, 'bg-amber-50 text-amber-700'], ['Out of stock', outOfStock, IndianRupee, 'bg-red-50 text-red-600']].map(([title, value, Icon, color]) => <div key={title} className="rounded-2xl border border-gray-200 bg-white p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-500">{title}</p><p className="mt-2 text-2xl font-bold text-gray-900">{value}</p></div><span className={`rounded-xl p-3 ${color}`}><Icon size={22} /></span></div></div>)}</div>
      <div className="rounded-2xl border border-gray-200 bg-white p-4"><div className="relative max-w-xl"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by product, brand or category..." className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500" /></div></div>
      <AdminDataTable data={filteredProducts} loading={loading} searchable={false} rowKey="_id" emptyMessage="No products match your search and filters." filters={[{ key: 'category', label: 'Category', options: categories.map((item) => ({ value: item.name, label: item.name })), value: (item) => item.category?.name || 'Uncategorized' }, { key: 'status', label: 'Status', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }], value: (item) => item.isActive ? 'Active' : 'Inactive' }, { key: 'stockState', label: 'Stock', options: [{ value: 'In stock', label: 'In stock' }, { value: 'Low stock', label: 'Low stock (1–10)' }, { value: 'Out of stock', label: 'Out of stock' }], value: (item) => Number(item.stock) === 0 ? 'Out of stock' : Number(item.stock) <= 10 ? 'Low stock' : 'In stock' }]} columns={[
        { key: 'name', label: 'Product', value: (item) => item.name, render: (item) => <div className="flex min-w-[210px] items-center gap-3"><img src={item.images?.[0] || '/file.svg'} alt={item.name} className="h-11 w-11 rounded-lg border border-slate-100 object-cover" /><div><p className="font-semibold text-slate-900">{item.name}</p><p className="mt-1 text-xs text-slate-400">{item.images?.length || 0} photos · {item.variants?.length || 0} options</p></div></div> },
        { key: 'category', label: 'Category / Brand', value: (item) => `${item.category?.name || ''} ${item.brand || ''}`, render: (item) => <div><p className="text-sm text-slate-800">{item.category?.name || '—'}</p><p className="mt-1 text-xs text-slate-400">{item.brand || '—'}</p></div> },
        { key: 'price', label: 'Price', value: (item) => Number(item.discountedPrice || item.price || 0), render: (item) => <div className="whitespace-nowrap"><span className="font-semibold text-slate-900">{money(item.discountedPrice || item.price)}</span>{item.discountedPrice ? <span className="ml-2 text-xs text-slate-400 line-through">{money(item.price)}</span> : null}</div> },
        { key: 'stock', label: 'Stock', value: (item) => Number(item.stock || 0), render: (item) => <span className={`font-semibold ${item.stock === 0 ? 'text-rose-600' : item.stock <= 10 ? 'text-amber-600' : 'text-slate-800'}`}>{item.stock}</span> },
        { key: 'status', label: 'Status', value: (item) => item.isActive ? 'Active' : 'Inactive', render: (item) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.isActive ? 'Active' : 'Inactive'}</span> },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <div className="flex items-center gap-1"><button onClick={() => openEdit(item)} title="Edit product" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><Pencil size={15} /></button><button onClick={() => setDeleting(item)} title="Delete product" className="rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button></div> },
      ]} />

      {modalOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/60 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving && !uploading) setModalOpen(false); }}>
        <div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4"><div><h2 className="text-lg font-bold text-gray-900">{editing ? 'Edit product' : 'Add new product'}</h2><p className="mt-1 text-xs text-gray-500">Use product photos and separate stock/pricing for each option.</p></div><button type="button" onClick={() => setModalOpen(false)} disabled={saving || uploading} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={20} /></button></div>
          <form onSubmit={saveProduct} className="space-y-6 p-5">
            <section><h3 className="mb-3 text-sm font-bold text-gray-900">Basic information</h3><div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">Product name *<input required minLength={2} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} placeholder="Premium cotton T-shirt" /></label>
              <label className="text-sm font-medium text-gray-700">Brand *<input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className={input} placeholder="Brand name" /></label>
              <label className="text-sm font-medium text-gray-700">Category *<select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input}><option value="">Choose category</option>{categories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
              <label className="text-sm font-medium text-gray-700">Regular price (₹) *<input required type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={input} /></label>
              <label className="text-sm font-medium text-gray-700">Discounted price (₹)<input type="number" min="0" step="0.01" value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} className={input} placeholder="Optional" /></label>
              <label className="text-sm font-medium text-gray-700">Total available stock *<input required type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className={input} /></label>
            </div><label className="mt-4 block text-sm font-medium text-gray-700">Description *<textarea required minLength={10} maxLength={3000} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={input} placeholder="Describe the product, its key features and use..." /></label><label className="mt-4 flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 accent-emerald-600" />Active and visible in the storefront</label></section>

            <section className="rounded-2xl border border-gray-200 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold text-gray-900">Product images</h3><p className="mt-1 text-xs text-gray-500">Upload up to 10 photos. The first image is the main listing photo.</p></div><button type="button" onClick={() => fileInput.current?.click()} disabled={uploading || images.length >= 10} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50"><UploadCloud size={16} />{uploading ? 'Uploading...' : 'Choose images'}</button><input ref={fileInput} hidden multiple type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={uploadImages} /></div>
              {images.length ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">{images.map((url, index) => <div key={`${url}-${index}`} className="relative overflow-hidden rounded-xl border border-gray-200"><img src={url} alt={`Product image ${index + 1}`} className="aspect-square w-full object-cover" /><div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1"><span className="rounded-md bg-white/95 px-2 py-1 text-[10px] font-semibold text-gray-700">{index === 0 ? 'Main image' : `Photo ${index + 1}`}</span><div className="flex gap-1"><button type="button" title="Move image up" onClick={() => moveImage(index, -1)} disabled={index === 0} className="rounded-md bg-white/95 p-1.5 disabled:opacity-30"><ArrowUp size={12} /></button><button type="button" title="Move image down" onClick={() => moveImage(index, 1)} disabled={index === images.length - 1} className="rounded-md bg-white/95 p-1.5 disabled:opacity-30"><ArrowDown size={12} /></button><button type="button" title="Remove image" onClick={() => setImages((current) => current.filter((_, i) => i !== index))} className="rounded-md bg-white/95 p-1.5 text-rose-600"><X size={12} /></button></div></div></div>)}</div> : <button type="button" onClick={() => fileInput.current?.click()} className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center text-gray-500 hover:bg-gray-50"><ImagePlus size={24} /><span className="mt-2 text-sm font-medium">Upload product photos</span><span className="mt-1 text-xs">JPG, PNG, WEBP or GIF · 5 MB each</span></button>}</section>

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

            <section className="rounded-2xl border border-gray-200 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold text-gray-900">Category-specific specifications</h3><p className="mt-1 text-xs text-gray-500">{categoryName ? `Suggested fields for ${categoryName}. You can change or add your own.` : 'Select a category to see suggested fields.'}</p></div><button type="button" onClick={() => setAttributes((current) => [...current, { key: '', value: '' }])} className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700"><Plus size={15} className="mr-1 inline" />Add specification</button></div>
              <div className="mt-3 flex flex-wrap gap-2">{suggestions.filter((suggestion) => !attributes.some((item) => item.key.toLowerCase() === suggestion.toLowerCase())).map((suggestion) => <button key={suggestion} type="button" onClick={() => setAttributes((current) => [...current, { key: suggestion, value: '' }])} className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">+ {suggestion}</button>)}</div>
              {attributes.map((attribute, index) => <div key={index} className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2"><input value={attribute.key} onChange={(e) => setAttributes((current) => current.map((item, i) => i === index ? { ...item, key: e.target.value } : item))} placeholder="Specification" className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm" /><input value={attribute.value} onChange={(e) => setAttributes((current) => current.map((item, i) => i === index ? { ...item, value: e.target.value } : item))} placeholder="Value" className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm" /><button type="button" onClick={() => setAttributes((current) => current.filter((_, i) => i !== index))} className="rounded-lg px-2 text-rose-600"><X size={16} /></button></div>)}
            </section>
            <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-gray-100 bg-white pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setModalOpen(false)} disabled={saving || uploading} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700">Cancel</button><button type="submit" disabled={saving || uploading} className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving product...' : editing ? 'Save changes' : 'Create product'}</button></div>
          </form>
        </div>
      </div>}
      {deleting && <div className="fixed inset-0 z-[110] grid place-items-center bg-black/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-lg font-bold text-gray-900">Delete product?</h2><p className="mt-2 text-sm text-gray-600">This will remove <strong>{deleting.name}</strong> from the catalogue. Existing orders keep their saved item details.</p><div className="mt-6 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-xl border px-4 py-2.5 text-sm">Keep product</button><button onClick={confirmDelete} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white">Delete</button></div></div></div>}
    </div>
  );
}
