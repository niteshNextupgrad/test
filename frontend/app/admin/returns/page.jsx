
'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  RotateCcw,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Package,
  CalendarDays,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_RETURNS = [
  {
    id: 'RET-1001',
    orderId: 'ORD-5001',
    customer: 'Rahul Sharma',
    email: 'rahul@example.com',
    product: 'Wireless Headphones',
    quantity: 1,
    amount: 2499,
    reason: 'Defective Product',
    status: 'Pending',
    date: '2026-11-28',
    description: 'The headphones are not charging properly.',
  },
  {
    id: 'RET-1002',
    orderId: 'ORD-5002',
    customer: 'Priya Verma',
    email: 'priya@example.com',
    product: 'Smart Watch',
    quantity: 1,
    amount: 3999,
    reason: 'Wrong Product',
    status: 'Approved',
    date: '2026-11-26',
    description: 'Received a different model than ordered.',
  },
  {
    id: 'RET-1003',
    orderId: 'ORD-5003',
    customer: 'Amit Kumar',
    email: 'amit@example.com',
    product: 'Running Shoes',
    quantity: 1,
    amount: 1999,
    reason: 'Size Issue',
    status: 'Pending',
    date: '2026-11-25',
    description: 'The shoe size is smaller than expected.',
  },
  {
    id: 'RET-1004',
    orderId: 'ORD-5004',
    customer: 'Sneha Singh',
    email: 'sneha@example.com',
    product: 'Coffee Maker',
    quantity: 1,
    amount: 3499,
    reason: 'Damaged Product',
    status: 'Rejected',
    date: '2026-11-23',
    description: 'The package was reported damaged.',
  },
  {
    id: 'RET-1005',
    orderId: 'ORD-5005',
    customer: 'Vikas Gupta',
    email: 'vikas@example.com',
    product: 'Bluetooth Speaker',
    quantity: 2,
    amount: 3198,
    reason: 'Changed Mind',
    status: 'Completed',
    date: '2026-11-20',
    description: 'Customer no longer needs the product.',
  },
  {
    id: 'RET-1006',
    orderId: 'ORD-5006',
    customer: 'Neha Patel',
    email: 'neha@example.com',
    product: 'Cotton T-Shirt',
    quantity: 1,
    amount: 799,
    reason: 'Size Issue',
    status: 'Pending',
    date: '2026-11-19',
    description: 'The product does not fit correctly.',
  },
  {
    id: 'RET-1007',
    orderId: 'ORD-5007',
    customer: 'Rohan Mehta',
    email: 'rohan@example.com',
    product: 'Yoga Mat',
    quantity: 1,
    amount: 999,
    reason: 'Defective Product',
    status: 'Completed',
    date: '2026-11-17',
    description: 'The mat has a manufacturing defect.',
  },
];

const ITEMS_PER_PAGE = 5;

const STATUS_STYLES = {
  Pending: 'bg-orange-50 text-orange-700',
  Approved: 'bg-blue-50 text-blue-700',
  Rejected: 'bg-red-50 text-red-700',
  Completed: 'bg-green-50 text-green-700',
};

export default function ReturnsPage() {
  const [returns, setReturns] = useState(INITIAL_RETURNS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [reasonFilter, setReasonFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReturn, setSelectedReturn] = useState(null);

  const stats = useMemo(() => ({
    total: returns.length,
    pending: returns.filter((r) => r.status === 'Pending').length,
    approved: returns.filter((r) => r.status === 'Approved').length,
    completed: returns.filter((r) => r.status === 'Completed').length,
  }), [returns]);

  const filteredReturns = useMemo(() => {
    return returns.filter((item) => {
      const searchMatch =
        item.id.toLowerCase().includes(search.toLowerCase()) ||
        item.orderId.toLowerCase().includes(search.toLowerCase()) ||
        item.customer.toLowerCase().includes(search.toLowerCase()) ||
        item.product.toLowerCase().includes(search.toLowerCase());

      const statusMatch =
        statusFilter === 'All' || item.status === statusFilter;

      const reasonMatch =
        reasonFilter === 'All' || item.reason === reasonFilter;

      return searchMatch && statusMatch && reasonMatch;
    });
  }, [returns, search, statusFilter, reasonFilter]);

  const totalPages = Math.ceil(filteredReturns.length / ITEMS_PER_PAGE);

  const paginatedReturns = filteredReturns.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const updateReturnStatus = (id, status) => {
    setReturns((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );

    toast.success(`Return request ${status.toLowerCase()} successfully`);
    setSelectedReturn(null);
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
        <h1 className="text-2xl font-bold text-gray-900">
          Return Requests
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Review and manage customer product return requests
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Returns"
          value={stats.total}
          icon={RotateCcw}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Pending Requests"
          value={stats.pending}
          icon={Clock}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Approved Returns"
          value={stats.approved}
          icon={CheckCircle}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Completed Returns"
          value={stats.completed}
          icon={Package}
          color="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Returns Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {/* Filters */}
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
              placeholder="Search return, order, customer..."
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
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={reasonFilter}
              onChange={(e) => {
                setReasonFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            >
              <option value="All">All Reasons</option>
              <option value="Defective Product">Defective Product</option>
              <option value="Damaged Product">Damaged Product</option>
              <option value="Wrong Product">Wrong Product</option>
              <option value="Size Issue">Size Issue</option>
              <option value="Changed Mind">Changed Mind</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Return ID
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Customer / Product
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Reason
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
              {paginatedReturns.map((item) => (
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
                      {item.product}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-600">
                    {item.reason}
                  </td>

                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={item.status} />
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedReturn(item)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedReturns.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <RotateCcw
                      className="mx-auto text-gray-300"
                      size={36}
                    />
                    <p className="mt-3 font-medium text-gray-700">
                      No return requests found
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
          {paginatedReturns.map((item) => (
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
                <p className="mt-1 text-sm text-gray-500">{item.product}</p>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">{item.reason}</span>
                <strong className="text-gray-900">
                  ₹{item.amount.toLocaleString('en-IN')}
                </strong>
              </div>

              <button
                onClick={() => setSelectedReturn(item)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View Details
              </button>
            </div>
          ))}

          {paginatedReturns.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No return requests found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredReturns.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredReturns.length
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">
              {filteredReturns.length}
            </strong>{' '}
            returns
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

      {/* Return Details Modal */}
      {selectedReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Return Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedReturn.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedReturn(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-gray-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Current Status</span>
                <StatusBadge status={selectedReturn.status} />
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <User size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedReturn.customer}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedReturn.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Package size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Product</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedReturn.product}
                  </p>
                  <p className="text-sm text-gray-500">
                    Quantity: {selectedReturn.quantity}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Request Date</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedReturn.date}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500">Return Reason</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedReturn.reason}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Customer Description</p>
                <p className="mt-1 rounded-lg bg-gray-50 p-3 text-sm leading-6 text-gray-700">
                  {selectedReturn.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-sm text-gray-500">Return Amount</span>
                <strong className="text-xl text-gray-900">
                  ₹{selectedReturn.amount.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            {selectedReturn.status === 'Pending' && (
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  onClick={() =>
                    updateReturnStatus(selectedReturn.id, 'Rejected')
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <XCircle size={16} />
                  Reject Return
                </button>

                <button
                  onClick={() =>
                    updateReturnStatus(selectedReturn.id, 'Approved')
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
                >
                  <CheckCircle size={16} />
                  Approve Return
                </button>
              </div>
            )}

            {selectedReturn.status !== 'Pending' && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedReturn(null)}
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
