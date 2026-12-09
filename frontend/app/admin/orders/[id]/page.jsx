
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    ArrowLeft,
    MapPin,
    Package,
    User,
    CreditCard,
    CalendarDays,
    Truck,
    RefreshCw,
    CheckCircle2,
    Clock,
    Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {
    getAdminOrderById,
    updateAdminOrderStatus,
} from '@/services/api';
import OrderTimeline from '@/components/orders/OrderTimeline';

const ORDER_STATUSES = [
    'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED',
    'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED',
];

const statusSchema = yup.object({
    orderStatus: yup
        .string()
        .oneOf(ORDER_STATUSES, 'Please select a valid order status')
        .required('Order status is required'),
});

const formatCurrency = (amount = 0) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
};

const formatDate = (date) => {
    if (!date) return '-';

    return new Date(date).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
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
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                statusStyles[status] ||
                'border-gray-200 bg-gray-50 text-gray-600'
            }`}
        >
            {status || 'UNKNOWN'}
        </span>
    );
}

function DetailCard({ title, icon: Icon, children }) {
    return (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
                <Icon size={18} className="text-emerald-700" />

                <h2 className="font-semibold text-gray-900">
                    {title}
                </h2>
            </div>

            <div className="p-5">
                {children}
            </div>
        </section>
    );
}

function InfoRow({ label, value }) {
    return (
        <div className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-gray-500">
                {label}
            </span>

            <span className="break-words text-sm font-medium text-gray-800 sm:text-right">
                {value ?? '-'}
            </span>
        </div>
    );
}

export default function AdminOrderDetailsPage() {
    const params = useParams();
    const router = useRouter();

    const orderId = params?.id;

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [updating, setUpdating] = useState(false);
    const [statusNote, setStatusNote] = useState('');

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(statusSchema),
        defaultValues: {
            orderStatus: 'PENDING',
        },
    });

    const fetchOrder = useCallback(async () => {
        if (!orderId) return;

        try {
            setLoading(true);
            setLoadError('');

            const response = await getAdminOrderById(orderId);

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message || 'Order not found'
                );
            }

            setOrder(response.data);

            reset({
                orderStatus: response.data.orderStatus || 'PENDING',
            });

        } catch (error) {
            const message =
                error.response?.data?.message ||
                error.message ||
                'Unable to load order';

            setLoadError(message);
            toast.error(message);

        } finally {
            setLoading(false);
        }
    }, [orderId, reset]);

    useEffect(() => {
        fetchOrder();
    }, [fetchOrder]);

    const onUpdateStatus = async (values) => {
        if (!order?._id) return;

        if (values.orderStatus === order.orderStatus) {
            toast.info('The order already has this status.');
            return;
        }

        try {
            setUpdating(true);

            const response = await updateAdminOrderStatus(
                order._id,
                {
                    orderStatus: values.orderStatus,
                    note: statusNote.trim(),
                }
            );

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message || 'Unable to update order status'
                );
            }

            setOrder(response.data);
            setStatusNote('');

            reset({
                orderStatus: response.data.orderStatus,
            });

            toast.success(
                response.message || 'Order status updated successfully'
            );

        } catch (error) {
            const message =
                error.response?.data?.message ||
                error.message ||
                'Failed to update order status';

            toast.error(message);

        } finally {
            setUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <div className="text-center">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

                    <p className="mt-4 text-sm text-gray-500">
                        Loading order details...
                    </p>
                </div>
            </div>
        );
    }

    if (loadError || !order) {
        return (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-6 text-center">
                <Package size={38} className="text-gray-300" />

                <h2 className="mt-4 font-semibold text-gray-900">
                    Unable to load order
                </h2>

                <p className="mt-2 text-sm text-red-600">
                    {loadError || 'Order not found'}
                </p>

                <div className="mt-5 flex gap-2">
                    <button
                        onClick={() => router.back()}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                    >
                        Go back
                    </button>

                    <button
                        onClick={fetchOrder}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    const customer = order.user || {};
    const address = order.shippingAddress || {};
    const items = order.orderItems || [];

    return (
        <div className="space-y-6">

            {/* Header */}
            <div>
                <Link
                    href="/admin/orders"
                    className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-emerald-700"
                >
                    <ArrowLeft size={16} />
                    Back to Orders
                </Link>

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                            Order Details
                        </h1>

                        <p className="mt-1 break-all text-sm text-gray-500">
                            Order ID: #{order._id}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={order.orderStatus} />

                        <button
                            onClick={fetchOrder}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            <RefreshCw size={15} />
                            Refresh
                        </button>
                    </div>
                </div>
            </div>

            {/* Order overview */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <CalendarDays size={20} />
                        </div>

                        <div>
                            <p className="text-xs text-gray-500">
                                Order Date
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-900">
                                {formatDate(order.createdAt)}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                            <CreditCard size={20} />
                        </div>

                        <div>
                            <p className="text-xs text-gray-500">
                                Payment Method
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-900">
                                {order.paymentMethod}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                            <Clock size={20} />
                        </div>

                        <div>
                            <p className="text-xs text-gray-500">
                                Payment Status
                            </p>

                            <p className={`mt-1 text-sm font-semibold ${
                                order.isPaid
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                            }`}>
                                {order.isPaid ? 'Paid' : 'Unpaid'}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                            <Truck size={20} />
                        </div>

                        <div>
                            <p className="text-xs text-gray-500">
                                Delivery Status
                            </p>

                            <p className={`mt-1 text-sm font-semibold ${
                                order.isDelivered
                                    ? 'text-emerald-700'
                                    : 'text-gray-700'
                            }`}>
                                {order.isDelivered ? 'Delivered' : 'Not delivered'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <OrderTimeline order={order} />

            {/* Main content */}
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_350px]">

                <div className="space-y-6">

                    {/* Customer */}
                    <DetailCard title="Customer Information" icon={User}>
                        <div className="space-y-1">
                            <InfoRow
                                label="Customer Name"
                                value={customer.name || 'Unknown customer'}
                            />

                            <InfoRow
                                label="Email"
                                value={customer.email || '-'}
                            />

                            <InfoRow
                                label="Customer ID"
                                value={customer._id || order.user || '-'}
                            />
                        </div>
                    </DetailCard>

                    {/* Products */}
                    <DetailCard title="Ordered Products" icon={Package}>
                        {items.length === 0 ? (
                            <p className="text-sm text-gray-500">
                                No products found in this order.
                            </p>
                        ) : (
                            <div className="divide-y divide-gray-100">
                                {items.map((item, index) => (
                                    <div
                                        key={`${item.productId || item.name}-${index}`}
                                        className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                                    >
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="h-20 w-20 rounded-xl border border-gray-100 bg-gray-50 object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                                                <Package size={25} />
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <h3 className="break-words text-sm font-semibold text-gray-900">
                                                {item.name}
                                            </h3>

                                            <p className="mt-1 text-xs text-gray-500">
                                                Quantity: {item.quantity}
                                            </p>

                                            {item.variant && (
                                                <div className="mt-2 flex flex-wrap gap-2">
                                                    {Object.entries(item.variant)
                                                        .filter(([, value]) => value)
                                                        .map(([key, value]) => (
                                                            <span
                                                                key={key}
                                                                className="rounded-md bg-gray-100 px-2 py-1 text-[11px] text-gray-600"
                                                            >
                                                                {key}: {value}
                                                            </span>
                                                        ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="sm:text-right">
                                            <p className="text-sm font-semibold text-gray-900">
                                                {formatCurrency(
                                                    item.price * item.quantity
                                                )}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatCurrency(item.price)} each
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </DetailCard>

                    {/* Shipping */}
                    <DetailCard title="Shipping Address" icon={MapPin}>
                        <div className="space-y-1">
                            <InfoRow
                                label="Address"
                                value={address.address}
                            />

                            <InfoRow
                                label="City"
                                value={address.city}
                            />

                            <InfoRow
                                label="State"
                                value={address.state}
                            />

                            <InfoRow
                                label="Postal Code"
                                value={address.postalCode}
                            />

                            <InfoRow
                                label="Country"
                                value={address.country}
                            />
                        </div>
                    </DetailCard>

                    {/* Payment */}
                    <DetailCard title="Payment Information" icon={CreditCard}>
                        <div className="space-y-1">
                            <InfoRow
                                label="Payment Method"
                                value={order.paymentMethod}
                            />

                            <InfoRow
                                label="Payment Status"
                                value={order.isPaid ? 'Paid' : 'Unpaid'}
                            />

                            <InfoRow
                                label="Paid At"
                                value={formatDate(order.paidAt)}
                            />

                            <InfoRow
                                label="Payment ID"
                                value={order.paymentResult?.id || '-'}
                            />

                            <InfoRow
                                label="Payment Gateway Status"
                                value={order.paymentResult?.status || '-'}
                            />

                            <InfoRow
                                label="Payment Email"
                                value={order.paymentResult?.email_address || '-'}
                            />
                        </div>
                    </DetailCard>
                </div>

                {/* Right column */}
                <div className="space-y-6">

                    {/* Status update */}
                    <DetailCard title="Update Order Status" icon={RefreshCw}>
                        <form
                            onSubmit={handleSubmit(onUpdateStatus)}
                            className="space-y-4"
                        >
                            <div>
                                <label
                                    htmlFor="orderStatus"
                                    className="mb-2 block text-sm font-medium text-gray-700"
                                >
                                    Order Status
                                </label>

                                <select
                                    id="orderStatus"
                                    {...register('orderStatus')}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                >
                                    {ORDER_STATUSES.map((status) => (
                                        <option key={status} value={status}>
                                            {status}
                                        </option>
                                    ))}
                                </select>

                                {errors.orderStatus && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.orderStatus.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="statusNote" className="mb-2 block text-sm font-medium text-gray-700">Update note (optional)</label>
                                <textarea id="statusNote" value={statusNote} onChange={(event) => setStatusNote(event.target.value)} rows={3} maxLength={500} placeholder="Add a customer-facing or internal fulfilment note..." className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-emerald-500" />
                            </div>

                            <button
                                type="submit"
                                disabled={updating}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {updating ? (
                                    <>
                                        <RefreshCw
                                            size={16}
                                            className="animate-spin"
                                        />
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <Save size={16} />
                                        Update Status
                                    </>
                                )}
                            </button>
                        </form>
                    </DetailCard>

                    {/* Price summary */}
                    <DetailCard title="Order Summary" icon={CreditCard}>
                        <div className="space-y-1">
                            <InfoRow
                                label="Items Price"
                                value={formatCurrency(order.itemsPrice)}
                            />

                            <InfoRow
                                label="Tax"
                                value={formatCurrency(order.taxPrice)}
                            />

                            <InfoRow
                                label="Shipping"
                                value={formatCurrency(order.shippingPrice)}
                            />

                            <div className="my-3 border-t border-dashed border-gray-200" />

                            <div className="flex items-center justify-between gap-3 pt-2">
                                <span className="text-sm font-semibold text-gray-900">
                                    Total Amount
                                </span>

                                <span className="text-xl font-bold text-emerald-700">
                                    {formatCurrency(order.totalPrice)}
                                </span>
                            </div>
                        </div>
                    </DetailCard>

                    {/* Delivery information */}
                    <DetailCard title="Delivery Information" icon={Truck}>
                        <div className="space-y-1">
                            <InfoRow label="Order placed" value={formatDate(order.createdAt)} />
                            <InfoRow label="Confirmed" value={formatDate(order.confirmedAt)} />
                            <InfoRow label="Processing started" value={formatDate(order.processingAt)} />
                            <InfoRow label="Packed" value={formatDate(order.packedAt)} />
                            <InfoRow label="Shipped" value={formatDate(order.shippedAt)} />
                            <InfoRow label="Out for delivery" value={formatDate(order.outForDeliveryAt)} />
                            <InfoRow label="Delivered" value={formatDate(order.deliveredAt)} />
                            <InfoRow label="Cancelled" value={formatDate(order.cancelledAt)} />

                            <InfoRow
                                label="Last Updated"
                                value={formatDate(order.updatedAt)}
                            />
                        </div>
                    </DetailCard>
                </div>
            </div>
        </div>
    );
}
