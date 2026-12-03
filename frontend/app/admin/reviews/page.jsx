
'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  Star,
  MessageSquare,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  User,
  Package,
  CalendarDays,
  ThumbsUp,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_REVIEWS = [
  {
    id: 'REV-1001',
    customer: 'Rahul Sharma',
    email: 'rahul@example.com',
    product: 'Premium Cotton T-Shirt',
    rating: 5,
    title: 'Excellent quality!',
    comment: 'The fabric is very comfortable and the fitting is perfect. Really happy with this purchase.',
    status: 'Approved',
    date: '2026-12-01',
    helpful: 12,
  },
  {
    id: 'REV-1002',
    customer: 'Priya Verma',
    email: 'priya@example.com',
    product: 'Wireless Bluetooth Headphones',
    rating: 4,
    title: 'Good product',
    comment: 'Sound quality is good and battery life is impressive. Packaging could be better.',
    status: 'Pending',
    date: '2026-11-30',
    helpful: 8,
  },
  {
    id: 'REV-1003',
    customer: 'Amit Kumar',
    email: 'amit@example.com',
    product: 'Smart Watch Series 5',
    rating: 2,
    title: 'Not as expected',
    comment: 'The watch looks good but the battery does not last as long as advertised.',
    status: 'Pending',
    date: '2026-11-29',
    helpful: 3,
  },
  {
    id: 'REV-1004',
    customer: 'Sneha Singh',
    email: 'sneha@example.com',
    product: 'Leather Casual Shoes',
    rating: 5,
    title: 'Worth the price',
    comment: 'Very comfortable shoes with great finishing. Would definitely recommend.',
    status: 'Approved',
    date: '2026-11-28',
    helpful: 15,
  },
  {
    id: 'REV-1005',
    customer: 'Vikas Gupta',
    email: 'vikas@example.com',
    product: 'Travel Backpack',
    rating: 1,
    title: 'Poor experience',
    comment: 'The zipper stopped working after a few days. Not satisfied with the quality.',
    status: 'Rejected',
    date: '2026-11-27',
    helpful: 1,
  },
  {
    id: 'REV-1006',
    customer: 'Neha Patel',
    email: 'neha@example.com',
    product: 'Ceramic Coffee Mug',
    rating: 4,
    title: 'Nice design',
    comment: 'Beautiful design and good quality. The size is also perfect for everyday use.',
    status: 'Approved',
    date: '2026-11-26',
    helpful: 6,
  },
  {
    id: 'REV-1007',
    customer: 'Rohan Mehta',
    email: 'rohan@example.com',
    product: 'Running Sports Shoes',
    rating: 3,
    title: 'Average product',
    comment: 'The shoes are okay for casual use, but I expected better cushioning.',
    status: 'Pending',
    date: '2026-11-25',
    helpful: 4,
  },
];

const ITEMS_PER_PAGE = 5;

const STATUS_STYLES = {
  Approved: 'bg-green-50 text-green-700',
  Pending: 'bg-orange-50 text-orange-700',
  Rejected: 'bg-red-50 text-red-700',
};

export default function ReviewsPage() {
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [ratingFilter, setRatingFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReview, setSelectedReview] = useState(null);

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

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const searchValue = search.toLowerCase();

      const searchMatch =
        review.id.toLowerCase().includes(searchValue) ||
        review.customer.toLowerCase().includes(searchValue) ||
        review.email.toLowerCase().includes(searchValue) ||
        review.product.toLowerCase().includes(searchValue) ||
        review.title.toLowerCase().includes(searchValue);

      const statusMatch =
        statusFilter === 'All' || review.status === statusFilter;

      const ratingMatch =
        ratingFilter === 'All' ||
        review.rating === Number(ratingFilter);

      return searchMatch && statusMatch && ratingMatch;
    });
  }, [reviews, search, statusFilter, ratingFilter]);

  const totalPages = Math.ceil(
    filteredReviews.length / ITEMS_PER_PAGE
  );

  const paginatedReviews = filteredReviews.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const updateReviewStatus = (review, status) => {
    setReviews((previous) =>
      previous.map((item) =>
        item.id === review.id ? { ...item, status } : item
      )
    );

    setSelectedReview((previous) =>
      previous?.id === review.id
        ? { ...previous, status }
        : previous
    );

    toast.success(`Review ${status.toLowerCase()} successfully`);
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

      {/* Reviews Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {/* Search and Filters */}
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search customer, product, review..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            >
              <option value="All">All Status</option>
              <option value="Approved">Approved</option>
              <option value="Pending">Pending</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            >
              <option value="All">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Customer
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Product
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Rating
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Review
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {paginatedReviews.map((review) => (
                <tr key={review.id} className="transition hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">
                      {review.customer}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {review.email}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="max-w-48 text-sm font-medium text-gray-700">
                      {review.product}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <RatingStars rating={review.rating} />
                  </td>

                  <td className="px-6 py-4">
                    <p className="max-w-48 truncate text-sm font-medium text-gray-800">
                      {review.title}
                    </p>
                    <p className="mt-1 max-w-48 truncate text-xs text-gray-500">
                      {review.comment}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={review.status} />
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedReview(review)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedReviews.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <MessageSquare
                      className="mx-auto text-gray-300"
                      size={36}
                    />
                    <p className="mt-3 font-medium text-gray-700">
                      No reviews found
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-gray-100 md:hidden">
          {paginatedReviews.map((review) => (
            <div key={review.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900">
                    {review.customer}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {review.product}
                  </p>
                </div>
                <StatusBadge status={review.status} />
              </div>

              <RatingStars rating={review.rating} />

              <p className="text-sm font-medium text-gray-800">
                {review.title}
              </p>

              <p className="text-sm text-gray-500">
                {review.comment}
              </p>

              <button
                onClick={() => setSelectedReview(review)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View Details
              </button>
            </div>
          ))}

          {paginatedReviews.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No reviews found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredReviews.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredReviews.length
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">
              {filteredReviews.length}
            </strong>{' '}
            reviews
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="px-2 text-sm font-medium text-gray-700">
              Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
            </span>

            <button
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              disabled={currentPage >= totalPages}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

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
