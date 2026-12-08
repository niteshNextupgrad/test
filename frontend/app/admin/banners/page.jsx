
'use client';

import { useEffect, useState } from 'react';
import {
  Image,
  Plus,
  Eye,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Monitor,
  ExternalLink,
  ImagePlus,
} from 'lucide-react';
import { toast } from 'sonner';
import AdminDataTable from '@/components/admin/AdminDataTable';
import {
  getAdminBanners,
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,
  getAdminCampaigns,
  uploadAdminImage,
} from '@/services/api';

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
      setShowModal(false); setEditingBanner(null); setForm(emptyForm); await loadBanners();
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
      setSelectedBanner(null); toast.success('Banner deleted successfully');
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

      <AdminDataTable
        data={banners}
        loading={loading}
        rowKey="_id"
        searchPlaceholder="Search banner title or placement..."
        emptyMessage="No banners match the selected filters."
        filters={[
          { key: 'status', label: 'Status', options: ['Active', 'Scheduled', 'Inactive'].map((value) => ({ value, label: value })) },
          { key: 'placement', label: 'Placement', options: ['Homepage Hero', 'Homepage Secondary', 'Promotional Banner', 'Category Banner', 'Mobile Banner'].map((value) => ({ value, label: value })) },
          { key: 'device', label: 'Device', options: ['All Devices', 'Desktop', 'Mobile'].map((value) => ({ value, label: value })) },
        ]}
        columns={[
          { key: 'title', label: 'Banner', value: (item) => `${item.title || ''} ${item.subtitle || ''}`, render: (item) => <div className="flex min-w-[220px] items-center gap-3"><img src={item.image} alt={item.title} className="h-11 w-16 rounded-lg border border-slate-100 object-cover"/><div><p className="font-semibold text-slate-900">{item.title}</p><p className="mt-1 max-w-[180px] truncate text-xs text-slate-500">{item.subtitle || 'No subtitle'}</p></div></div> },
          { key: 'placement', label: 'Placement' },
          { key: 'device', label: 'Device' },
          { key: 'startDate', label: 'Start date', value: (item) => item.startDate ? new Date(item.startDate).getTime() : 0, render: (item) => formatDate(item.startDate) },
          { key: 'endDate', label: 'End date', value: (item) => item.endDate ? new Date(item.endDate).getTime() : 0, render: (item) => formatDate(item.endDate) },
          { key: 'status', label: 'Status', render: (item) => <StatusBadge status={item.status} /> },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <div className="flex items-center gap-1"><button onClick={() => setSelectedBanner(item)} title="Preview banner" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Eye size={16} /></button><button onClick={() => openEditModal(item)} title="Edit banner" className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"><Pencil size={16} /></button><button onClick={() => deleteBanner(item)} title="Delete banner" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16} /></button></div> },
        ]}
      />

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
