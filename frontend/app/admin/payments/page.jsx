
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  X,
  User,
  CalendarDays,
  IndianRupee,
  Receipt,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAdminPayments } from '@/services/api';
import AdminDataTable from '@/components/admin/AdminDataTable';




const STATUS_STYLES = {
  Success: 'bg-green-50 text-green-700',
  Pending: 'bg-orange-50 text-orange-700',
  Failed: 'bg-red-50 text-red-700',
  Refunded: 'bg-purple-50 text-purple-700',
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const response = await getAdminPayments();
        if (!response?.success) throw new Error(response?.message || 'Unable to load payments');
        const rows = (response.data || []).map((item) => ({
          ...item, id: item._id, orderId: item.orderId?._id ? `ORD-${String(item.orderId._id).slice(-8).toUpperCase()}` : '—',
          customer: item.userId?.name || 'Customer', email: item.userId?.email || '', amount: Number(item.amount) || 0,
          method: item.paymentMethod === 'COD' ? 'COD' : item.paymentGateway || item.paymentMethod,
          transactionId: item.gatewayPaymentId || item.gatewayOrderId || String(item._id),
          status: ({ SUCCESS: 'Success', PENDING: 'Pending', FAILED: 'Failed', REFUNDED: 'Refunded' })[item.status] || item.status,
          date: item.createdAt,
        }));
        if (active) setPayments(rows);
      } catch (error) { if (active) toast.error(error?.response?.data?.message || error.message || 'Unable to load payments'); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const stats = useMemo(() => ({
    total: payments.length,
    successful: payments.filter((p) => p.status === 'Success').length,
    pending: payments.filter((p) => p.status === 'Pending').length,
    failed: payments.filter((p) => p.status === 'Failed').length,
    revenue: payments
      .filter((p) => p.status === 'Success')
      .reduce((sum, p) => sum + p.amount, 0),
  }), [payments]);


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
          Monitor real payment records and their gateway statuses
        </p>
      </div>

      {loading && <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">Loading payment records...</p>}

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
            Based on successful recorded transactions
          </p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
          <IndianRupee size={24} />
        </div>
      </div>

      <AdminDataTable
        data={payments}
        loading={loading}
        rowKey="_id"
        searchPlaceholder="Search payment, order, customer or transaction..."
        emptyMessage="No payment records match the selected filters."
        filters={[
          { key: 'status', label: 'Status', options: ['Success', 'Pending', 'Failed', 'Refunded'].map((value) => ({ value, label: value })) },
          { key: 'method', label: 'Method', options: [...new Set(payments.map((item) => item.method).filter(Boolean))].map((value) => ({ value, label: value })) },
        ]}
        columns={[
          { key: 'orderId', label: 'Order', value: (item) => item.orderId },
          { key: 'customer', label: 'Customer', value: (item) => `${item.customer || ''} ${item.email || ''}`, render: (item) => <div><p className="font-semibold text-slate-900">{item.customer}</p><p className="mt-1 text-xs text-slate-500">{item.email}</p></div> },
          { key: 'amount', label: 'Amount', value: (item) => item.amount, render: (item) => <span className="font-semibold text-slate-900">₹{item.amount.toLocaleString('en-IN')}</span> },
          { key: 'method', label: 'Method' },
          { key: 'transactionId', label: 'Transaction', render: (item) => <span className="block max-w-[180px] truncate font-mono text-xs text-slate-500" title={item.transactionId}>{item.transactionId}</span> },
          { key: 'status', label: 'Status', render: (item) => <StatusBadge status={item.status} /> },
          { key: 'date', label: 'Date', value: (item) => item.date ? new Date(item.date).getTime() : 0, render: (item) => item.date ? new Date(item.date).toLocaleDateString('en-IN') : '—' },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <button onClick={() => setSelectedPayment(item)} title="View payment" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><Eye size={15}/></button> },
        ]}
      />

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
