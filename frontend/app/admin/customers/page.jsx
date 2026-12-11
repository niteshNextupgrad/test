
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  ShoppingBag,
  Eye,
  X,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAdminCustomers, updateAdminCustomerStatus, getAdminCustomerSupportDetails, updateAdminCustomerDetails } from '@/services/api';
import AdminDataTable from '@/components/admin/AdminDataTable';


const STATUS_STYLES = {
  Active: 'bg-green-50 text-green-700',
  Inactive: 'bg-gray-100 text-gray-600',
  Blocked: 'bg-red-50 text-red-700',
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [supportDetails, setSupportDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customerForm, setCustomerForm] = useState({ name: '', email: '', mobile: '' });
  const [savingCustomer, setSavingCustomer] = useState(false);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const response = await getAdminCustomers({ limit: 100 });
      if (!response?.success) throw new Error(response?.message || 'Unable to load customers');
      setCustomers((response.data || []).map((item) => ({ ...item, id: item._id, phone: item.mobile || '—', orders: item.orders || 0, totalSpent: item.totalSpent || 0, joined: item.createdAt, status: item.isBlocked ? 'Blocked' : item.isVerified ? 'Active' : 'Inactive' })));
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load customers'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadCustomers(); }, []);

  const stats = useMemo(() => ({
    total: customers.length,
    active: customers.filter((c) => c.status === 'Active').length,
    inactive: customers.filter((c) => c.status === 'Inactive').length,
    blocked: customers.filter((c) => c.status === 'Blocked').length,
    orders: customers.reduce((sum, c) => sum + c.orders, 0),
  }), [customers]);

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">{value}</h3>
        </div>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );

  const StatusBadge = ({ status }) => (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLES[status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      {status}
    </span>
  );

  const openCustomerDetails = async (customer) => {
    setSelectedCustomer(customer); setSupportDetails(null); setEditingCustomer(false); setDetailsLoading(true);
    try { const response = await getAdminCustomerSupportDetails(customer._id || customer.id); if (!response?.success) throw new Error(response?.message || 'Unable to load support details'); setSupportDetails(response.data); setCustomerForm({ name: response.data.customer.name || '', email: response.data.customer.email || '', mobile: response.data.customer.mobile || '' }); }
    catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load support details'); }
    finally { setDetailsLoading(false); }
  };

  const saveCustomerDetails = async () => {
    if (!selectedCustomer) return; setSavingCustomer(true);
    try { const response = await updateAdminCustomerDetails(selectedCustomer._id || selectedCustomer.id, customerForm); if (!response?.success) throw new Error(response?.message || 'Unable to update customer');
      setCustomers(old => old.map(item => item.id === selectedCustomer.id ? { ...item, ...response.data, phone: response.data.mobile || '—' } : item));
      setSupportDetails(old => old ? { ...old, customer: { ...old.customer, ...response.data } } : old); setSelectedCustomer(old => old ? { ...old, ...response.data } : old); setEditingCustomer(false); toast.success('Customer details updated');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update customer'); } finally { setSavingCustomer(false); }
  };

  const toggleCustomerStatus = async (customer) => {
    const nextBlocked = customer.status !== 'Blocked';
    try {
      const response = await updateAdminCustomerStatus(customer._id || customer.id, nextBlocked);
      if (!response?.success) throw new Error(response?.message || 'Unable to update customer status');
      const nextStatus = response.data?.status || (nextBlocked ? 'Blocked' : 'Active');
      setCustomers((previous) => previous.map((item) => item.id === customer.id ? { ...item, status: nextStatus, isBlocked: nextBlocked } : item));
      setSelectedCustomer((previous) => previous?.id === customer.id ? { ...previous, status: nextStatus, isBlocked: nextBlocked } : previous);
      toast.success(`${customer.name} ${nextBlocked ? 'blocked' : 'unblocked'} successfully`);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update customer status'); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage customer accounts and view real order activity
        </p>
      </div>

      {loading && <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">Loading customers from the database...</p>}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Customers"
          value={stats.total}
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Active Customers"
          value={stats.active}
          icon={UserCheck}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Inactive Customers"
          value={stats.inactive}
          icon={UserX}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Total Orders"
          value={stats.orders}
          icon={ShoppingBag}
          color="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Customer Table */}
      <AdminDataTable
          data={customers}
          loading={loading}
          searchable={true}
          searchPlaceholder="Search customer name, email, phone or city..."
          filters={[{ key: 'status', label: 'Status', defaultValue: 'All', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }, { value: 'Blocked', label: 'Blocked' }] }]}
          emptyMessage="No customers match the current search and filters."
          columns={[
            {
              key: 'name',
              label: 'Customer',
              value: (customer) => customer.name,
              render: (customer) => (
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-800">
                    {(customer.name || 'C').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{customer.name}</p>
                    <p className="mt-0.5 max-w-[180px] truncate text-xs text-slate-400">{customer.id}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'email',
              label: 'Contact',
              value: (customer) => customer.email,
              render: (customer) => (
                <div>
                  <p className="text-sm text-slate-700">{customer.email}</p>
                  <p className="mt-1 text-xs text-slate-400">{customer.phone}</p>
                </div>
              ),
            },
            { key: 'orders', label: 'Orders' },
            {
              key: 'totalSpent',
              label: 'Total spent',
              value: (customer) => customer.totalSpent,
              render: (customer) => <span className="font-semibold text-slate-900">₹{Number(customer.totalSpent || 0).toLocaleString('en-IN')}</span>,
            },
            {
              key: 'status',
              label: 'Status',
              render: (customer) => <StatusBadge status={customer.status} />,
            },
            {
              key: 'actions',
              label: 'Actions',
              sortable: false,
              searchable: false,
              render: (customer) => (
                <button
                  onClick={() => openCustomerDetails(customer)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <Eye size={15} /> View details
                </button>
              ),
            },
          ]}
      />

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-6 w-full max-w-4xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Customer Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedCustomer.id}
                </p>
              </div>

              <button
                onClick={() => { setSelectedCustomer(null); setSupportDetails(null); setEditingCustomer(false); }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-xl font-bold text-gray-600">
                {selectedCustomer.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedCustomer.name}
                </h3>
                <StatusBadge status={selectedCustomer.status} />
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3">
                <Mail size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email Address</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Phone Number</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">City</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.city}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Joined Date</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.joined}
                  </p>
                </div>
              </div>

              {detailsLoading && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Loading orders, addresses and support history...</p>}
              {supportDetails && (
                <div className="space-y-4 border-t border-gray-100 pt-5">
                  <div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-gray-900">Customer account details</h3><button onClick={() => setEditingCustomer(v => !v)} className="rounded-lg border px-3 py-2 text-xs font-semibold">{editingCustomer ? 'Cancel edit' : 'Edit details'}</button></div>
                  {editingCustomer ? <div className="grid gap-3 sm:grid-cols-3">
                    {[['name','Full name'],['email','Email address'],['mobile','Mobile number']].map(([key,label]) => <label key={key} className="text-xs font-medium text-gray-500">{label}<input value={customerForm[key]} onChange={e => setCustomerForm(old => ({...old,[key]:e.target.value}))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900" /></label>)}
                    <div className="sm:col-span-3"><button disabled={savingCustomer} onClick={saveCustomerDetails} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{savingCustomer ? 'Saving...' : 'Save customer details'}</button></div>
                  </div> : null}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border p-3"><p className="text-xs font-semibold text-gray-500">Saved addresses ({supportDetails.addresses?.length || 0})</p>{(supportDetails.addresses || []).map((a,i)=><p key={a._id || i} className="mt-2 text-sm text-gray-700">{[a.address,a.city,a.state,a.postalCode,a.country].filter(Boolean).join(', ')} {a.isDefault ? '• Default' : ''}</p>)}</div>
                    <div className="rounded-xl border p-3"><p className="text-xs font-semibold text-gray-500">Support history</p><p className="mt-2 text-sm text-gray-700">Returns: {supportDetails.returns?.length || 0} · Refunds: {supportDetails.refunds?.length || 0} · Reviews: {supportDetails.reviews?.length || 0}</p>{(supportDetails.returns || []).slice(0,3).map(r=><p key={r._id} className="mt-1 text-xs text-gray-500">Return · {r.status} · {new Date(r.createdAt).toLocaleDateString('en-IN')}</p>)}{(supportDetails.refunds || []).slice(0,3).map(r=><p key={r._id} className="mt-1 text-xs text-gray-500">Refund · {r.status} · ₹{Number(r.amount || 0).toLocaleString('en-IN')}</p>)}</div>
                  </div>
                  <div className="rounded-xl border"><div className="border-b px-4 py-3"><h3 className="font-semibold text-gray-900">Order history ({supportDetails.orders?.length || 0})</h3></div>
                    {(supportDetails.orders || []).length ? <div className="max-h-64 overflow-auto">{supportDetails.orders.map(order=><div key={order._id} className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 last:border-0"><div><p className="text-sm font-semibold text-gray-900">#{String(order._id).slice(-8).toUpperCase()} · {order.orderItems?.length || 0} item(s)</p><p className="mt-1 text-xs text-gray-500">{new Date(order.createdAt).toLocaleString('en-IN')} · {order.paymentMethod} · {order.isPaid ? 'Paid' : 'Payment pending'}</p><p className="mt-1 text-xs text-gray-500">{(order.orderItems || []).map(item=>`${item.name} × ${item.quantity}`).join(', ')}</p></div><div className="text-right"><p className="font-semibold text-gray-900">₹{Number(order.totalPrice || 0).toLocaleString('en-IN')}</p><span className="text-xs font-semibold text-emerald-700">{order.orderStatus}</span></div></div>)}</div> : <p className="p-4 text-sm text-gray-500">No orders found for this customer.</p>}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-5">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Total Orders</p>
                  <p className="mt-2 text-xl font-bold text-gray-900">
                    {selectedCustomer.orders}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Total Spent</p>
                  <p className="mt-2 text-xl font-bold text-gray-900">
                    ₹{selectedCustomer.totalSpent.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button
                onClick={() => toggleCustomerStatus(selectedCustomer)}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                  selectedCustomer.status === 'Blocked'
                    ? 'border border-green-200 text-green-700 hover:bg-green-50'
                    : 'border border-red-200 text-red-700 hover:bg-red-50'
                }`}
              >
                {selectedCustomer.status === 'Blocked'
                  ? 'Unblock Customer'
                  : 'Block Customer'}
              </button>

              <button
                onClick={() => { setSelectedCustomer(null); setSupportDetails(null); setEditingCustomer(false); }}
                className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
