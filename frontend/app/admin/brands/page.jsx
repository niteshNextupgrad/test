
'use client';

import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Tag,
  CheckCircle,
  XCircle,
  Package,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_BRANDS = [
  {
    id: 1,
    name: 'Apple',
    slug: 'apple',
    description: 'Premium smartphones and electronic devices',
    productCount: 18,
    status: 'Active',
  },
  {
    id: 2,
    name: 'Samsung',
    slug: 'samsung',
    description: 'Consumer electronics and smart devices',
    productCount: 25,
    status: 'Active',
  },
  {
    id: 3,
    name: 'Nike',
    slug: 'nike',
    description: 'Sportswear, footwear and accessories',
    productCount: 32,
    status: 'Active',
  },
  {
    id: 4,
    name: 'Adidas',
    slug: 'adidas',
    description: 'Sports and lifestyle products',
    productCount: 21,
    status: 'Active',
  },
  {
    id: 5,
    name: 'Puma',
    slug: 'puma',
    description: 'Sports footwear and clothing',
    productCount: 12,
    status: 'Inactive',
  },
  {
    id: 6,
    name: 'Sony',
    slug: 'sony',
    description: 'Audio, gaming and entertainment products',
    productCount: 14,
    status: 'Active',
  },
  {
    id: 7,
    name: 'Logitech',
    slug: 'logitech',
    description: 'Computer peripherals and accessories',
    productCount: 9,
    status: 'Inactive',
  },
];

const ITEMS_PER_PAGE = 5;

export default function BrandsPage() {
  const [brands, setBrands] = useState(INITIAL_BRANDS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBrand, setSelectedBrand] = useState(null);

  const stats = useMemo(() => ({
    total: brands.length,
    active: brands.filter((b) => b.status === 'Active').length,
    inactive: brands.filter((b) => b.status === 'Inactive').length,
    products: brands.reduce((sum, b) => sum + b.productCount, 0),
  }), [brands]);

  const filteredBrands = useMemo(() => {
    return brands.filter((brand) => {
      const searchMatch =
        brand.name.toLowerCase().includes(search.toLowerCase()) ||
        brand.slug.toLowerCase().includes(search.toLowerCase());

      const statusMatch =
        statusFilter === 'All' || brand.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [brands, search, statusFilter]);

  const totalPages = Math.ceil(filteredBrands.length / ITEMS_PER_PAGE);

  const paginatedBrands = filteredBrands.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleDelete = () => {
    if (!selectedBrand) return;

    setBrands((prev) =>
      prev.filter((brand) => brand.id !== selectedBrand.id)
    );

    toast.success('Brand deleted successfully');
    setSelectedBrand(null);
  };

  const handleAdd = () => {
    toast.info('Add brand form will be connected later');
  };

  const handleEdit = (brand) => {
    toast.info(`Edit brand: ${brand.name}`);
  };

  const handleView = (brand) => {
    toast.info(`Viewing brand: ${brand.name}`);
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
        status === 'Active'
          ? 'bg-green-50 text-green-700'
          : 'bg-gray-100 text-gray-600'
      }`}
    >
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
          status === 'Active' ? 'bg-green-500' : 'bg-gray-400'
        }`}
      />
      {status}
    </span>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Brands</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage the brands available in your store
          </p>
        </div>

        <button
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700"
        >
          <Plus size={18} />
          Add Brand
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Brands"
          value={stats.total}
          icon={Tag}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Active Brands"
          value={stats.active}
          icon={CheckCircle}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Inactive Brands"
          value={stats.inactive}
          icon={XCircle}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Products Under Brands"
          value={stats.products}
          icon={Package}
          color="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Brand Listing */}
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
              placeholder="Search brands..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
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
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Brand
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Slug
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Products
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {paginatedBrands.map((brand) => (
                <tr key={brand.id} className="transition hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 font-bold text-gray-700">
                        {brand.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {brand.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {brand.description}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-600">
                    {brand.slug}
                  </td>

                  <td className="px-6 py-4">
                    <span className="rounded-md bg-gray-100 px-2.5 py-1 text-sm font-medium text-gray-700">
                      {brand.productCount}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={brand.status} />
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleView(brand)}
                        title="View"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        onClick={() => handleEdit(brand)}
                        title="Edit"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-green-50 hover:text-green-600"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => setSelectedBrand(brand)}
                        title="Delete"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {paginatedBrands.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <Tag className="mx-auto text-gray-300" size={36} />
                    <p className="mt-3 font-medium text-gray-700">
                      No brands found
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
          {paginatedBrands.map((brand) => (
            <div key={brand.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 font-bold text-gray-700">
                    {brand.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {brand.name}
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">{brand.slug}</p>
                  </div>
                </div>
                <StatusBadge status={brand.status} />
              </div>

              <p className="text-sm text-gray-500">{brand.description}</p>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Products: <strong>{brand.productCount}</strong>
                </span>

                <div className="flex gap-1">
                  <button
                    onClick={() => handleView(brand)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                  >
                    <Eye size={17} />
                  </button>
                  <button
                    onClick={() => handleEdit(brand)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-green-50 hover:text-green-600"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => setSelectedBrand(brand)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {paginatedBrands.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No brands found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredBrands.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(currentPage * ITEMS_PER_PAGE, filteredBrands.length)}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">{filteredBrands.length}</strong>{' '}
            brands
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

      {/* Delete Confirmation */}
      {selectedBrand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Delete Brand
              </h2>
              <button
                onClick={() => setSelectedBrand(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mt-4 text-sm leading-6 text-gray-600">
              Are you sure you want to delete{' '}
              <strong className="text-gray-900">
                {selectedBrand.name}
              </strong>
              ? This will remove it from this demo list only.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setSelectedBrand(null)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}