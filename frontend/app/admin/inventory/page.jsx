
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle,
  Plus,
  Minus,
  Pencil,
  ChevronLeft,
  ChevronRight,
  X,
  Boxes,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { getAdminProducts, updateAdminProductStock } from '@/services/api';



const ITEMS_PER_PAGE = 5;

const getStockStatus = (item) => {
  if (item.stock === 0) return 'Out of Stock';
  if (item.stock <= item.threshold) return 'Low Stock';
  return 'In Stock';
};

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState(null);
  const [stockValue, setStockValue] = useState('');

  const loadInventory = async () => {
    setLoading(true);
    try {
      const response = await getAdminProducts({ limit: 100 });
      if (!response?.success) throw new Error(response?.message || 'Unable to load inventory');
      setInventory((response.data || []).map((product) => ({
        id: product._id, _id: product._id, name: product.name, sku: product.variants?.[0]?.sku || product.slug,
        category: product.category?.name || 'Uncategorised', stock: Number(product.stock) || 0,
        price: Number(product.discountedPrice || product.price) || 0, threshold: 10, hasVariants: Boolean(product.variants?.length),
      })));
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to load inventory'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadInventory(); }, []);

  const stats = useMemo(() => ({
    products: inventory.length,
    totalStock: inventory.reduce((sum, item) => sum + item.stock, 0),
    lowStock: inventory.filter(
      (item) => item.stock > 0 && item.stock <= item.threshold
    ).length,
    outOfStock: inventory.filter((item) => item.stock === 0).length,
  }), [inventory]);

  const categories = [
    'All',
    ...new Set(inventory.map((item) => item.category)),
  ];

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const searchMatch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase());

      const categoryMatch =
        categoryFilter === 'All' || item.category === categoryFilter;

      const status = getStockStatus(item);
      const stockMatch =
        stockFilter === 'All' || status === stockFilter;

      return searchMatch && categoryMatch && stockMatch;
    });
  }, [inventory, search, categoryFilter, stockFilter]);

  const totalPages = Math.ceil(
    filteredInventory.length / ITEMS_PER_PAGE
  );

  const paginatedInventory = filteredInventory.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const openStockModal = (item) => {
    setSelectedItem(item);
    setStockValue(String(item.stock));
  };

  const updateStock = async () => {
    const value = Number(stockValue);
    if (stockValue.trim() === '' || !Number.isInteger(value) || value < 0) {
      toast.error('Please enter a valid stock quantity'); return;
    }
    if (!selectedItem?._id) return;
    setSaving(true);
    try {
      const response = await updateAdminProductStock(selectedItem._id, value);
      if (!response?.success) throw new Error(response?.message || 'Stock update failed');
      setInventory((prev) => prev.map((item) => item.id === selectedItem.id ? { ...item, stock: value } : item));
      toast.success('Stock updated successfully'); setSelectedItem(null); setStockValue('');
    } catch (error) { toast.error(error?.response?.data?.message || error.message || 'Unable to update stock'); }
    finally { setSaving(false); }
  };

  const changeStock = (amount) => {
    setStockValue((prev) =>
      String(Math.max(0, Number(prev || 0) + amount))
    );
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

  const StockBadge = ({ item }) => {
    const status = getStockStatus(item);

    const styles = {
      'In Stock': 'bg-green-50 text-green-700',
      'Low Stock': 'bg-orange-50 text-orange-700',
      'Out of Stock': 'bg-red-50 text-red-700',
    };

    return (
      <span
        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor product stock and manage inventory levels
          </p>
        </div>

        <div className="flex flex-wrap gap-2"><Link href="/admin/inventory/history" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">View stock history</Link><p className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-500">Update stock from each product row</p></div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Products"
          value={stats.products}
          icon={Package}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Total Stock Units"
          value={stats.totalStock}
          icon={Boxes}
          color="bg-purple-50 text-purple-600"
        />
        <StatCard
          title="Low Stock Products"
          value={stats.lowStock}
          icon={AlertTriangle}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Out of Stock"
          value={stats.outOfStock}
          icon={XCircle}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* Low Stock Alert */}
      {stats.lowStock + stats.outOfStock > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <AlertTriangle
            size={20}
            className="mt-0.5 shrink-0 text-orange-600"
          />
          <div>
            <p className="font-semibold text-orange-800">
              Inventory attention required
            </p>
            <p className="mt-1 text-sm text-orange-700">
              {stats.lowStock} product(s) have low stock and{' '}
              {stats.outOfStock} product(s) are out of stock.
            </p>
          </div>
        </div>
      )}

      {loading && <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">Loading inventory from products...</p>}

      {/* Inventory Table */}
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
              style={{outline:'none'}}
              placeholder="Search product or SKU..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === 'All' ? 'All Categories' : category}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            >
              <option value="All">All Stock Status</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Product
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Category
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Price
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Available Stock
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
              {paginatedInventory.map((item) => (
                <tr key={item.id} className="transition hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      SKU: {item.sku}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-600">
                    {item.category}
                  </td>

                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    ₹{item.price.toLocaleString('en-IN')}
                  </td>

                  <td className="px-6 py-4">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {item.stock} units
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Alert below {item.threshold}
                      </p>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <StockBadge item={item} />
                  </td>

                  <td className="px-6 py-4 text-right">
                    {item.hasVariants ? <Link href="/admin/products" className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"><Pencil size={15} />Edit options</Link> : <button onClick={() => openStockModal(item)} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"><Pencil size={15} />Update Stock</button>}
                  </td>
                </tr>
              ))}

              {paginatedInventory.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Package
                      className="mx-auto text-gray-300"
                      size={36}
                    />
                    <p className="mt-3 font-medium text-gray-700">
                      No inventory found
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
          {paginatedInventory.map((item) => (
            <div key={item.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    SKU: {item.sku}
                  </p>
                </div>
                <StockBadge item={item} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500">Category</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {item.category}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Price</p>
                  <p className="mt-1 font-medium text-gray-800">
                    ₹{item.price.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Available Stock</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {item.stock} units
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Stock Alert</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {item.threshold} units
                  </p>
                </div>
              </div>

              {item.hasVariants ? <Link href="/admin/products" className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"><Pencil size={15} />Edit option stock</Link> : <button onClick={() => openStockModal(item)} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"><Pencil size={15} />Update Stock</button>}
            </div>
          ))}

          {paginatedInventory.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No inventory found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredInventory.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredInventory.length
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">
              {filteredInventory.length}
            </strong>{' '}
            products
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

      {/* Update Stock Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Update Stock
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedItem.name}
                </p>
              </div>

              <button
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Available Quantity
              </label>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => changeStock(-1)}
                  className="rounded-lg border border-gray-200 p-2.5 text-gray-600 hover:bg-gray-50"
                >
                  <Minus size={18} />
                </button>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={stockValue}
                  onChange={(e) => setStockValue(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-center font-semibold text-gray-900 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                />

                <button
                  onClick={() => changeStock(1)}
                  className="rounded-lg border border-gray-200 p-2.5 text-gray-600 hover:bg-gray-50"
                >
                  <Plus size={18} />
                </button>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Low-stock alert threshold: {selectedItem.threshold} units
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setSelectedItem(null)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={updateStock}
                disabled={saving}
                className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
