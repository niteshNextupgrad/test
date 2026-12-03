
'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  CreditCard,
  Wallet,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  User,
  CalendarDays,
  IndianRupee,
  Receipt,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_PAYMENTS = [
  {
    id: 'PAY-1001',
    orderId: 'ORD-5001',
    customer: 'Rahul Sharma',
    email: 'rahul@example.com',
    amount: 2499,
    method: 'UPI',
    transactionId: 'TXN-829104',
    status: 'Success',
    date: '2026-12-01',
  },
  {
    id: 'PAY-1002',
    orderId: 'ORD-5002',
    customer: 'Priya Verma',
    email: 'priya@example.com',
    amount: 3999,
    method: 'Credit Card',
    transactionId: 'TXN-829105',
    status: 'Success',
    date: '2026-11-30',
  },
  {
    id: 'PAY-1003',
    orderId: 'ORD-5003',
    customer: 'Amit Kumar',
    email: 'amit@example.com',
    amount: 1999,
    method: 'Debit Card',
    transactionId: 'TXN-829106',
    status: 'Pending',
    date: '2026-11-29',
  },
  {
    id: 'PAY-1004',
    orderId: 'ORD-5004',
    customer: 'Sneha Singh',
    email: 'sneha@example.com',
    amount: 3499,
    method: 'UPI',
    transactionId: 'TXN-829107',
    status: 'Failed',
    date: '2026-11-28',
  },
  {
    id: 'PAY-1005',
    orderId: 'ORD-5005',
    customer: 'Vikas Gupta',
    email: 'vikas@example.com',
    amount: 3198,
    method: 'Net Banking',
    transactionId: 'TXN-829108',
    status: 'Success',
    date: '2026-11-27',
  },
  {
    id: 'PAY-1006',
    orderId: 'ORD-5006',
    customer: 'Neha Patel',
    email: 'neha@example.com',
    amount: 799,
    method: 'COD',
    transactionId: 'COD-829109',
    status: 'Pending',
    date: '2026-11-26',
  },
  {
    id: 'PAY-1007',
    orderId: 'ORD-5007',
    customer: 'Rohan Mehta',
    email: 'rohan@example.com',
    amount: 999,
    method: 'Credit Card',
    transactionId: 'TXN-829110',
    status: 'Success',
    date: '2026-11-25',
  },
  {
    id: 'PAY-1008',
    orderId: 'ORD-5008',
    customer: 'Anjali Gupta',
    email: 'anjali@example.com',
    amount: 1599,
    method: 'UPI',
    transactionId: 'TXN-829111',
    status: 'Failed',
    date: '2026-11-24',
  },
];

const ITEMS_PER_PAGE = 5;

const STATUS_STYLES = {
  Success: 'bg-green-50 text-green-700',
  Pending: 'bg-orange-50 text-orange-700',
  Failed: 'bg-red-50 text-red-700',
};

export default function PaymentsPage() {
  const [payments] = useState(INITIAL_PAYMENTS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const stats = useMemo(() => ({
    total: payments.length,
    successful: payments.filter((p) => p.status === 'Success').length,
    pending: payments.filter((p) => p.status === 'Pending').length,
    failed: payments.filter((p) => p.status === 'Failed').length,
    revenue: payments
      .filter((p) => p.status === 'Success')
      .reduce((sum, p) => sum + p.amount, 0),
  }), [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const searchMatch =
        payment.id.toLowerCase().includes(search.toLowerCase()) ||
        payment.orderId.toLowerCase().includes(search.toLowerCase()) ||
        payment.customer.toLowerCase().includes(search.toLowerCase()) ||
        payment.transactionId.toLowerCase().includes(search.toLowerCase());

      const statusMatch =
        statusFilter === 'All' || payment.status === statusFilter;

      const methodMatch =
        methodFilter === 'All' || payment.method === methodFilter;

      return searchMatch && statusMatch && methodMatch;
    });
  }, [payments, search, statusFilter, methodFilter]);

  const totalPages = Math.ceil(
    filteredPayments.length / ITEMS_PER_PAGE
  );

  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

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
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="mt-1 text-sm text-gray-500">
          Monitor payment transactions and payment statuses
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Transactions"
          value={stats.total}
          icon={Receipt}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Successful Payments"
          value={stats.successful}
          icon={CheckCircle}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Pending Payments"
          value={stats.pending}
          icon={Clock}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Failed Payments"
          value={stats.failed}
          icon={XCircle}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* Revenue Summary */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-gray-500">
            Successful Payment Amount
          </p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">
            ₹{stats.revenue.toLocaleString('en-IN')}
          </h2>
          <p className="mt-1 text-xs text-gray-400">
            Based on successful demo transactions
          </p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
          <IndianRupee size={24} />
        </div>
      </div>

      {/* Payments Table */}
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
              placeholder="Search payment, order, customer..."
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
              <option value="Success">Success</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            >
              <option value="All">All Payment Methods</option>
              <option value="UPI">UPI</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Net Banking">Net Banking</option>
              <option value="COD">COD</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Payment ID
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Customer
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Method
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
              {paginatedPayments.map((payment) => (
                <tr key={payment.id} className="transition hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">
                      {payment.id}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {payment.orderId}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">
                      {payment.customer}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {payment.email}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-600">
                    {payment.method}
                  </td>

                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    ₹{payment.amount.toLocaleString('en-IN')}
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={payment.status} />
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedPayment(payment)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedPayments.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <CreditCard
                      className="mx-auto text-gray-300"
                      size={36}
                    />
                    <p className="mt-3 font-medium text-gray-700">
                      No payments found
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
          {paginatedPayments.map((payment) => (
            <div key={payment.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {payment.id}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Order: {payment.orderId}
                  </p>
                </div>
                <StatusBadge status={payment.status} />
              </div>

              <div>
                <p className="font-medium text-gray-800">
                  {payment.customer}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {payment.method}
                </p>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Amount</span>
                <strong className="text-gray-900">
                  ₹{payment.amount.toLocaleString('en-IN')}
                </strong>
              </div>

              <button
                onClick={() => setSelectedPayment(payment)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View Details
              </button>
            </div>
          ))}

          {paginatedPayments.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No payments found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredPayments.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredPayments.length
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">
              {filteredPayments.length}
            </strong>{' '}
            payments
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

      {/* Payment Details Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Payment Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedPayment.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedPayment(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-500">Payment Status</span>
              <StatusBadge status={selectedPayment.status} />
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <User size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedPayment.customer}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedPayment.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CreditCard size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Payment Method</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedPayment.method}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Payment Date</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedPayment.date}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500">Transaction ID</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedPayment.transactionId}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Order ID</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedPayment.orderId}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-sm text-gray-500">Payment Amount</span>
                <strong className="text-xl text-gray-900">
                  ₹{selectedPayment.amount.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedPayment(null)}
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
