
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
    Search,
    Eye,
    RefreshCw,
    ShoppingBag,
    ChevronLeft,
    ChevronRight,
    Filter,
    X,
} from 'lucide-react';
import { toast } from 'sonner';

import { getAdminOrders } from '@/services/api';

const ORDER_STATUSES = [
    'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED',
    'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED',
];

const formatCurrency = (amount = 0) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
};

const formatDate = (date) => {
    if (!date) return '-';

    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const statusStyles = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    CONFIRMED: 'bg-blue-50 text-blue-700 border-blue-200',
    PROCESSING: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    PACKED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    SHIPPED: 'bg-violet-50 text-violet-700 border-violet-200',
    OUT_FOR_DELIVERY: 'bg-orange-50 text-orange-700 border-orange-200',
    DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};

function StatusBadge({ status }) {
    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold ${
                statusStyles[status] ||
                'border-gray-200 bg-gray-50 text-gray-600'
            }`}
        >
            {String(status || 'UNKNOWN').replaceAll('_', ' ')}
        </span>
    );
}

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');

    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [total, setTotal] = useState(0);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const params = {
                page,
                limit,
            };

            if (status) {
                params.status = status;
            }
            if (search.trim()) {
                params.search = search.trim();
            }

            const response = await getAdminOrders(params);

            if (!response?.success) {
                throw new Error(
                    response?.message || 'Failed to fetch orders'
                );
            }

            setOrders(response.data || []);
            setTotal(response.total || 0);

        } catch (err) {
            const message =
                err.response?.data?.message ||
                err.message ||
                'Unable to load orders';

            setError(message);
            toast.error(message);

        } finally {
            setLoading(false);
        }
    }, [page, limit, status, search]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    // Search only filters the currently loaded page.
    const filteredOrders = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        if (!keyword) return orders;

        return orders.filter((order) => {
            const id = order._id?.toLowerCase() || '';
            const name = order.user?.name?.toLowerCase() || '';
            const email = order.user?.email?.toLowerCase() || '';

            return (
                id.includes(keyword) ||
                name.includes(keyword) ||
                email.includes(keyword)
            );
        });
    }, [orders, search]);

    const handleStatusFilter = (value) => {
        setStatus(value);
        setPage(1);
    };

    const handleRefresh = () => {
        fetchOrders();
    };

    return (
        <div className="space-y-6">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        Orders
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage and track customer orders.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? 'animate-spin' : ''}
                    />
                    Refresh
                </button>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Total Orders
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-gray-900">
                                {total.toLocaleString('en-IN')}
                            </h2>
                        </div>

                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <ShoppingBag size={21} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Orders on this page
                    </p>

                    <h2 className="mt-2 text-2xl font-bold text-gray-900">
                        {orders.length}
                    </h2>
                </div>
            </div>

            {/* Filters */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

                    <div className="relative flex-1">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Search order ID or customer..."
                            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-10 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => { setSearch(''); setPage(1); }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <Filter size={17} className="text-gray-400" />

                        <select
                            value={status}
                            onChange={(e) =>
                                handleStatusFilter(e.target.value)
                            }
                            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500 sm:min-w-[190px]"
                        >
                            <option value="">All statuses</option>

                            {ORDER_STATUSES.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Orders table */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">

                <div className="flex flex-col gap-1 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="font-semibold text-gray-900">
                        All Orders
                    </h2>

                    <p className="text-xs text-gray-500">
                        {total > 0
                            ? `Showing ${((page - 1) * limit) + 1}–${Math.min(page * limit, total)} of ${total} orders`
                            : 'No orders found'}
                    </p>
                </div>

                {loading ? (
                    <div className="flex min-h-[250px] items-center justify-center">
                        <div className="text-center">
                            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

                            <p className="mt-3 text-sm text-gray-500">
                                Loading orders...
                            </p>
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex min-h-[250px] flex-col items-center justify-center px-4 text-center">
                        <p className="text-sm font-medium text-red-600">
                            {error}
                        </p>

                        <button
                            onClick={handleRefresh}
                            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                            Try again
                        </button>
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="flex min-h-[250px] flex-col items-center justify-center px-4 text-center">
                        <ShoppingBag
                            size={35}
                            className="text-gray-300"
                        />

                        <h3 className="mt-3 font-semibold text-gray-800">
                            No orders found
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            {search
                                ? 'Try another search term.'
                                : 'Orders will appear here when customers place them.'}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Desktop table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[900px] text-left">
                                <thead className="bg-gray-50">
                                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                        <th className="px-5 py-4">Order</th>
                                        <th className="px-5 py-4">Customer</th>
                                        <th className="px-5 py-4">Date</th>
                                        <th className="px-5 py-4">Payment</th>
                                        <th className="px-5 py-4">Total</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4 text-right">Action</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {filteredOrders.map((order) => (
                                        <tr
                                            key={order._id}
                                            className="transition hover:bg-gray-50/70"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-900">
                                                    #{order._id.slice(-8).toUpperCase()}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-400">
                                                    {order.orderItems?.length || 0} items
                                                </p>
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="text-sm font-medium text-gray-800">
                                                    {order.user?.name || 'Unknown customer'}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    {order.user?.email || '-'}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-gray-600">
                                                {formatDate(order.createdAt)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="text-sm font-medium text-gray-700">
                                                    {order.paymentMethod}
                                                </p>

                                                <p className={`mt-1 text-xs font-medium ${
                                                    order.isPaid
                                                        ? 'text-emerald-600'
                                                        : 'text-amber-600'
                                                }`}>
                                                    {order.isPaid ? 'Paid' : 'Unpaid'}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                                                {formatCurrency(order.totalPrice)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <StatusBadge status={order.orderStatus} />
                                            </td>

                                            <td className="px-5 py-4 text-right">
                                                <Link
                                                    href={`/admin/orders/${order._id}`}
                                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                                >
                                                    <Eye size={15} />
                                                    View
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile order cards */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {filteredOrders.map((order) => (
                                <div
                                    key={order._id}
                                    className="space-y-3 p-4"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-bold text-gray-900">
                                                #{order._id.slice(-8).toUpperCase()}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatDate(order.createdAt)}
                                            </p>
                                        </div>

                                        <StatusBadge status={order.orderStatus} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-semibold text-gray-800">
                                            {order.user?.name || 'Unknown customer'}
                                        </p>

                                        <p className="text-xs text-gray-500">
                                            {order.user?.email || '-'}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Total amount
                                            </p>

                                            <p className="font-bold text-gray-900">
                                                {formatCurrency(order.totalPrice)}
                                            </p>
                                        </div>

                                        <Link
                                            href={`/admin/orders/${order._id}`}
                                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                        >
                                            <Eye size={15} />
                                            View details
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {/* Pagination */}
                {!loading && !error && total > 0 && (
                    <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-xs text-gray-500">
                            Page {page} of {totalPages}
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => p - 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronLeft size={15} />
                                Previous
                            </button>

                            <button
                                type="button"
                                disabled={page >= totalPages}
                                onClick={() => setPage((p) => p + 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next
                                <ChevronRight size={15} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
