
'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  CreditCard,
  CalendarDays,
  User,
  RefreshCcw,
  IndianRupee,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_REFUNDS = [
  {
    id: 'REF-1001',
    orderId: 'ORD-5001',
    customer: 'Rahul Sharma',
    email: 'rahul@example.com',
    amount: 2499,
    method: 'UPI',
    transactionId: 'TXN-829104',
    reason: 'Defective Product',
    status: 'Pending',
    date: '2026-11-28',
  },
  {
    id: 'REF-1002',
    orderId: 'ORD-5002',
    customer: 'Priya Verma',
    email: 'priya@example.com',
    amount: 3999,
    method: 'Credit Card',
    transactionId: 'TXN-829105',
    reason: 'Wrong Product',
    status: 'Processed',
    date: '2026-11-26',
  },
  {
    id: 'REF-1003',
    orderId: 'ORD-5003',
    customer: 'Amit Kumar',
    email: 'amit@example.com',
    amount: 1999,
    method: 'Debit Card',
    transactionId: 'TXN-829106',
    reason: 'Size Issue',
    status: 'Pending',
    date: '2026-11-25',
  },
  {
    id: 'REF-1004',
    orderId: 'ORD-5004',
    customer: 'Sneha Singh',
    email: 'sneha@example.com',
    amount: 3499,
    method: 'UPI',
    transactionId: 'TXN-829107',
    reason: 'Damaged Product',
    status: 'Failed',
    date: '2026-11-23',
  },
  {
    id: 'REF-1005',
    orderId: 'ORD-5005',
    customer: 'Vikas Gupta',
    email: 'vikas@example.com',
    amount: 3198,
    method: 'Net Banking',
    transactionId: 'TXN-829108',
    reason: 'Changed Mind',
    status: 'Processed',
    date: '2026-11-20',
  },
  {
    id: 'REF-1006',
    orderId: 'ORD-5006',
    customer: 'Neha Patel',
    email: 'neha@example.com',
    amount: 799,
    method: 'UPI',
    transactionId: 'TXN-829109',
    reason: 'Size Issue',
    status: 'Pending',
    date: '2026-11-19',
  },
  {
    id: 'REF-1007',
    orderId: 'ORD-5007',
    customer: 'Rohan Mehta',
    email: 'rohan@example.com',
    amount: 999,
    method: 'Credit Card',
    transactionId: 'TXN-829110',
    reason: 'Defective Product',
    status: 'Processed',
    date: '2026-11-17',
  },
];

const ITEMS_PER_PAGE = 5;

const STATUS_STYLES = {
  Pending: 'bg-orange-50 text-orange-700',
  Processed: 'bg-green-50 text-green-700',
  Failed: 'bg-red-50 text-red-700',
};

export default function RefundsPage() {
  const [refunds, setRefunds] = useState(INITIAL_REFUNDS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRefund, setSelectedRefund] = useState(null);

  const stats = useMemo(() => ({
    total: refunds.length,
    pending: refunds.filter((r) => r.status === 'Pending').length,
    processed: refunds.filter((r) => r.status === 'Processed').length,
    failed: refunds.filter((r) => r.status === 'Failed').length,
    totalAmount: refunds
      .filter((r) => r.status === 'Processed')
      .reduce((sum, r) => sum + r.amount, 0),
  }), [refunds]);

  const filteredRefunds = useMemo(() => {
    return refunds.filter((item) => {
      const searchMatch =
        item.id.toLowerCase().includes(search.toLowerCase()) ||
        item.orderId.toLowerCase().includes(search.toLowerCase()) ||
        item.customer.toLowerCase().includes(search.toLowerCase()) ||
        item.transactionId.toLowerCase().includes(search.toLowerCase());

      const statusMatch =
        statusFilter === 'All' || item.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [refunds, search, statusFilter]);

  const totalPages = Math.ceil(filteredRefunds.length / ITEMS_PER_PAGE);

  const paginatedRefunds = filteredRefunds.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const processRefund = (id) => {
    setRefunds((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: 'Processed' } : item
      )
    );

    toast.success('Refund processed successfully');
    setSelectedRefund(null);
  };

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
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLES[status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      {status}
    </span>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Refunds</h1>
        <p className="mt-1 text-sm text-gray-500">
          Monitor and manage customer refund transactions
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Refund Requests"
          value={stats.total}
          icon={RefreshCcw}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Pending Refunds"
          value={stats.pending}
          icon={Clock}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Processed Refunds"
          value={stats.processed}
          icon={CheckCircle}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Failed Refunds"
          value={stats.failed}
          icon={XCircle}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* Processed Amount Summary */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-gray-500">
            Total Successfully Refunded
          </p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">
            ₹{stats.totalAmount.toLocaleString('en-IN')}
          </h2>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
          <IndianRupee size={24} />
        </div>
      </div>

      {/* Refunds Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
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
              placeholder="Search refund, order, customer..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Processed">Processed</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Refund ID
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Customer
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Payment Method
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Amount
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
              {paginatedRefunds.map((item) => (
                <tr key={item.id} className="transition hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">{item.id}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {item.orderId}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">
                      {item.customer}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {item.email}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-600">
                    {item.method}
                  </td>

                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={item.status} />
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedRefund(item)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedRefunds.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Wallet className="mx-auto text-gray-300" size={36} />
                    <p className="mt-3 font-medium text-gray-700">
                      No refunds found
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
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
          {paginatedRefunds.map((item) => (
            <div key={item.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">{item.id}</h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Order: {item.orderId}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <div>
                <p className="font-medium text-gray-800">{item.customer}</p>
                <p className="mt-1 text-sm text-gray-500">{item.method}</p>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Refund Amount</span>
                <strong className="text-gray-900">
                  ₹{item.amount.toLocaleString('en-IN')}
                </strong>
              </div>

              <button
                onClick={() => setSelectedRefund(item)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View Details
              </button>
            </div>
          ))}

          {paginatedRefunds.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No refunds found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredRefunds.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredRefunds.length
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">
              {filteredRefunds.length}
            </strong>{' '}
            refunds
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

      {/* Refund Details Modal */}
      {selectedRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Refund Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedRefund.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedRefund(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-500">Refund Status</span>
              <StatusBadge status={selectedRefund.status} />
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <User size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedRefund.customer}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedRefund.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CreditCard size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Payment Method</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedRefund.method}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Request Date</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedRefund.date}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500">Transaction ID</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedRefund.transactionId}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Order ID</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedRefund.orderId}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Refund Reason</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedRefund.reason}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-sm text-gray-500">Refund Amount</span>
                <strong className="text-xl text-gray-900">
                  ₹{selectedRefund.amount.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            {selectedRefund.status === 'Pending' && (
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  onClick={() => setSelectedRefund(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  onClick={() => processRefund(selectedRefund.id)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
                >
                  <CheckCircle size={16} />
                  Process Refund
                </button>
              </div>
            )}

            {selectedRefund.status !== 'Pending' && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedRefund(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
