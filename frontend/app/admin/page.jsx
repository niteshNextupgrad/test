
'use client';

import Link from 'next/link';

import {
    IndianRupee,
    ShoppingCart,
    Users,
    Package,
    ArrowUpRight,
    ArrowRight,
    Plus,
    Download,
    Clock3,
    AlertTriangle,
    TrendingUp,
    ShoppingBag,
    ExternalLink,
} from 'lucide-react';

import StatCard from '@/components/admin/StatCard';

const quickActions = [
    {
        title: 'Add Product',
        description: 'Add a new product to your catalog',
        href: '/admin/products/new',
        icon: Package,
    },
    {
        title: 'View Orders',
        description: 'Manage customer orders',
        href: '/admin/orders',
        icon: ShoppingBag,
    },
    {
        title: 'Manage Customers',
        description: 'View your customer database',
        href: '/admin/customers',
        icon: Users,
    },
    {
        title: 'Create Coupon',
        description: 'Launch a discount campaign',
        href: '/admin/coupons/new',
        icon: Plus,
    },
];

export default function AdminDashboard() {
    return (
        <div className="space-y-7">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                <div>
                    <p className="text-xs font-semibold uppercase tracking-[1.5px] text-emerald-700">
                        Overview
                    </p>

                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        Dashboard
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Here's an overview of your store performance.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">

                    <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50"
                    >
                        <Download size={16} />
                        Export
                    </button>

                    <Link
                        href="/admin/products/new"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
                    >
                        <Plus size={17} />
                        Add Product
                    </Link>

                </div>

            </div>

            {/* Stats */}
            <section>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-gray-800">
                        Store performance
                    </h2>

                    <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-gray-500 ring-1 ring-gray-200">
                        Analytics data pending
                    </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <StatCard
                        title="Total Revenue"
                        icon={IndianRupee}
                    />

                    <StatCard
                        title="Total Orders"
                        icon={ShoppingCart}
                    />

                    <StatCard
                        title="Total Customers"
                        icon={Users}
                    />

                    <StatCard
                        title="Total Products"
                        icon={Package}
                    />

                </div>
            </section>

            {/* Sales analytics and order status */}
            <section className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">

                {/* Sales chart placeholder */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>
                            <h2 className="text-base font-bold text-gray-900">
                                Sales analytics
                            </h2>

                            <p className="mt-1 text-xs text-gray-400">
                                Revenue and sales performance over time
                            </p>
                        </div>

                        <select
                            defaultValue="30"
                            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 outline-none focus:border-emerald-600"
                        >
                            <option value="7">Last 7 days</option>
                            <option value="30">Last 30 days</option>
                            <option value="90">Last 90 days</option>
                            <option value="365">Last 12 months</option>
                        </select>

                    </div>

                    <div className="mt-6 flex min-h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-5 text-center">

                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <TrendingUp size={23} />
                        </div>

                        <h3 className="mt-4 text-sm font-semibold text-gray-800">
                            Your sales analytics will appear here
                        </h3>

                        <p className="mt-2 max-w-sm text-xs leading-5 text-gray-400">
                            Connect your sales analytics API to display revenue trends, daily orders and sales performance.
                        </p>

                    </div>

                </div>

                {/* Order summary */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-gray-900">
                                Order overview
                            </h2>

                            <p className="mt-1 text-xs text-gray-400">
                                Current order status
                            </p>
                        </div>

                        <ShoppingBag size={19} className="text-emerald-700" />
                    </div>

                    <div className="mt-6 space-y-5">

                        {[
                            { label: 'Pending', color: 'bg-amber-500' },
                            { label: 'Processing', color: 'bg-blue-500' },
                            { label: 'Shipped', color: 'bg-violet-500' },
                            { label: 'Delivered', color: 'bg-emerald-500' },
                            { label: 'Cancelled', color: 'bg-red-500' },
                        ].map((item) => (

                            <div
                                key={item.label}
                                className="flex items-center justify-between"
                            >
                                <div className="flex items-center gap-3">
                                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />

                                    <span className="text-sm text-gray-600">
                                        {item.label}
                                    </span>
                                </div>

                                <span className="text-sm font-semibold text-gray-800">
                                    —
                                </span>
                            </div>

                        ))}

                    </div>

                    <Link
                        href="/admin/orders"
                        className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-700 transition hover:border-emerald-600 hover:text-emerald-700"
                    >
                        View all orders
                        <ArrowRight size={15} />
                    </Link>

                </div>

            </section>

            {/* Recent orders and top products */}
            <section className="grid gap-5 xl:grid-cols-2">

                {/* Recent orders */}
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

                    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5">

                        <div>
                            <h2 className="text-base font-bold text-gray-900">
                                Recent orders
                            </h2>

                            <p className="mt-1 text-xs text-gray-400">
                                Latest customer purchases
                            </p>
                        </div>

                        <Link
                            href="/admin/orders"
                            className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            View all
                            <ArrowUpRight size={14} />
                        </Link>

                    </div>

                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[520px] text-left">

                            <thead className="bg-gray-50">
                                <tr className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                    <th className="px-5 py-3">Order</th>
                                    <th className="px-5 py-3">Customer</th>
                                    <th className="px-5 py-3">Amount</th>
                                    <th className="px-5 py-3">Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                <tr>
                                    <td colSpan={4} className="px-5 py-12 text-center">
                                        <ShoppingCart className="mx-auto text-gray-300" size={26} />

                                        <p className="mt-3 text-sm font-medium text-gray-600">
                                            No order data available
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            Orders will appear here once connected to your API.
                                        </p>
                                    </td>
                                </tr>
                            </tbody>

                        </table>

                    </div>

                </div>

                {/* Top products */}
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

                    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5">

                        <div>
                            <h2 className="text-base font-bold text-gray-900">
                                Top selling products
                            </h2>

                            <p className="mt-1 text-xs text-gray-400">
                                Your best performing products
                            </p>
                        </div>

                        <Link
                            href="/admin/products"
                            className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            View all
                            <ArrowUpRight size={14} />
                        </Link>

                    </div>

                    <div className="flex min-h-[180px] flex-col items-center justify-center px-5 text-center">

                        <Package size={27} className="text-gray-300" />

                        <p className="mt-3 text-sm font-medium text-gray-600">
                            No product analytics available
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                            Product sales data will appear here.
                        </p>

                    </div>

                </div>

            </section>

            {/* Quick actions */}
            <section>

                <div className="mb-4">
                    <h2 className="text-base font-bold text-gray-900">
                        Quick actions
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                        Common store management tasks
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    {quickActions.map((action) => {
                        const Icon = action.icon;

                        return (
                            <Link
                                key={action.title}
                                href={action.href}
                                className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                            >

                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                                    <Icon size={20} />
                                </span>

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-gray-800">
                                        {action.title}
                                    </p>

                                    <p className="mt-1 text-xs leading-5 text-gray-400">
                                        {action.description}
                                    </p>
                                </div>

                                <ArrowRight
                                    size={16}
                                    className="shrink-0 text-gray-300 transition group-hover:translate-x-1 group-hover:text-emerald-700"
                                />

                            </Link>
                        );
                    })}

                </div>

            </section>

            {/* Low stock notice placeholder */}
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">

                <div className="flex items-start gap-3">

                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <AlertTriangle size={19} />
                    </span>

                    <div>
                        <h3 className="text-sm font-semibold text-amber-900">
                            Inventory monitoring
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-amber-800/70">
                            Connect your inventory API to receive low-stock and out-of-stock alerts here.
                        </p>
                    </div>

                </div>

                <Link
                    href="/admin/inventory"
                    className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-amber-900 hover:underline"
                >
                    Manage inventory
                    <ExternalLink size={14} />
                </Link>

            </section>

        </div>
    );
}
