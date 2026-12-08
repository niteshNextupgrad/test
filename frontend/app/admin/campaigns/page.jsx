
'use client';

import { useEffect, useState } from 'react';
import {
  Megaphone,
  Plus,
  Eye,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Target,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import AdminDataTable from '@/components/admin/AdminDataTable';
import { getAdminCampaigns, createAdminCampaign, updateAdminCampaign, deleteAdminCampaign } from '@/services/api';


const emptyForm = {
  name: '',
  description: '',
  type: 'Promotional',
  budget: '',
  spend: '0',
  startDate: '',
  endDate: '',
  targetAudience: 'All Customers',
  status: 'Scheduled',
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
    Completed: 'bg-blue-50 text-blue-700',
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

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const mapCampaign = (item) => ({ ...item, id: item._id, startDate: item.startDate ? new Date(item.startDate).toISOString().slice(0, 10) : '', endDate: item.endDate ? new Date(item.endDate).toISOString().slice(0, 10) : '' });
  const loadCampaigns = async () => {
    setLoading(true);
    try { const response = await getAdminCampaigns(); if (!response?.success) throw new Error(response?.message || 'Unable to load campaigns'); setCampaigns(Array.isArray(response.data) ? response.data.map(mapCampaign) : []); }
    catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load campaigns'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadCampaigns(); }, []);

  const stats = [
    {
      title: 'Total Campaigns',
      value: campaigns.length,
      icon: Megaphone,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      title: 'Active Campaigns',
      value: campaigns.filter((item) => item.status === 'Active').length,
      icon: TrendingUp,
      color: 'bg-green-50 text-green-600',
    },
    {
      title: 'Scheduled',
      value: campaigns.filter((item) => item.status === 'Scheduled').length,
      icon: CalendarDays,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      title: 'Completed',
      value: campaigns.filter((item) => item.status === 'Completed').length,
      icon: Target,
      color: 'bg-blue-50 text-blue-600',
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

  const formatCurrency = (amount) =>
    `₹${Number(amount).toLocaleString('en-IN')}`;

  const openAddModal = () => {
    setEditingCampaign(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (campaign) => {
    setEditingCampaign(campaign);
    setForm({
      ...campaign,
      budget: String(campaign.budget),
      spend: String(campaign.spend || 0),
    });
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
    if (!form.name.trim() || !form.description.trim() || !form.budget || !form.startDate || !form.endDate) { toast.error('Please fill in all required fields'); return; }
    if (Number(form.budget) <= 0) { toast.error('Budget must be greater than zero'); return; }
    if (form.endDate < form.startDate) { toast.error('End date cannot be before start date'); return; }
    const campaignData = { ...form, name: form.name.trim(), description: form.description.trim(), budget: Number(form.budget), spend: Number(form.spend || 0) };
    setSaving(true);
    try {
      const response = editingCampaign
        ? await updateAdminCampaign(editingCampaign._id || editingCampaign.id, campaignData)
        : await createAdminCampaign(campaignData);
      if (!response?.success) throw new Error(response?.message || 'Unable to save campaign');
      toast.success(response.message || 'Campaign saved successfully');
      setShowModal(false); setEditingCampaign(null); setForm(emptyForm); await loadCampaigns();
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Campaign could not be saved'); }
    finally { setSaving(false); }
  };

  const toggleStatus = async (campaign) => {
    if (campaign.status === 'Completed') { toast.error('Completed campaigns cannot be activated'); return; }
    const nextStatus = campaign.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const response = await updateAdminCampaign(campaign._id || campaign.id, { status: nextStatus });
      if (!response?.success) throw new Error(response?.message || 'Unable to update campaign');
      await loadCampaigns();
      if (selectedCampaign?.id === campaign.id) setSelectedCampaign({ ...campaign, status: nextStatus });
      toast.success(`Campaign ${nextStatus.toLowerCase()}`);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update campaign'); }
  };

  const deleteCampaign = async (campaign) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${campaign.name}"?`);
    if (!confirmed) return;
    try {
      const response = await deleteAdminCampaign(campaign._id || campaign.id);
      if (!response?.success) throw new Error(response?.message || 'Unable to delete campaign');
      setCampaigns((previous) => previous.filter((item) => item.id !== campaign.id));
      setSelectedCampaign(null); toast.success('Campaign deleted successfully');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to delete campaign'); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Campaigns
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage campaigns saved in your database.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
        >
          <Plus size={18} />
          Create Campaign
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {loading && <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">Loading campaigns from the server...</p>}

      <AdminDataTable
        data={campaigns}
        loading={loading}
        rowKey="_id"
        searchPlaceholder="Search campaign name or description..."
        emptyMessage="No campaigns match the selected filters."
        filters={[
          { key: 'status', label: 'Status', options: ['Active', 'Scheduled', 'Completed', 'Inactive'].map((value) => ({ value, label: value })) },
          { key: 'type', label: 'Type', options: ['Seasonal', 'Acquisition', 'Retention', 'Promotional', 'Brand Awareness'].map((value) => ({ value, label: value })) },
        ]}
        columns={[
          { key: 'name', label: 'Campaign', value: (item) => `${item.name || ''} ${item.description || ''}`, render: (item) => <div><p className="font-semibold text-slate-900">{item.name}</p><p className="mt-1 max-w-[240px] truncate text-xs text-slate-500">{item.description}</p></div> },
          { key: 'type', label: 'Type' },
          { key: 'budget', label: 'Budget', value: (item) => Number(item.budget || 0), render: (item) => <span className="font-semibold">{formatCurrency(item.budget)}</span> },
          { key: 'spend', label: 'Spend', value: (item) => Number(item.spend || 0), render: (item) => formatCurrency(item.spend || 0) },
          { key: 'revenue', label: 'Attributed revenue', value: (item) => Number(item.revenue || 0), render: (item) => formatCurrency(item.revenue || 0) },
          { key: 'impressions', label: 'Impressions', value: (item) => Number(item.impressions || 0) },
          { key: 'clicks', label: 'Clicks', value: (item) => Number(item.clicks || 0) },
          { key: 'conversions', label: 'Conversions', value: (item) => Number(item.conversions || 0) },
          { key: 'startDate', label: 'Duration', value: (item) => item.startDate ? new Date(item.startDate).getTime() : 0, render: (item) => <span className="whitespace-nowrap text-xs text-slate-600">{formatDate(item.startDate)} – {formatDate(item.endDate)}</span> },
          { key: 'status', label: 'Status', render: (item) => <StatusBadge status={item.status} /> },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <div className="flex items-center gap-1"><button onClick={() => setSelectedCampaign(item)} title="View campaign" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Eye size={16} /></button><button onClick={() => openEditModal(item)} title="Edit campaign" className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"><Pencil size={16} /></button><button onClick={() => deleteCampaign(item)} title="Delete campaign" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16} /></button></div> },
        ]}
      />

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingCampaign ? 'Edit Campaign' : 'Create Campaign'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add your campaign details.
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
                    Campaign Name *
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter campaign name"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Description *
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe your campaign"
                    rows={3}
                    required
                    className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Campaign Type *
                  </label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="Promotional">Promotional</option>
                    <option value="Seasonal">Seasonal</option>
                    <option value="Acquisition">Acquisition</option>
                    <option value="Retention">Retention</option>
                    <option value="Brand Awareness">Brand Awareness</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Budget (₹) *
                  </label>
                  <input
                    type="number"
                    name="budget"
                    value={form.budget}
                    onChange={handleChange}
                    min="1"
                    placeholder="Enter budget"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Actual spend (₹)</label>
                  <input type="number" name="spend" value={form.spend || 0} onChange={handleChange} min="0" step="0.01" placeholder="0" className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"/>
                  <p className="mt-1 text-xs text-gray-500">Enter actual spend from your marketing channel. It is not fetched from an ad network.</p>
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
                    Target Audience
                  </label>
                  <select
                    name="targetAudience"
                    value={form.targetAudience}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-500"
                  >
                    <option value="All Customers">All Customers</option>
                    <option value="New Customers">New Customers</option>
                    <option value="Existing Customers">Existing Customers</option>
                  </select>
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
                    <option value="Scheduled">Scheduled</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Completed">Completed</option>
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
                  {saving ? 'Saving...' : editingCampaign ? 'Update Campaign' : 'Create Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Campaign Details Modal */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <h2 className="text-lg font-bold text-gray-900">
                Campaign Details
              </h2>

              <button
                onClick={() => setSelectedCampaign(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="rounded-xl bg-purple-50 p-5">
                <Megaphone size={28} className="text-purple-600" />
                <h3 className="mt-3 text-xl font-bold text-gray-900">
                  {selectedCampaign.name}
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  {selectedCampaign.description}
                </p>
                <div className="mt-3">
                  <StatusBadge status={selectedCampaign.status} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Campaign Type</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {selectedCampaign.type}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Budget / actual spend</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatCurrency(selectedCampaign.budget)} / {formatCurrency(selectedCampaign.spend || 0)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Attributed revenue</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">{formatCurrency(selectedCampaign.revenue || 0)}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Target Audience</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {selectedCampaign.targetAudience}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Impressions</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {Number(selectedCampaign.impressions ?? selectedCampaign.reach ?? 0).toLocaleString('en-IN')}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Start Date</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatDate(selectedCampaign.startDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">End Date</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatDate(selectedCampaign.endDate)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row">
                <button
                  onClick={() => toggleStatus(selectedCampaign)}
                  disabled={selectedCampaign.status === 'Completed'}
                  className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {selectedCampaign.status === 'Active'
                    ? 'Deactivate'
                    : 'Activate'}
                </button>

                <button
                  onClick={() => {
                    openEditModal(selectedCampaign);
                    setSelectedCampaign(null);
                  }}
                  className="flex-1 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
                >
                  Edit Campaign
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
