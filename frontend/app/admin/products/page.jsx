
'use client';

import { useMemo, useState } from 'react';
import {
    Plus,
    Search,
    Package,
    Boxes,
    AlertTriangle,
    IndianRupee,
    Pencil,
    Trash2,
    Eye,
    Filter,
    X,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_PRODUCTS = [
    {
        id: 'PRD-001',
        name: 'Premium Cotton T-Shirt',
        category: 'Clothing',
        price: 1299,
        stock: 45,
        status: 'Active',
        image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=200',
        sku: 'TSH-001',
    },
    {
        id: 'PRD-002',
        name: 'Wireless Bluetooth Headphones',
        category: 'Electronics',
        price: 3499,
        stock: 8,
        status: 'Active',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200',
        sku: 'ELE-002',
    },
    {
        id: 'PRD-003',
        name: 'Classic Leather Backpack',
        category: 'Accessories',
        price: 2499,
        stock: 0,
        status: 'Inactive',
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200',
        sku: 'BAG-003',
    },
    {
        id: 'PRD-004',
        name: 'Minimalist Wrist Watch',
        category: 'Accessories',
        price: 4599,
        stock: 22,
        status: 'Active',
        image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=200',
        sku: 'WAT-004',
    },
    {
        id: 'PRD-005',
        name: 'Modern Table Lamp',
        category: 'Home',
        price: 1899,
        stock: 5,
        status: 'Active',
        image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200',
        sku: 'HOM-005',
    },
    {
        id: 'PRD-006',
        name: 'Running Sports Shoes',
        category: 'Footwear',
        price: 2999,
        stock: 64,
        status: 'Active',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200',
        sku: 'SHO-006',
    },
];

const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(amount);

const getStockStatus = (stock) => {
    if (stock === 0) {
        return {
            label: 'Out of stock',
            className: 'bg-red-50 text-red-700',
        };
    }

    if (stock <= 10) {
        return {
            label: 'Low stock',
            className: 'bg-amber-50 text-amber-700',
        };
    }

    return {
        label: 'In stock',
        className: 'bg-emerald-50 text-emerald-700',
    };
};

export default function AdminProductsPage() {
    const [products, setProducts] = useState(INITIAL_PRODUCTS);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');
    const [stockFilter, setStockFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);

    const [deleteProduct, setDeleteProduct] = useState(null);

    const itemsPerPage = 5;

    const categories = [
        'All',
        ...new Set(products.map((product) => product.category)),
    ];

    const filteredProducts = useMemo(() => {
        return products.filter((product) => {
            const keyword = search.toLowerCase();

            const matchesSearch =
                product.name.toLowerCase().includes(keyword) ||
                product.sku.toLowerCase().includes(keyword);

            const matchesCategory =
                category === 'All' || product.category === category;

            const matchesStock =
                stockFilter === 'All' ||
                (stockFilter === 'In stock' && product.stock > 10) ||
                (stockFilter === 'Low stock' &&
                    product.stock > 0 &&
                    product.stock <= 10) ||
                (stockFilter === 'Out of stock' && product.stock === 0);

            return matchesSearch && matchesCategory && matchesStock;
        });
    }, [products, search, category, stockFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredProducts.length / itemsPerPage)
    );

    const paginatedProducts = filteredProducts.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const totalStock = products.reduce(
        (sum, product) => sum + product.stock,
        0
    );

    const lowStock = products.filter(
        (product) => product.stock > 0 && product.stock <= 10
    ).length;

    const resetPage = () => setCurrentPage(1);

    const handleDelete = () => {
        if (!deleteProduct) return;

        setProducts((previous) =>
            previous.filter((product) => product.id !== deleteProduct.id)
        );

        toast.success('Demo product deleted successfully');
        setDeleteProduct(null);
        resetPage();
    };

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        Products
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage your store products, pricing and inventory.
                    </p>
                </div>

                <button
                    onClick={() =>
                        toast.info('Add product form will be implemented later')
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                    <Plus size={18} />
                    Add Product
                </button>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    title="Total Products"
                    value={products.length}
                    icon={Package}
                    iconClass="bg-blue-50 text-blue-600"
                />

                <StatCard
                    title="Total Stock"
                    value={totalStock.toLocaleString('en-IN')}
                    icon={Boxes}
                    iconClass="bg-emerald-50 text-emerald-700"
                />

                <StatCard
                    title="Low Stock Products"
                    value={lowStock}
                    icon={AlertTriangle}
                    iconClass="bg-amber-50 text-amber-700"
                />

                <StatCard
                    title="Out of Stock"
                    value={products.filter((p) => p.stock === 0).length}
                    icon={IndianRupee}
                    iconClass="bg-red-50 text-red-600"
                />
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
                            onChange={(e) => {
                                setSearch(e.target.value);
                                resetPage();
                            }}
                            placeholder="Search product name or SKU..."
                            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <select
                            value={category}
                            onChange={(e) => {
                                setCategory(e.target.value);
                                resetPage();
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                        >
                            {categories.map((item) => (
                                <option key={item} value={item}>
                                    {item === 'All' ? 'All Categories' : item}
                                </option>
                            ))}
                        </select>

                        <select
                            value={stockFilter}
                            onChange={(e) => {
                                setStockFilter(e.target.value);
                                resetPage();
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                        >
                            <option value="All">All Stock</option>
                            <option value="In stock">In Stock</option>
                            <option value="Low stock">Low Stock</option>
                            <option value="Out of stock">Out of Stock</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Products table */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">

                <div className="flex flex-col gap-1 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-gray-900">
                            All Products
                        </h2>

                        <p className="mt-1 text-xs text-gray-500">
                            {filteredProducts.length} products found
                        </p>
                    </div>
                </div>

                {filteredProducts.length === 0 ? (
                    <div className="flex min-h-[250px] flex-col items-center justify-center p-5 text-center">
                        <Package size={36} className="text-gray-300" />

                        <h3 className="mt-3 font-semibold text-gray-800">
                            No products found
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Try changing your search or filters.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Desktop table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[850px] text-left">
                                <thead className="bg-gray-50">
                                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                        <th className="px-5 py-4">Product</th>
                                        <th className="px-5 py-4">SKU</th>
                                        <th className="px-5 py-4">Category</th>
                                        <th className="px-5 py-4">Price</th>
                                        <th className="px-5 py-4">Stock</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {paginatedProducts.map((product) => {
                                        const stockStatus = getStockStatus(product.stock);

                                        return (
                                            <tr
                                                key={product.id}
                                                className="transition hover:bg-gray-50/70"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img
                                                            src={product.image}
                                                            alt={product.name}
                                                            className="h-12 w-12 rounded-xl border border-gray-100 bg-gray-50 object-cover"
                                                        />

                                                        <span className="max-w-[210px] text-sm font-semibold text-gray-900">
                                                            {product.name}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-500">
                                                    {product.sku}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-600">
                                                    {product.category}
                                                </td>

                                                <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                                                    {formatCurrency(product.price)}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stockStatus.className}`}>
                                                        {product.stock}
                                                        {' · '}
                                                        {stockStatus.label}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                        product.status === 'Active'
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-gray-100 text-gray-600'
                                                    }`}>
                                                        {product.status}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex justify-end gap-1">
                                                        <ActionButton
                                                            icon={Eye}
                                                            title="View"
                                                            onClick={() =>
                                                                toast.info('Product details will be implemented later')
                                                            }
                                                        />

                                                        <ActionButton
                                                            icon={Pencil}
                                                            title="Edit"
                                                            onClick={() =>
                                                                toast.info('Product editing will be implemented later')
                                                            }
                                                        />

                                                        <ActionButton
                                                            icon={Trash2}
                                                            title="Delete"
                                                            danger
                                                            onClick={() =>
                                                                setDeleteProduct(product)
                                                            }
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile product cards */}
                        <div className="divide-y divide-gray-100 md:hidden">
                            {paginatedProducts.map((product) => {
                                const stockStatus = getStockStatus(product.stock);

                                return (
                                    <div key={product.id} className="space-y-3 p-4">
                                        <div className="flex gap-3">
                                            <img
                                                src={product.image}
                                                alt={product.name}
                                                className="h-20 w-20 rounded-xl border border-gray-100 object-cover"
                                            />

                                            <div className="min-w-0 flex-1">
                                                <h3 className="text-sm font-semibold text-gray-900">
                                                    {product.name}
                                                </h3>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    {product.sku} · {product.category}
                                                </p>

                                                <p className="mt-2 font-bold text-gray-900">
                                                    {formatCurrency(product.price)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stockStatus.className}`}>
                                                {product.stock} · {stockStatus.label}
                                            </span>

                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                product.status === 'Active'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-gray-100 text-gray-600'
                                            }`}>
                                                {product.status}
                                            </span>
                                        </div>

                                        <div className="flex gap-2 border-t border-gray-100 pt-3">
                                            <button
                                                onClick={() => toast.info('Product details will be implemented later')}
                                                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 py-2 text-xs font-semibold text-gray-700"
                                            >
                                                <Eye size={14} />
                                                View
                                            </button>

                                            <button
                                                onClick={() => toast.info('Product editing will be implemented later')}
                                                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 py-2 text-xs font-semibold text-gray-700"
                                            >
                                                <Pencil size={14} />
                                                Edit
                                            </button>

                                            <button
                                                onClick={() => setDeleteProduct(product)}
                                                className="flex items-center justify-center rounded-lg border border-red-100 px-3 py-2 text-red-600"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}

                {/* Pagination */}
                {filteredProducts.length > 0 && (
                    <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-xs text-gray-500">
                            Showing {((currentPage - 1) * itemsPerPage) + 1}–{Math.min(currentPage * itemsPerPage, filteredProducts.length)} of {filteredProducts.length}
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage((page) => page - 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 disabled:opacity-40"
                            >
                                <ChevronLeft size={15} />
                                Previous
                            </button>

                            <span className="text-xs text-gray-600">
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                disabled={currentPage >= totalPages}
                                onClick={() => setCurrentPage((page) => page + 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 disabled:opacity-40"
                            >
                                Next
                                <ChevronRight size={15} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Demo delete confirmation */}
            {deleteProduct && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                            <Trash2 size={22} />
                        </div>

                        <h3 className="mt-4 text-lg font-bold text-gray-900">
                            Delete product?
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-gray-500">
                            Are you sure you want to delete
                            {' '}
                            <span className="font-semibold text-gray-800">
                                {deleteProduct.name}
                            </span>
                            ? This will remove it from this demo page only.
                        </p>

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                onClick={() => setDeleteProduct(null)}
                                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleDelete}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                            >
                                Delete Product
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({ title, value, icon: Icon, iconClass }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm text-gray-500">
                        {title}
                    </p>

                    <h2 className="mt-2 text-2xl font-bold text-gray-900">
                        {value}
                    </h2>
                </div>

                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClass}`}>
                    <Icon size={22} />
                </div>
            </div>
        </div>
    );
}

function ActionButton({ icon: Icon, title, onClick, danger = false }) {
    return (
        <button
            type="button"
            title={title}
            onClick={onClick}
            className={`rounded-lg p-2 transition ${
                danger
                    ? 'text-gray-400 hover:bg-red-50 hover:text-red-600'
                    : 'text-gray-400 hover:bg-emerald-50 hover:text-emerald-700'
            }`}
        >
            <Icon size={16} />
        </button>
    );
}
