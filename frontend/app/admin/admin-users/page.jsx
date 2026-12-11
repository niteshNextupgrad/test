'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { RefreshCw, ShieldCheck, Trash2, Users, UserCog } from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import AdminDataTable from '@/components/admin/AdminDataTable';
import { getAdminUsers, updateAdminUser, deleteAdminUser, getAdminRolePermissions } from '@/services/api';

const roleLabel = (value, roleOptions = []) => roleOptions.find(item => item.role === value)?.label || value?.replaceAll('_', ' ') || 'customer';

export default function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [roleOptions, setRoleOptions] = useState(['customer','seller'].map(role => ({ role, label: role }))); 
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [pendingRoles, setPendingRoles] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [response, roleResponse] = await Promise.all([getAdminUsers({ limit: 500 }), getAdminRolePermissions()]);
      if (!response?.success) throw new Error(response?.message || 'Unable to load accounts');
      setUsers(Array.isArray(response.data) ? response.data : []);
      const roles = Array.isArray(roleResponse?.data) ? roleResponse.data.map(item => ({ role: item.role, label: item.label || item.role.replaceAll('_',' ') })) : [];
      setRoleOptions([{ role: 'customer', label: 'Customer' }, { role: 'seller', label: 'Seller' }, ...roles]);
      setPendingRoles({});
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const saveRole = async (item) => {
    const role = pendingRoles[item._id];
    if (!role || role === item.role) return;
    setSavingId(item._id);
    try {
      const response = await updateAdminUser(item._id, { role });
      if (!response?.success) throw new Error(response?.message || 'Role update failed');
      setUsers((current) => current.map((entry) => entry._id === item._id ? response.data : entry));
      setPendingRoles((current) => { const next = { ...current }; delete next[item._id]; return next; });
      toast.success('User role updated');
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to update role');
    } finally {
      setSavingId('');
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      const response = await deleteAdminUser(deleting._id);
      if (!response?.success) throw new Error(response?.message || 'Delete failed');
      setUsers((current) => current.filter((item) => item._id !== deleting._id));
      toast.success('Account deleted');
      setDeleting(null);
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to delete account');
    } finally {
      setDeletingBusy(false);
    }
  };

  const adminCount = users.filter((item) => !['customer', 'seller'].includes(item.role)).length;
  const verifiedCount = users.filter((item) => item.isVerified).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Access management</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">User accounts</h1>
          <p className="mt-1 text-sm text-slate-500">Review real registered accounts and manage account roles.</p>
        </div>
        <button onClick={load} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={Users} label="Registered accounts" value={users.length} />
        <Stat icon={UserCog} label="Admin accounts" value={adminCount} />
        <Stat icon={ShieldCheck} label="Verified accounts" value={verifiedCount} />
      </div>

      <AdminDataTable
        data={users}
        loading={loading}
        rowKey="_id"
        searchPlaceholder="Search name, email or role..."
        emptyMessage="No user accounts found."
        filters={[{ key: 'role', label: 'Role', options: roleOptions.map((role) => ({ value: role.role, label: role.label })) }]}
        columns={[
          { key: 'name', label: 'Customer / user', value: (item) => `${item.name || ''} ${item.email || ''}`, render: (item) => <div><p className="font-semibold text-slate-900">{item.name || 'Unnamed account'}</p><p className="mt-1 text-xs text-slate-500">{item.email}</p></div> },
          { key: 'role', label: 'Current role', value: (item) => roleLabel(item.role, roleOptions), render: (item) => <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-700"><ShieldCheck size={13} />{roleLabel(item.role, roleOptions)}</span> },
          { key: 'changeRole', label: 'Change role', sortable: false, searchable: false, render: (item) => <div className="flex flex-wrap items-center gap-2"><select disabled={item._id === user?._id || item.role === 'superadmin'} value={pendingRoles[item._id] ?? item.role} onChange={(event) => setPendingRoles((current) => ({ ...current, [item._id]: event.target.value }))} className="max-w-[180px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs capitalize disabled:bg-slate-100">{roleOptions.map((role) => <option key={role.role} value={role.role}>{role.label}</option>)}</select>{pendingRoles[item._id] && pendingRoles[item._id] !== item.role && <button disabled={savingId === item._id} onClick={() => saveRole(item)} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{savingId === item._id ? 'Saving...' : 'Save'}</button>}</div> },
          { key: 'isVerified', label: 'Verification', value: (item) => item.isVerified ? 'Verified' : 'Not verified', render: (item) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{item.isVerified ? 'Verified' : 'Not verified'}</span> },
          { key: 'createdAt', label: 'Joined', value: (item) => item.createdAt ? new Date(item.createdAt).getTime() : 0, render: (item) => <span className="whitespace-nowrap text-xs text-slate-500">{item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN') : '—'}</span> },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <button disabled={item._id === user?._id || item.role === 'superadmin'} onClick={() => setDeleting(item)} title="Delete account" className="rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"><Trash2 size={15} /></button> },
        ]}
      />

      {deleting && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600"><Trash2 size={20} /></div><h2 className="mt-4 text-lg font-bold text-slate-950">Delete account?</h2><p className="mt-2 text-sm text-slate-500">Permanently delete <strong>{deleting.email}</strong>? This action cannot be undone.</p><div className="mt-6 flex justify-end gap-3"><button onClick={() => setDeleting(null)} disabled={deletingBusy} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button onClick={remove} disabled={deletingBusy} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{deletingBusy ? 'Deleting...' : 'Delete account'}</button></div></div></div>}
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><Icon size={19} /></span></div><p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value.toLocaleString('en-IN')}</p></div>;
}
