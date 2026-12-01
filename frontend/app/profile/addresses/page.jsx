
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Home,
  Building2,
  Star,
  MapPin,
} from 'lucide-react';

import PageHeader from '@/components/ui/PageHeader';
import AccountSidebar from '@/components/ui/AccountSidebar';

import {
  getAddresses,
  addNewAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '@/services/api';

import { toast } from 'sonner';

import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';

// Initial form values
const initialForm = {
  firstName: '',
  lastName: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
  phone: '',
  isDefault: false,
};

// Yup validation schema
const addressSchema = yup.object({
  firstName: yup
    .string()
    .trim()
    .required('First name is required')
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name cannot exceed 50 characters'),

  lastName: yup
    .string()
    .trim()
    .required('Last name is required')
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name cannot exceed 50 characters'),

  address: yup
    .string()
    .trim()
    .required('Street address is required')
    .max(200, 'Address cannot exceed 200 characters'),

  city: yup
    .string()
    .trim()
    .required('City is required'),

  state: yup
    .string()
    .trim()
    .required('State is required'),

  postalCode: yup
    .string()
    .trim()
    .required('Postal code is required')
    .matches(
      /^[a-zA-Z0-9 -]{3,12}$/,
      'Enter a valid postal code'
    ),

  country: yup
    .string()
    .trim()
    .required('Country is required'),

  phone: yup
    .string()
    .trim()
    .required('Phone number is required')
    .matches(
      /^\+?[0-9\s()-]{7,20}$/,
      'Enter a valid phone number'
    ),

  isDefault: yup.boolean(),
});

export default function AddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // React Hook Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(addressSchema),
    defaultValues: initialForm,
  });

  // Fetch all addresses
  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);

      const res = await getAddresses();

      if (res.success) {
        setAddresses(res.data || []);
      } else {
        toast.error(res.message || 'Failed to fetch addresses');
      }

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Failed to fetch addresses'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // Open add address modal
  const handleAdd = () => {
    setEditingId(null);
    reset(initialForm);
    setIsModalOpen(true);
  };

  // Open edit address modal
  const handleEdit = (address) => {
    setEditingId(address._id);

    reset({
      firstName: address.firstName || '',
      lastName: address.lastName || '',
      address: address.address || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || '',
      phone: address.phone || '',
      isDefault: address.isDefault || false,
    });

    setIsModalOpen(true);
  };

  // Close modal
  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    reset(initialForm);
  };

  // Add or update address
  const handleSubmitAddress = async (data) => {
    try {
      setSaving(true);

      let res;

      if (editingId) {
        res = await updateAddress(editingId, data);
      } else {
        res = await addNewAddress(data);
      }

      if (!res.success) {
        toast.error(res.message || 'Failed to save address');
        return;
      }

      toast.success(
        editingId
          ? 'Address updated successfully'
          : 'Address added successfully'
      );

      closeModal();

      await fetchAddresses();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Failed to save address'
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete address
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this address?'
    );

    if (!confirmed) return;

    try {
      const res = await deleteAddress(id);

      if (!res.success) {
        toast.error(res.message || 'Failed to delete address');
        return;
      }

      toast.success('Address deleted successfully');

      await fetchAddresses();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Failed to delete address'
      );
    }
  };

  // Set default address
  const handleSetDefault = async (id) => {
    try {
      const res = await setDefaultAddress(id);

      if (!res.success) {
        toast.error(
          res.message || 'Failed to update default address'
        );
        return;
      }

      toast.success('Default address updated');

      await fetchAddresses();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Failed to update default address'
      );
    }
  };

  // Close modal using Escape key
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Addresses"
        crumbs={[
          { label: 'Account', href: '/profile' },
          { label: 'Addresses' },
        ]}
      />

      <div className="container-x py-10">
        <div className="flex flex-col gap-8 md:flex-row">

          <AccountSidebar active="/profile/addresses" />

          <div className="card min-w-0 flex-grow p-6 sm:p-8">

            {/* Header */}
            <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-center">

              <h2 className="text-xl font-semibold">
                Saved addresses
              </h2>

              <button
                onClick={handleAdd}
                className="btn-dark !px-5 !py-2.5"
              >
                <Plus className="h-4 w-4" />
                Add address
              </button>
            </div>

            {/* Loading */}
            {loading ? (

              <div className="py-16 text-center text-ink-soft">
                Loading addresses...
              </div>

            ) : addresses.length === 0 ? (

              /* Empty state */
              <div className="py-16 text-center">

                <MapPin className="mx-auto h-12 w-12 text-ink-mute" />

                <h3 className="mt-4 text-lg font-semibold">
                  No addresses found
                </h3>

                <p className="mt-2 text-sm text-ink-soft">
                  Add your first delivery address.
                </p>

                <button
                  onClick={handleAdd}
                  className="btn-primary mt-5"
                >
                  <Plus className="h-4 w-4" />
                  Add address
                </button>

              </div>

            ) : (

              /* Address cards */
              <div className="grid gap-5 lg:grid-cols-2">

                {addresses.map((a) => (

                  <div
                    key={a._id}
                    className={`relative flex flex-col rounded-2xl border p-6 transition hover:shadow-md ${a.isDefault
                        ? 'border-brand-500 bg-brand-50/40'
                        : 'border-line bg-white'
                      }`}
                  >

                    {/* Default badge */}
                    {a.isDefault && (
                      <span className="absolute right-5 top-5 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                        Default
                      </span>
                    )}

                    {/* Address icon */}
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 ring-1 ring-line">
                      {a.isDefault ? (
                        <Home className="h-5 w-5" />
                      ) : (
                        <Building2 className="h-5 w-5" />
                      )}
                    </span>

                    {/* Name */}
                    <h3 className="mt-4 font-sans text-lg font-semibold">
                      {a.firstName} {a.lastName}
                    </h3>

                    {/* Address details */}
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">

                      <span className="block">
                        {a.address}
                      </span>

                      <span className="block">
                        {a.city}, {a.state} - {a.postalCode}
                      </span>

                      <span className="block">
                        {a.country}
                      </span>

                      <span className="mt-1 block">
                        {a.phone}
                      </span>

                    </p>

                    {/* Actions */}
                    <div className="mt-5 flex flex-wrap gap-5 border-t border-line pt-4 text-sm font-medium">

                      <button
                        onClick={() => handleEdit(a)}
                        className="flex items-center gap-1.5 text-brand-600 hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(a._id)}
                        className="flex items-center gap-1.5 text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>

                      {!a.isDefault && (
                        <button
                          onClick={() => handleSetDefault(a._id)}
                          className="flex items-center gap-1.5 text-ink-soft hover:text-brand-600"
                        >
                          <Star className="h-3.5 w-3.5" />
                          Set default
                        </button>
                      )}

                    </div>
                  </div>

                ))}

                {/* Add new address card */}
                <button
                  onClick={handleAdd}
                  className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line text-ink-mute transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-600"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand">
                    <Plus className="h-6 w-6" />
                  </span>

                  <span className="mt-3 text-sm font-semibold">
                    Add a new address
                  </span>
                </button>

              </div>
            )}

          </div>
        </div>
      </div>

      {/* Add / Edit Address Modal */}
      {isModalOpen && (

        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >

          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeModal}
          />

          <div className="animate-pop-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">

            {/* Modal header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white p-6">

              <h2 className="text-xl font-semibold">
                {editingId ? 'Edit address' : 'Add new address'}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="rounded-full p-2 text-ink-mute transition hover:bg-sand hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit(handleSubmitAddress)}
              className="space-y-5 p-6"
            >

              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="field-label">
                    First name
                  </label>

                  <input
                    type="text"
                    placeholder="First name"
                    className="field"
                    {...register('firstName')}
                  />

                  {errors.firstName && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.firstName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="field-label">
                    Last name
                  </label>

                  <input
                    type="text"
                    placeholder="Last name"
                    className="field"
                    {...register('lastName')}
                  />

                  {errors.lastName && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.lastName.message}
                    </p>
                  )}
                </div>

              </div>

              <div>
                <label className="field-label">
                  Street address
                </label>

                <input
                  type="text"
                  placeholder="Street address"
                  className="field"
                  {...register('address')}
                />

                {errors.address && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.address.message}
                  </p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="field-label">
                    City
                  </label>

                  <input
                    type="text"
                    placeholder="City"
                    className="field"
                    {...register('city')}
                  />

                  {errors.city && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.city.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="field-label">
                    State
                  </label>

                  <input
                    type="text"
                    placeholder="State"
                    className="field"
                    {...register('state')}
                  />

                  {errors.state && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.state.message}
                    </p>
                  )}
                </div>

              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="field-label">
                    Postal code
                  </label>

                  <input
                    type="text"
                    placeholder="Postal code"
                    className="field"
                    {...register('postalCode')}
                  />

                  {errors.postalCode && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.postalCode.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="field-label">
                    Country
                  </label>

                  <input
                    type="text"
                    placeholder="Country"
                    className="field"
                    {...register('country')}
                  />

                  {errors.country && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.country.message}
                    </p>
                  )}
                </div>

              </div>

              <div>
                <label className="field-label">
                  Phone number
                </label>

                <input
                  type="tel"
                  placeholder="Phone number"
                  className="field"
                  {...register('phone')}
                />

                {errors.phone && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              {/* Default checkbox */}
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-soft">

                <input
                  type="checkbox"
                  className="h-4 w-4 rounded accent-[#24543f]"
                  {...register('isDefault')}
                />

                Set as default address

              </label>

              {/* Buttons */}
              <div className="flex justify-end gap-3 border-t border-line pt-5">

                <button
                  type="button"
                  onClick={closeModal}
                  className="btn !text-ink-soft hover:bg-sand"
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update address'
                      : 'Save address'
                  }
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </>
  );
}
