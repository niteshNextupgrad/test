
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  TicketPercent,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Tag,
  Percent,
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAdminCoupons, createAdminCoupon, updateAdminCoupon, deleteAdminCoupon } from '@/services/api';

const ITEMS_PER_PAGE = 5;

const initialCoupons = [
  {
    id: 1,
    code: 'WELCOME20',
    description: 'Welcome discount for new customers',
    discountType: 'Percentage',
    discountValue: 20,
    minimumOrder: 999,
    usageLimit: 500,
    usedCount: 125,
    startDate: '2026-11-01',
    expiryDate: '2026-12-31',
    status: 'Active',
  },
  {
    id: 2,
    code: 'FLAT500',
    description: 'Flat discount on orders',
    discountType: 'Fixed',
    discountValue: 500,
    minimumOrder: 2999,
    usageLimit: 200,
    usedCount: 78,
    startDate: '2026-11-15',
    expiryDate: '2026-12-15',
    status: 'Active',
  },
  {
    id: 3,
    code: 'WINTER30',
    description: 'Winter season special offer',
    discountType: 'Percentage',
    discountValue: 30,
    minimumOrder: 1499,
    usageLimit: 300,
    usedCount: 0,
    startDate: '2026-12-10',
    expiryDate: '2027-01-10',
    status: 'Scheduled',
  },
  {
    id: 4,
    code: 'FESTIVE15',
    description: 'Festive season discount',
    discountType: 'Percentage',
    discountValue: 15,
    minimumOrder: 799,
    usageLimit: 400,
    usedCount: 400,
    startDate: '2026-10-01',
    expiryDate: '2026-11-15',
    status: 'Expired',
  },
  {
    id: 5,
    code: 'SAVE200',
    description: 'Flat discount for selected products',
    discountType: 'Fixed',
    discountValue: 200,
    minimumOrder: 999,
    usageLimit: 100,
    usedCount: 45,
    startDate: '2026-11-20',
    expiryDate: '2026-12-20',
    status: 'Active',
  },
  {
    id: 6,
    code: 'MEGA40',
    description: 'Special mega sale discount',
    discountType: 'Percentage',
    discountValue: 40,
    minimumOrder: 4999,
    usageLimit: 150,
    usedCount: 12,
    startDate: '2026-10-01',
    expiryDate: '2026-10-31',
    status: 'Expired',
  },
  {
    id: 7,
    code: 'NEWYEAR25',
    description: 'New year special discount',
    discountType: 'Percentage',
    discountValue: 25,
    minimumOrder: 1999,
    usageLimit: 250,
    usedCount: 0,
    startDate: '2026-12-25',
    expiryDate: '2027-01-15',
    status: 'Scheduled',
  },
];

