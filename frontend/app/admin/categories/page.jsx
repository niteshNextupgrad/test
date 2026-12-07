'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { Plus, Search, Layers, Pencil, Trash2, X, RefreshCw } from 'lucide-react';
import { getAdminCategories, createAdminCategory, updateAdminCategory, deleteAdminCategory } from '@/services/api';

const schema = yup.object({
  name: yup.string().trim().min(2, 'Enter at least 2 characters').max(60).required('Category name is required'),
  description: yup.string().max(500, 'Maximum 500 characters').default(''),
  image: yup.string().trim().url('Enter a valid image URL').nullable().transform((value) => value === '' ? null : value),
  parent: yup.string().default(''),
  isActive: yup.boolean().default(true),
});
const defaults = { name: '', description: '', image: '', parent: '', isActive: true };
const field = 'mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: yupResolver(schema), defaultValues: defaults });

  const load = async () => {
    setLoading(true);
    try { const response = await getAdminCategories(); if (!response?.success) throw new Error(response?.message || 'Unable to load categories'); setCategories(Array.isArray(response.data) ? response.data : []); }
    catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load categories'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => categories.filter((item) => !search.trim() || item.name?.toLowerCase().includes(search.trim().toLowerCase())), [categories, search]);
  const openCreate = () => { setEditing(null); reset(defaults); setModal(true); };
  const openEdit = (item) => { setEditing(item); reset({ name: item.name || '', description: item.description || '', image: item.image || '', parent: item.parent?._id || item.parent || '', isActive: item.isActive !== false }); setModal(true); };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values, name: values.name.trim(), description: values.description || '', image: values.image || '', parent: values.parent || null, isActive: Boolean(values.isActive) };
      const response = editing ? await updateAdminCategory(editing._id, payload) : await createAdminCategory(payload);
      if (!response?.success) throw new Error(response?.message || 'Unable to save category');
      toast.success(response.message || 'Category saved'); setModal(false); setEditing(null); await load();
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Category could not be saved'); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!deleting) return;
    try { const response = await deleteAdminCategory(deleting._id); if (!response?.success) throw new Error(response?.message || 'Delete failed'); setCategories((items) => items.filter((item) => item._id !== deleting._id)); toast.success('Category deleted'); setDeleting(null); }
    catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to delete category'); }
  };

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h1 className="text-2xl font-bold text-gray-900">Categories</h1><p className="mt-1 text-sm text-gray-500">Organise your product catalogue with database-backed categories.</p></div><div className="flex gap-2"><button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700"><RefreshCw size={16} />Refresh</button><button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"><Plus size={18} />Add Category</button></div></div>
    <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">Total categories</p><p className="mt-2 text-2xl font-bold">{categories.length}</p></div><div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">Active</p><p className="mt-2 text-2xl font-bold text-emerald-600">{categories.filter((item) => item.isActive).length}</p></div><div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">Inactive</p><p className="mt-2 text-2xl font-bold text-gray-500">{categories.filter((item) => !item.isActive).length}</p></div></div>
    <div className="rounded-2xl border border-gray-200 bg-white p-4"><div className="relative max-w-xl"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"/></div></div>
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white"><div className="border-b border-gray-100 px-5 py-4"><h2 className="font-semibold text-gray-900">Category list</h2><p className="mt-1 text-xs text-gray-500">{filtered.length} categories</p></div>{loading ? <div className="p-12 text-center text-sm text-gray-500">Loading categories...</div> : filtered.length === 0 ? <div className="p-12 text-center"><Layers size={34} className="mx-auto text-gray-300"/><p className="mt-3 font-medium text-gray-700">No categories found</p><button onClick={openCreate} className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white">Add Category</button></div> : <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-4">Category</th><th className="px-5 py-4">Parent</th><th className="px-5 py-4">Slug</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100">{filtered.map((item) => <tr key={item._id} className="hover:bg-gray-50"><td className="px-5 py-4"><div className="flex items-center gap-3">{item.image ? <img src={item.image} alt="" className="h-10 w-10 rounded-lg object-cover"/> : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Layers size={18}/></span>}<div><p className="font-semibold text-gray-900">{item.name}</p><p className="mt-1 max-w-xs truncate text-xs text-gray-400">{item.description || 'No description'}</p></div></div></td><td className="px-5 py-4 text-sm text-gray-600">{item.parent?.name || '—'}</td><td className="px-5 py-4 text-sm text-gray-500">{item.slug}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{item.isActive ? 'Active' : 'Inactive'}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button onClick={() => openEdit(item)} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100" title="Edit"><Pencil size={16}/></button><button onClick={() => setDeleting(item)} className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50" title="Delete"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div>}</div>
    {modal && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-gray-100 px-5 py-4"><h2 className="text-lg font-bold">{editing ? 'Edit Category' : 'Add Category'}</h2><button onClick={() => setModal(false)} className="rounded-lg p-2 hover:bg-gray-100"><X size={19}/></button></div><form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 p-5"><label className="block text-sm font-medium text-gray-700">Category name *<input {...register('name')} className={field} placeholder="e.g. Electronics"/>{errors.name && <span className="mt-1 block text-xs text-red-600">{errors.name.message}</span>}</label><label className="block text-sm font-medium text-gray-700">Parent category<select {...register('parent')} className={field}><option value="">No parent (main category)</option>{categories.filter((item) => item._id !== editing?._id).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label><label className="block text-sm font-medium text-gray-700">Image URL<input {...register('image')} className={field} placeholder="https://..."/>{errors.image && <span className="mt-1 block text-xs text-red-600">{errors.image.message}</span>}</label><label className="block text-sm font-medium text-gray-700">Description<textarea rows={3} {...register('description')} className={field} placeholder="Short category description"/>{errors.description && <span className="mt-1 block text-xs text-red-600">{errors.description.message}</span>}</label><label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" {...register('isActive')} className="h-4 w-4 accent-emerald-600"/>Category is active</label><div className="flex justify-end gap-3 border-t border-gray-100 pt-4"><button type="button" onClick={() => setModal(false)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button disabled={saving} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}</button></div></form></div></div>}
    {deleting && <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-lg font-bold">Delete category?</h2><p className="mt-2 text-sm text-gray-500">Delete <strong>{deleting.name}</strong>? Categories linked to products or child categories cannot be deleted.</p><div className="mt-6 flex justify-end gap-3"><button onClick={() => setDeleting(null)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button onClick={remove} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white">Delete</button></div></div></div>}
  </div>;
}
