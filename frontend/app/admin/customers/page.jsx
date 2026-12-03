
'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  Users,
  UserCheck,
  UserX,
  ShoppingBag,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
} from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_CUSTOMERS = [
  {
    id: 'CUS-1001',
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    phone: '+91 9876543210',
    city: 'Delhi',
    status: 'Active',
    orders: 12,
    totalSpent: 24999,
    joined: '2026-01-15',
  },
  {
    id: 'CUS-1002',
    name: 'Priya Verma',
    email: 'priya@example.com',
    phone: '+91 9876543211',
    city: 'Mumbai',
    status: 'Active',
    orders: 8,
    totalSpent: 18499,
    joined: '2026-02-20',
  },
  {
    id: 'CUS-1003',
    name: 'Amit Kumar',
    email: 'amit@example.com',
    phone: '+91 9876543212',
    city: 'Lucknow',
    status: 'Inactive',
    orders: 3,
    totalSpent: 5999,
    joined: '2026-03-10',
  },
  {
    id: 'CUS-1004',
    name: 'Sneha Singh',
    email: 'sneha@example.com',
    phone: '+91 9876543213',
    city: 'Jaipur',
    status: 'Active',
    orders: 15,
    totalSpent: 45999,
    joined: '2026-03-18',
  },
  {
    id: 'CUS-1005',
    name: 'Vikas Gupta',
    email: 'vikas@example.com',
    phone: '+91 9876543214',
    city: 'Pune',
    status: 'Blocked',
    orders: 2,
    totalSpent: 2999,
    joined: '2026-04-05',
  },
  {
    id: 'CUS-1006',
    name: 'Neha Patel',
    email: 'neha@example.com',
    phone: '+91 9876543215',
    city: 'Ahmedabad',
    status: 'Active',
    orders: 6,
    totalSpent: 12499,
    joined: '2026-05-12',
  },
  {
    id: 'CUS-1007',
    name: 'Rohan Mehta',
    email: 'rohan@example.com',
    phone: '+91 9876543216',
    city: 'Bengaluru',
    status: 'Inactive',
    orders: 1,
    totalSpent: 999,
    joined: '2026-06-22',
  },
  {
    id: 'CUS-1008',
    name: 'Anjali Gupta',
    email: 'anjali@example.com',
    phone: '+91 9876543217',
    city: 'Hyderabad',
    status: 'Active',
    orders: 10,
    totalSpent: 21999,
    joined: '2026-07-08',
  },
];

const ITEMS_PER_PAGE = 5;

const STATUS_STYLES = {
  Active: 'bg-green-50 text-green-700',
  Inactive: 'bg-gray-100 text-gray-600',
  Blocked: 'bg-red-50 text-red-700',
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const stats = useMemo(() => ({
    total: customers.length,
    active: customers.filter((c) => c.status === 'Active').length,
    inactive: customers.filter((c) => c.status === 'Inactive').length,
    blocked: customers.filter((c) => c.status === 'Blocked').length,
    orders: customers.reduce((sum, c) => sum + c.orders, 0),
  }), [customers]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const searchMatch =
        customer.id.toLowerCase().includes(search.toLowerCase()) ||
        customer.name.toLowerCase().includes(search.toLowerCase()) ||
        customer.email.toLowerCase().includes(search.toLowerCase()) ||
        customer.phone.toLowerCase().includes(search.toLowerCase()) ||
        customer.city.toLowerCase().includes(search.toLowerCase());

      const statusMatch =
        statusFilter === 'All' || customer.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [customers, search, statusFilter]);

  const totalPages = Math.ceil(
    filteredCustomers.length / ITEMS_PER_PAGE
  );

  const paginatedCustomers = filteredCustomers.slice(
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
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLES[status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      {status}
    </span>
  );

  const toggleCustomerStatus = (customer) => {
    const nextStatus =
      customer.status === 'Blocked' ? 'Active' : 'Blocked';

    setCustomers((previous) =>
      previous.map((item) =>
        item.id === customer.id
          ? { ...item, status: nextStatus }
          : item
      )
    );

    setSelectedCustomer((previous) =>
      previous?.id === customer.id
        ? { ...previous, status: nextStatus }
        : previous
    );

    toast.success(
      `${customer.name} ${nextStatus === 'Blocked' ? 'blocked' : 'unblocked'} successfully`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage customer accounts and view their activity
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Customers"
          value={stats.total}
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Active Customers"
          value={stats.active}
          icon={UserCheck}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Inactive Customers"
          value={stats.inactive}
          icon={UserX}
          color="bg-orange-50 text-orange-600"
        />
        <StatCard
          title="Total Orders"
          value={stats.orders}
          icon={ShoppingBag}
          color="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Customer Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {/* Search and Filter */}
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
              placeholder="Search name, email, phone, city..."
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
            <option value="All">All Customers</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Customer
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Contact
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Orders
                </th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Total Spent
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
              {paginatedCustomers.map((customer) => (
                <tr key={customer.id} className="transition hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                        {customer.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {customer.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {customer.id}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700">{customer.email}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {customer.phone}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm font-medium text-gray-700">
                    {customer.orders}
                  </td>

                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    ₹{customer.totalSpent.toLocaleString('en-IN')}
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={customer.status} />
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedCustomer(customer)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedCustomers.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Users
                      className="mx-auto text-gray-300"
                      size={36}
                    />
                    <p className="mt-3 font-medium text-gray-700">
                      No customers found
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
          {paginatedCustomers.map((customer) => (
            <div key={customer.id} className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 font-bold text-gray-600">
                    {customer.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {customer.name}
                    </p>
                    <p className="text-xs text-gray-500">{customer.id}</p>
                  </div>
                </div>
                <StatusBadge status={customer.status} />
              </div>

              <p className="text-sm text-gray-500">{customer.email}</p>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">
                  {customer.orders} orders
                </span>
                <strong className="text-gray-900">
                  ₹{customer.totalSpent.toLocaleString('en-IN')}
                </strong>
              </div>

              <button
                onClick={() => setSelectedCustomer(customer)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View Details
              </button>
            </div>
          ))}

          {paginatedCustomers.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              No customers found.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <strong className="text-gray-900">
              {filteredCustomers.length === 0
                ? 0
                : (currentPage - 1) * ITEMS_PER_PAGE + 1}
              -{Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredCustomers.length
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-gray-900">
              {filteredCustomers.length}
            </strong>{' '}
            customers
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

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Customer Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedCustomer.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-xl font-bold text-gray-600">
                {selectedCustomer.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedCustomer.name}
                </h3>
                <StatusBadge status={selectedCustomer.status} />
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3">
                <Mail size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email Address</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Phone Number</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">City</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.city}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays size={18} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Joined Date</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedCustomer.joined}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-5">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Total Orders</p>
                  <p className="mt-2 text-xl font-bold text-gray-900">
                    {selectedCustomer.orders}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Total Spent</p>
                  <p className="mt-2 text-xl font-bold text-gray-900">
                    ₹{selectedCustomer.totalSpent.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button
                onClick={() => toggleCustomerStatus(selectedCustomer)}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                  selectedCustomer.status === 'Blocked'
                    ? 'border border-green-200 text-green-700 hover:bg-green-50'
                    : 'border border-red-200 text-red-700 hover:bg-red-50'
                }`}
              >
                {selectedCustomer.status === 'Blocked'
                  ? 'Unblock Customer'
                  : 'Block Customer'}
              </button>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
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
