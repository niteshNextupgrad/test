
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Star,
  MessageSquare,
  CheckCircle,
  Clock,
  Eye,
  X,
  User,
  Package,
  CalendarDays,
  ThumbsUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAdminReviews, updateAdminReviewStatus } from '@/services/api';
import AdminDataTable from '@/components/admin/AdminDataTable';



const STATUS_STYLES = {
  Approved: 'bg-green-50 text-green-700',
  Pending: 'bg-orange-50 text-orange-700',
  Rejected: 'bg-red-50 text-red-700',
};

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState(null);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const response = await getAdminReviews();
      if (!response?.success) throw new Error(response?.message || 'Unable to load reviews');
      setReviews((response.data || []).map((item) => ({ ...item, id: item._id, customer: item.user?.name || 'Customer', email: item.user?.email || '', product: item.product?.name || 'Product unavailable', sellerReport: item.sellerReport || '', status: ({ APPROVED: 'Approved', REJECTED: 'Rejected', PENDING: 'Pending' })[item.moderationStatus] || 'Pending', date: item.createdAt, helpful: 0 })));
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load reviews'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadReviews(); }, []);

  const stats = useMemo(() => {
    const totalRating = reviews.reduce(
      (sum, review) => sum + review.rating,
      0
    );

    return {
      total: reviews.length,
      approved: reviews.filter((r) => r.status === 'Approved').length,
      pending: reviews.filter((r) => r.status === 'Pending').length,
      rejected: reviews.filter((r) => r.status === 'Rejected').length,
      averageRating: reviews.length
        ? (totalRating / reviews.length).toFixed(1)
        : '0.0',
    };
  }, [reviews]);


  const updateReviewStatus = async (review, status) => {
    try {
      const backendStatus = status.toUpperCase();
      const response = await updateAdminReviewStatus(review._id || review.id, backendStatus);
      if (!response?.success) throw new Error(response?.message || 'Unable to update review');
      setReviews((previous) => previous.map((item) => item.id === review.id ? { ...item, status } : item));
      setSelectedReview((previous) => previous?.id === review.id ? { ...previous, status } : previous);
      toast.success(`Review ${status.toLowerCase()} successfully`);
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update review'); }
  };

  const StatCard = ({ title, value, icon: Icon, color }) => (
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

  const StatusBadge = ({ status }) => (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLES[status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      {status}
    </span>
  );

  const RatingStars = ({ rating }) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((number) => (
        <Star
          key={number}
          size={15}
          className={
            number <= rating
              ? 'fill-yellow-400 text-yellow-400'
              : 'text-gray-200'
          }
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reviews</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage customer feedback and product ratings
        </p>
      </div>

      {loading && <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">Loading reviews from the database...</p>}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Reviews"
          value={stats.total}
          icon={MessageSquare}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Average Rating"
          value={`${stats.averageRating} / 5`}
          icon={Star}
          color="bg-yellow-50 text-yellow-600"
        />
        <StatCard
          title="Approved Reviews"
          value={stats.approved}
          icon={CheckCircle}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Pending Reviews"
          value={stats.pending}
          icon={Clock}
          color="bg-orange-50 text-orange-600"
        />
      </div>

      <AdminDataTable
        data={reviews}
        loading={loading}
        rowKey="_id"
        searchPlaceholder="Search customer, product or review text..."
        emptyMessage="No reviews match the selected filters."
        filters={[
          { key: 'status', label: 'Status', options: ['Approved', 'Pending', 'Rejected'].map((value) => ({ value, label: value })) },
          { key: 'rating', label: 'Rating', options: [5, 4, 3, 2, 1].map((value) => ({ value: String(value), label: `${value} stars` })), value: (item) => String(item.rating) },
        ]}
        columns={[
          { key: 'customer', label: 'Customer', value: (item) => `${item.customer || ''} ${item.email || ''}` },
          { key: 'product', label: 'Product' },
          { key: 'title', label: 'Review', value: (item) => `${item.title || ''} ${item.comment || ''}`, render: (item) => <div className="min-w-[180px]"><p className="font-semibold text-slate-900">{item.title || 'No title'}</p><p className="mt-1 max-w-[240px] truncate text-xs text-slate-500">{item.comment || 'No comment'}</p></div> },
          { key: 'rating', label: 'Rating', value: (item) => Number(item.rating || 0), render: (item) => <span className="inline-flex items-center gap-1 font-semibold text-slate-700"><Star size={14} className="fill-amber-400 text-amber-400" />{Number(item.rating || 0).toFixed(1)}</span> },
          { key: 'sellerReport', label: 'Seller report', value: (item) => item.sellerReport || '', render: (item) => item.sellerReport ? <span className="text-xs font-medium text-rose-700">Reported: {item.sellerReport}</span> : <span className="text-xs text-slate-400">—</span> },
          { key: 'status', label: 'Status', render: (item) => <StatusBadge status={item.status} /> },
          { key: 'date', label: 'Submitted', value: (item) => item.date ? new Date(item.date).getTime() : 0, render: (item) => item.date ? new Date(item.date).toLocaleDateString('en-IN') : '—' },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <button onClick={() => setSelectedReview(item)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Eye size={14}/>View</button> },
        ]}
      />

      {/* Review Details Modal */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Review Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedReview.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedReview(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-500">Review Status</span>
              <StatusBadge status={selectedReview.status} />
            </div>

            <div className="mt-5 space-y-5">
              <div className="flex items-start gap-3">
                <User size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedReview.customer}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedReview.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Package size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Product</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedReview.product}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500">Rating</p>
                <div className="mt-2">
                  <RatingStars rating={selectedReview.rating} />
                </div>
              </div>

              {selectedReview.sellerReport && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3"><p className="text-xs font-bold text-rose-700">Seller reported this review</p><p className="mt-1 text-sm text-rose-900">{selectedReview.sellerReport}</p></div>}

              <div>
                <p className="text-xs text-gray-500">Review Title</p>
                <p className="mt-1 font-semibold text-gray-900">
                  {selectedReview.title}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Customer Feedback</p>
                <p className="mt-2 rounded-xl bg-gray-50 p-4 text-sm leading-6 text-gray-700">
                  {selectedReview.comment}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <CalendarDays size={16} />
                  {selectedReview.date}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <ThumbsUp size={16} />
                  {selectedReview.helpful} helpful votes
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <div className="flex gap-2">
                {selectedReview.status !== 'Approved' && (
                  <button
                    onClick={() =>
                      updateReviewStatus(selectedReview, 'Approved')
                    }
                    className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                  >
                    Approve
                  </button>
                )}

                {selectedReview.status !== 'Rejected' && (
                  <button
                    onClick={() =>
                      updateReviewStatus(selectedReview, 'Rejected')
                    }
                    className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </button>
                )}
              </div>

              <button
                onClick={() => setSelectedReview(null)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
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
