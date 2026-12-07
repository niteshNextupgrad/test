
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Monitor,
  Smartphone,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getAdminBanners,
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,
  getAdminCampaigns,
  uploadAdminImage,
} from '@/services/api';
const ITEMS_PER_PAGE = 5;

const emptyForm = {
  title: '',
  subtitle: '',
  image: '',
  placement: 'Homepage Hero',
  device: 'All Devices',
  startDate: '',
  endDate: '',
  status: 'Active',
  link: '',
  campaignId: '',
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
    Scheduled: 'bg-orange-50 text-orange-700',
    Inactive: 'bg-gray-100 text-gray-600',
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || 'bg-gray-100 text-gray-600'
        }`}
    >
      {status}
    </span>
  );
}

export default function BannersPage() {
  const [banners, setBanners] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [editingBanner, setEditingBanner] = useState(null);
  const [form, setForm] = useState(emptyForm);


  const [uploading, setUploading] = useState(false);

  const mapBanner = (item) => ({ ...item, campaignId: item.campaignId?._id || item.campaignId || '', id: item._id, startDate: item.startDate ? new Date(item.startDate).toISOString().slice(0, 10) : '', endDate: item.endDate ? new Date(item.endDate).toISOString().slice(0, 10) : '' });
  const loadBanners = async () => {
    setLoading(true);
    try { const [response, campaignResponse] = await Promise.all([getAdminBanners(), getAdminCampaigns()]); if (!response?.success) throw new Error(response?.message || 'Unable to load banners'); setBanners(Array.isArray(response.data) ? response.data.map(mapBanner) : []); setCampaigns(campaignResponse?.success && Array.isArray(campaignResponse.data) ? campaignResponse.data : []); }
    catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load banners'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadBanners(); }, []);

  const stats = [
    {
      title: 'Total Banners',
      value: banners.length,
      icon: Image,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      title: 'Active Banners',
      value: banners.filter((item) => item.status === 'Active').length,
      icon: Monitor,
      color: 'bg-green-50 text-green-600',
    },
    {
      title: 'Scheduled',
      value: banners.filter((item) => item.status === 'Scheduled').length,
      icon: CalendarDays,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      title: 'Inactive',
      value: banners.filter((item) => item.status === 'Inactive').length,
      icon: ImagePlus,
      color: 'bg-gray-100 text-gray-600',
    },
  ];

  const filteredBanners = useMemo(() => {
    return banners.filter((banner) => {
      const matchesSearch =
        banner.title.toLowerCase().includes(search.toLowerCase()) ||
        banner.placement.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === 'All' || banner.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [banners, search, statusFilter]);

  const totalPages = Math.ceil(filteredBanners.length / ITEMS_PER_PAGE);

  const paginatedBanners = filteredBanners.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const openAddModal = () => {
    setEditingBanner(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (banner) => {
    setEditingBanner(banner);
    setForm({ ...banner });
    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.image.trim() || !form.startDate || !form.endDate || !form.link.trim()) { toast.error('Please fill in all required fields'); return; }
    if (form.endDate < form.startDate) { toast.error('End date cannot be before start date'); return; }
    try { new URL(form.image); if (!form.link.startsWith('/')) new URL(form.link); } catch { toast.error('Enter a valid image URL and an internal path or valid destination URL'); return; }
    const bannerData = { ...form, title: form.title.trim(), subtitle: form.subtitle.trim(), image: form.image.trim(), link: form.link.trim() };
    setSaving(true);
    try {
      const response = editingBanner
        ? await updateAdminBanner(editingBanner._id || editingBanner.id, bannerData)
        : await createAdminBanner(bannerData);
      if (!response?.success) throw new Error(response?.message || 'Unable to save banner');
      toast.success(response.message || 'Banner saved successfully');
      setCurrentPage(1); setShowModal(false); setEditingBanner(null); setForm(emptyForm); await loadBanners();
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Banner could not be saved'); }
    finally { setSaving(false); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, WEBP and GIF images are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must not exceed 5 MB.');
      e.target.value = '';
      return;
    }

    setUploading(true);

    try {
      const response = await uploadAdminImage(file, 'banners');

      if (!response?.success || !response?.data?.url) {
        throw new Error(response?.message || 'Image upload failed.');
      }

      setForm((previous) => ({
        ...previous,
        image: response.data.url,
      }));

      toast.success('Banner image uploaded successfully.');
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
        error.message ||
        'Unable to upload banner image.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };
  const toggleStatus = async (banner) => {
    const nextStatus = banner.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const response = await updateAdminBanner(banner._id || banner.id, { status: nextStatus });
      if (!response?.success) throw new Error(response?.message || 'Unable to update banner');
      await loadBanners();
      if (selectedBanner?.id === banner.id) setSelectedBanner({ ...banner, status: nextStatus });
      toast.success(`Banner ${nextStatus.toLowerCase()}`);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update banner'); }
  };

  const deleteBanner = async (banner) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${banner.title}"?`);
    if (!confirmed) return;
    try {
      const response = await deleteAdminBanner(banner._id || banner.id);
      if (!response?.success) throw new Error(response?.message || 'Unable to delete banner');
      setBanners((previous) => previous.filter((item) => item.id !== banner.id));
      setSelectedBanner(null); setCurrentPage(1); toast.success('Banner deleted successfully');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to delete banner'); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Banners
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage homepage banners and promotional images saved in your database.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
        >
          <Plus size={18} />
          Add Banner
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Banner Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              All Banners
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your store promotional banners.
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
                placeholder="Search banners..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-gray-400 sm:w-60"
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
              <option value="Scheduled">Scheduled</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1100px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wide text-gray-500">
                <th className="px-5 py-4 font-semibold">Banner</th>
                <th className="px-5 py-4 font-semibold">Placement</th>
                <th className="px-5 py-4 font-semibold">Device</th>
                <th className="px-5 py-4 font-semibold">Start Date</th>
                <th className="px-5 py-4 font-semibold">End Date</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {paginatedBanners.map((banner) => (
                <tr key={banner.id} className="transition hover:bg-gray-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={banner.image}
                        alt={banner.title}
                        className="h-12 w-20 rounded-lg border border-gray-100 object-cover"
                      />
                      <div>
                        <p className="font-semibold text-gray-900">
                          {banner.title}
                        </p>
                        <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500">
                          {banner.subtitle || 'No subtitle'}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">
                    {banner.placement}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">
                    {banner.device}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">
                    {formatDate(banner.startDate)}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">
                    {formatDate(banner.endDate)}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={banner.status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setSelectedBanner(banner)}
                        title="View"
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        onClick={() => openEditModal(banner)}
                        title="Edit"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => deleteBanner(banner)}
                        title="Delete"
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {paginatedBanners.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <Image size={35} className="mx-auto text-gray-300" />
                    <p className="mt-3 font-medium text-gray-700">
                      No banners found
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
          {paginatedBanners.map((banner) => (
            <div key={banner.id} className="space-y-3 p-4">
              <div className="flex gap-3">
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="h-20 w-28 rounded-lg object-cover"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-gray-900">
                    {banner.title}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {banner.placement}
                  </p>
                  <div className="mt-2">
                    <StatusBadge status={banner.status} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-400">Device</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {banner.device}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Duration</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {formatDate(banner.startDate)} - {formatDate(banner.endDate)}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  onClick={() => setSelectedBanner(banner)}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <Eye size={17} />
                </button>

                <button
                  onClick={() => openEditModal(banner)}
                  className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                >
                  <Pencil size={17} />
                </button>

                <button
                  onClick={() => deleteBanner(banner)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}

          {paginatedBanners.length === 0 && (
            <div className="p-10 text-center text-sm text-gray-500">
              No banners found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            {filteredBanners.length === 0
              ? 0
              : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' '}to{' '}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredBanners.length)}
            {' '}of {filteredBanners.length} banners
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

      {/* Add / Edit Banner Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingBanner ? 'Edit Banner' : 'Create Banner'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Configure your promotional banner.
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
                    Banner Title *
                  </label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Enter banner title"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Subtitle
                  </label>
                  <input
                    name="subtitle"
                    value={form.subtitle}
                    onChange={handleChange}
                    placeholder="Enter banner subtitle"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-gray-800">
                    Banner Image *
                  </label>

                  <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 space-y-4">

                    {/* Device upload */}
                    <div>
                      <label className="mb-2 block text-xs font-medium text-gray-600">
                        Upload from your device
                      </label>

                      <label className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-7 text-center transition hover:border-emerald-500 hover:bg-emerald-50/40 ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
                        <ImagePlus size={28} className="mb-2 text-emerald-600" />

                        <span className="text-sm font-semibold text-gray-800">
                          {uploading ? 'Uploading image...' : 'Choose banner image'}
                        </span>

                        <span className="mt-1 text-xs text-gray-400">
                          JPG, PNG, WEBP or GIF · Maximum 5 MB
                        </span>

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleImageUpload}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-gray-200" />
                      <span className="text-xs font-medium text-gray-400">OR</span>
                      <div className="h-px flex-1 bg-gray-200" />
                    </div>

                    {/* Manual URL */}
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-gray-600">
                        Enter image URL
                      </label>

                      <input
                        type="url"
                        name="image"
                        value={form.image}
                        onChange={handleChange}
                        placeholder="https://example.com/banner.jpg"
                        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      />
                    </div>

                    {/* Image preview */}
                    {form.image && (
                      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                        <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2">
                          <span className="text-xs font-semibold text-gray-600">
                            Image Preview
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setForm((previous) => ({
                                ...previous,
                                image: '',
                              }))
                            }
                            className="text-xs font-semibold text-red-500 hover:text-red-700"
                          >
                            Remove image
                          </button>
                        </div>

                        <img
                          src={form.image}
                          alt="Banner preview"
                          className="h-44 w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}

                    {uploading && (
                      <p className="text-xs font-medium text-emerald-600">
                        Please wait while your image is being uploaded...
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Placement *
                  </label>
                  <select
                    name="placement"
                    value={form.placement}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="Homepage Hero">Homepage Hero</option>
                    <option value="Homepage Secondary">Homepage Secondary</option>
                    <option value="Promotional Banner">Promotional Banner</option>
                    <option value="Category Banner">Category Banner</option>
                    <option value="Mobile Banner">Mobile Banner</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Device
                  </label>
                  <select
                    name="device"
                    value={form.device}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="All Devices">All Devices</option>
                    <option value="Desktop">Desktop</option>
                    <option value="Mobile">Mobile</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Destination Link *
                  </label>
                  <input
                    name="link"
                    value={form.link}
                    onChange={handleChange}
                    placeholder="/collections/winter"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Link to campaign (optional)</label>
                  <select name="campaignId" value={form.campaignId || ''} onChange={handleChange} className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500">
                    <option value="">No campaign tracking</option>
                    {campaigns.map((campaign) => <option key={campaign._id} value={campaign._id}>{campaign.name}</option>)}
                  </select>
                  <p className="mt-1 text-xs text-gray-500">Linked banner impressions and clicks update the campaign metrics on the homepage.</p>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Inactive">Inactive</option>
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
                  disabled={saving || uploading}
                  className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading
                    ? 'Uploading Image...'
                    : saving
                      ? 'Saving...'
                      : editingBanner
                        ? 'Update Banner'
                        : 'Create Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Banner Details Modal */}
      {selectedBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <h2 className="text-lg font-bold text-gray-900">
                Banner Details
              </h2>

              <button
                onClick={() => setSelectedBanner(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <img
                src={selectedBanner.image}
                alt={selectedBanner.title}
                className="h-48 w-full rounded-xl object-cover"
              />

              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  {selectedBanner.title}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedBanner.subtitle}
                </p>
                <div className="mt-3">
                  <StatusBadge status={selectedBanner.status} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Placement</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {selectedBanner.placement}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Device</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {selectedBanner.device}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Start Date</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatDate(selectedBanner.startDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">End Date</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatDate(selectedBanner.endDate)}
                  </p>
                </div>
              </div>

              <a
                href={selectedBanner.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                Visit Destination <ExternalLink size={15} />
              </a>

              <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row">
                <button
                  onClick={() => toggleStatus(selectedBanner)}
                  className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {selectedBanner.status === 'Active'
                    ? 'Deactivate'
                    : 'Activate'}
                </button>

                <button
                  onClick={() => {
                    openEditModal(selectedBanner);
                    setSelectedBanner(null);
                  }}
                  className="flex-1 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
                >
                  Edit Banner
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