const emptyForm = {
  code: '',
  description: '',
  discountType: 'Percentage',
  discountValue: '',
  minimumOrder: '',
  usageLimit: '',
  startDate: '',
  expiryDate: '',
  status: 'Active',
};

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">
            {value}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Active: 'bg-green-50 text-green-700',
    Expired: 'bg-red-50 text-red-700',
    Scheduled: 'bg-orange-50 text-orange-700',
    Inactive: 'bg-gray-100 text-gray-600',
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      {status}
    </span>
  );
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const mapCoupon = (item) => {
    const startDate = item.startsAt ? new Date(item.startsAt).toISOString().slice(0, 10) : '';
    const expiryDate = item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 10) : '';
    const now = new Date();
    const status = !item.isActive ? 'Inactive' : new Date(item.startsAt) > now ? 'Scheduled' : new Date(item.expiresAt) < now ? 'Expired' : 'Active';
    return { ...item, id: item._id, description: item.description || item.name, discountType: item.discountType === 'percentage' ? 'Percentage' : 'Fixed', minimumOrder: item.minOrderPrice || 0, usedCount: item.usedBy?.length || 0, startDate, expiryDate, status };
  };

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const response = await getAdminCoupons();
      if (!response?.success) throw new Error(response?.message || 'Unable to load coupons');
      setCoupons(Array.isArray(response.data) ? response.data.map(mapCoupon) : []);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load coupons'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadCoupons(); }, []);

  const stats = [
    {
      title: 'Total Coupons',
      value: coupons.length,
      icon: TicketPercent,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      title: 'Active Coupons',
      value: coupons.filter((c) => c.status === 'Active').length,
      icon: Tag,
      color: 'bg-green-50 text-green-600',
    },
    {
      title: 'Expired Coupons',
      value: coupons.filter((c) => c.status === 'Expired').length,
      icon: CalendarDays,
      color: 'bg-red-50 text-red-600',
    },
    {
      title: 'Scheduled Coupons',
      value: coupons.filter((c) => c.status === 'Scheduled').length,
      icon: Percent,
      color: 'bg-orange-50 text-orange-600',
    },
  ];

  const filteredCoupons = useMemo(() => {
    return coupons.filter((coupon) => {
      const matchesSearch =
        coupon.code.toLowerCase().includes(search.toLowerCase()) ||
        coupon.description.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === 'All' || coupon.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [coupons, search, statusFilter]);

  const totalPages = Math.ceil(filteredCoupons.length / ITEMS_PER_PAGE);

  const paginatedCoupons = filteredCoupons.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const openAddModal = () => {
    setEditingCoupon(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setForm({
      ...coupon,
      discountValue: String(coupon.discountValue),
      minimumOrder: String(coupon.minimumOrder),
      usageLimit: String(coupon.usageLimit),
    });
    setShowModal(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.description.trim() || !form.discountValue || form.minimumOrder === '' || !form.usageLimit || !form.startDate || !form.expiryDate) {
      toast.error('Please fill in all required fields'); return;
    }
    if (Number(form.discountValue) <= 0 || (form.discountType === 'Percentage' && Number(form.discountValue) > 100)) {
      toast.error('Enter a valid discount value (percentage cannot exceed 100)'); return;
    }
    if (Number(form.minimumOrder) < 0 || Number(form.usageLimit) <= 0 || !Number.isInteger(Number(form.usageLimit))) {
      toast.error('Enter a valid minimum order and whole-number usage limit'); return;
    }
    if (form.expiryDate < form.startDate) { toast.error('Expiry date cannot be before start date'); return; }
    const payload = {
      code: form.code.trim().toUpperCase(), name: form.description.trim(), description: form.description.trim(),
      discountType: form.discountType.toLowerCase(), discountValue: Number(form.discountValue),
      minOrderPrice: Number(form.minimumOrder), usageLimit: Number(form.usageLimit),
      startsAt: form.startDate, expiresAt: form.expiryDate, isActive: form.status !== 'Inactive',
    };
    setSaving(true);
    try {
      const response = editingCoupon
        ? await updateAdminCoupon(editingCoupon._id || editingCoupon.id, payload)
        : await createAdminCoupon(payload);
      if (!response?.success) throw new Error(response?.message || 'Unable to save coupon');
      toast.success(response.message || 'Coupon saved successfully');
      setCurrentPage(1); setShowModal(false); setEditingCoupon(null); setForm(emptyForm);
      await loadCoupons();
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Coupon could not be saved'); }
    finally { setSaving(false); }
  };

  const toggleStatus = async (coupon) => {
    const nextStatus = coupon.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const response = await updateAdminCoupon(coupon._id || coupon.id, { isActive: nextStatus === 'Active' });
      if (!response?.success) throw new Error(response?.message || 'Unable to update coupon');
      await loadCoupons();
      if (selectedCoupon?.id === coupon.id) setSelectedCoupon({ ...coupon, status: nextStatus });
      toast.success(`Coupon ${nextStatus.toLowerCase()}`);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update coupon'); }
  };

  const deleteCoupon = async (coupon) => {
    const confirmed = window.confirm(`Are you sure you want to delete ${coupon.code}?`);
    if (!confirmed) return;
    try {
      const response = await deleteAdminCoupon(coupon._id || coupon.id);
      if (!response?.success) throw new Error(response?.message || 'Unable to delete coupon');
      setCoupons((previous) => previous.filter((item) => item.id !== coupon.id));
      setSelectedCoupon(null); setCurrentPage(1); toast.success('Coupon deleted successfully');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to delete coupon'); }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Coupon code copied');
    } catch {
      toast.error('Unable to copy coupon code');
    }
  };

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Coupons
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage discount coupons for your store.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700"
        >
          <Plus size={18} />
          Add Coupon
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Coupon Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              All Coupons
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage all your promotional codes.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search coupons..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-gray-400 sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Expired">Expired</option>
              <option value="Scheduled">Scheduled</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wide text-gray-500">
                <th className="px-5 py-4 font-semibold">Coupon</th>
                <th className="px-5 py-4 font-semibold">Discount</th>
                <th className="px-5 py-4 font-semibold">Minimum Order</th>
                <th className="px-5 py-4 font-semibold">Usage</th>
                <th className="px-5 py-4 font-semibold">Expiry Date</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {paginatedCoupons.map((coupon) => (
                <tr key={coupon.id} className="transition hover:bg-gray-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
                        <TicketPercent size={19} />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {coupon.code}
                        </p>
                        <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500">
                          {coupon.description}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-sm font-medium text-gray-800">
                    {coupon.discountType === 'Percentage'
                      ? `${coupon.discountValue}%`
                      : `₹${coupon.discountValue}`}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">
                    ₹{coupon.minimumOrder.toLocaleString('en-IN')}
                  </td>

                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-gray-800">
                      {coupon.usedCount} / {coupon.usageLimit}
                    </p>
                    <div className="mt-2 h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-gray-800"
                        style={{
                          width: `${Math.min(
                            (coupon.usedCount / coupon.usageLimit) * 100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">
                    {formatDate(coupon.expiryDate)}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={coupon.status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setSelectedCoupon(coupon)}
                        title="View"
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        onClick={() => openEditModal(coupon)}
                        title="Edit"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => deleteCoupon(coupon)}
                        title="Delete"
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {paginatedCoupons.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <TicketPercent
                      size={35}
                      className="mx-auto text-gray-300"
                    />
                    <p className="mt-3 font-medium text-gray-700">
                      No coupons found
                    </p>
                    <p className="mt-1 text-sm text-gray-400">
                      Try changing your search or filter.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-gray-100 md:hidden">
          {paginatedCoupons.map((coupon) => (
            <div key={coupon.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
                    <TicketPercent size={20} />
                  </div>

                  <div>
                    <p className="font-semibold text-gray-900">
                      {coupon.code}
                    </p>
                    <p className="text-xs text-gray-500">
                      {coupon.description}
                    </p>
                  </div>
                </div>

                <StatusBadge status={coupon.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-400">Discount</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {coupon.discountType === 'Percentage'
                      ? `${coupon.discountValue}%`
                      : `₹${coupon.discountValue}`}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Minimum Order</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    ₹{coupon.minimumOrder.toLocaleString('en-IN')}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Usage</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {coupon.usedCount} / {coupon.usageLimit}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Expiry</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDate(coupon.expiryDate)}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  onClick={() => setSelectedCoupon(coupon)}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <Eye size={17} />
                </button>

                <button
                  onClick={() => openEditModal(coupon)}
                  className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                >
                  <Pencil size={17} />
                </button>

                <button
                  onClick={() => deleteCoupon(coupon)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}

          {paginatedCoupons.length === 0 && (
            <div className="p-10 text-center text-sm text-gray-500">
              No coupons found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            {filteredCoupons.length === 0
              ? 0
              : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' '}to{' '}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredCoupons.length)}
            {' '}of {filteredCoupons.length} coupons
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="text-sm text-gray-600">
              Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
            </span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the coupon information below.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Coupon Code *
                  </label>
                  <input
                    name="code"
                    value={form.code}
                    onChange={handleFormChange}
                    placeholder="e.g. SUMMER20"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm uppercase outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Description *
                  </label>
                  <input
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Enter coupon description"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Discount Type *
                  </label>
                  <select
                    name="discountType"
                    value={form.discountType}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="Percentage">Percentage (%)</option>
                    <option value="Fixed">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Discount Value *
                  </label>
                  <input
                    type="number"
                    name="discountValue"
                    min="1"
                    value={form.discountValue}
                    onChange={handleFormChange}
                    placeholder="Enter discount"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Minimum Order Amount (₹) *
                  </label>
                  <input
                    type="number"
                    name="minimumOrder"
                    min="0"
                    value={form.minimumOrder}
                    onChange={handleFormChange}
                    placeholder="Minimum order"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Usage Limit *
                  </label>
                  <input
                    type="number"
                    name="usageLimit"
                    min="1"
                    value={form.usageLimit}
                    onChange={handleFormChange}
                    placeholder="Maximum usage"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    min={form.startDate || undefined}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
                >
                  {saving ? 'Saving...' : editingCoupon ? 'Update Coupon' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coupon Details Modal */}
      {selectedCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <h2 className="text-lg font-bold text-gray-900">
                Coupon Details
              </h2>

              <button
                onClick={() => setSelectedCoupon(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="rounded-xl border border-dashed border-purple-200 bg-purple-50 p-5 text-center">
                <TicketPercent
                  size={30}
                  className="mx-auto text-purple-600"
                />

                <p className="mt-3 text-xs font-medium uppercase tracking-wider text-purple-600">
                  Coupon Code
                </p>

                <div className="mt-1 flex items-center justify-center gap-2">
                  <h3 className="text-2xl font-bold tracking-wider text-gray-900">
                    {selectedCoupon.code}
                  </h3>

                  <button
                    onClick={() => copyCode(selectedCoupon.code)}
                    className="rounded-md p-1.5 text-purple-600 hover:bg-purple-100"
                    title="Copy code"
                  >
                    <Copy size={17} />
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-400">Description</p>
                <p className="mt-1 text-sm font-medium text-gray-800">
                  {selectedCoupon.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Discount</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {selectedCoupon.discountType === 'Percentage'
                      ? `${selectedCoupon.discountValue}%`
                      : `₹${selectedCoupon.discountValue}`}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Minimum Order</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    ₹{selectedCoupon.minimumOrder.toLocaleString('en-IN')}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Usage</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {selectedCoupon.usedCount} / {selectedCoupon.usageLimit}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Status</p>
                  <div className="mt-1">
                    <StatusBadge status={selectedCoupon.status} />
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Start Date</p>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {formatDate(selectedCoupon.startDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Expiry Date</p>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {formatDate(selectedCoupon.expiryDate)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row">
                <button
                  onClick={() => toggleStatus(selectedCoupon)}
                  className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {selectedCoupon.status === 'Active'
                    ? 'Deactivate'
                    : 'Activate'}
                </button>

                <button
                  onClick={() => {
                    openEditModal(selectedCoupon);
                    setSelectedCoupon(null);
                  }}
                  className="flex-1 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
                >
                  Edit Coupon
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
