
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';

import {
    Plus,
    Search,
    Tags,
    Pencil,
    Trash2,
    X,
    RefreshCw,
    UploadCloud,
    Image as ImageIcon,
    Loader2,
} from 'lucide-react';

import {
    getAdminBrands,
    createAdminBrand,
    updateAdminBrand,
    deleteAdminBrand,
    uploadAdminImage,
} from '@/services/api';

const schema = yup.object({
    name: yup.string()
        .trim()
        .min(2, 'Enter at least 2 characters')
        .max(60)
        .required('Brand name is required'),

    description: yup.string().max(500),

    logo: yup.string()
        .trim()
        .url('Enter a valid logo URL')
        .nullable()
        .transform((value) => value === '' ? null : value),

    isActive: yup.boolean().default(true),
});

const defaults = {
    name: '',
    description: '',
    logo: '',
    isActive: true,
};

const field =
    'mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export default function AdminBrandsPage() {
    const [brands, setBrands] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [localPreview, setLocalPreview] = useState('');

    const fileInputRef = useRef(null);
    const previewObjectUrl = useRef(null);

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(schema),
        defaultValues: defaults,
    });

    const logo = watch('logo');
    const imagePreview = logo || localPreview;

    // Clean up temporary preview URL.
    useEffect(() => {
        return () => {
            if (previewObjectUrl.current) {
                URL.revokeObjectURL(previewObjectUrl.current);
            }
        };
    }, []);

    const clearLocalPreview = () => {
        if (previewObjectUrl.current) {
            URL.revokeObjectURL(previewObjectUrl.current);
            previewObjectUrl.current = null;
        }

        setLocalPreview('');
    };

    // Load brands.
    const load = async () => {
        setLoading(true);

        try {
            const response = await getAdminBrands();

            if (!response?.success) {
                throw new Error(response?.message || 'Unable to load brands');
            }

            setBrands(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (error) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Unable to load brands'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const filtered = useMemo(() => {
        return brands.filter((item) =>
            !search.trim() ||
            item.name?.toLowerCase().includes(search.trim().toLowerCase())
        );
    }, [brands, search]);

    const openCreate = () => {
        setEditing(null);
        clearLocalPreview();
        reset(defaults);
        setModal(true);
    };

    const openEdit = (item) => {
        setEditing(item);
        clearLocalPreview();

        reset({
            name: item.name || '',
            description: item.description || '',
            logo: item.logo || '',
            isActive: item.isActive !== false,
        });

        setModal(true);
    };

    // Upload logo to Cloudinary.
    const handleImageUpload = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
        ];

        if (!allowedTypes.includes(file.type)) {
            toast.error('Only JPG, PNG, WEBP and GIF images are allowed.');
            event.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image size must be less than 5 MB.');
            event.target.value = '';
            return;
        }

        clearLocalPreview();

        const objectUrl = URL.createObjectURL(file);
        previewObjectUrl.current = objectUrl;
        setLocalPreview(objectUrl);

        setUploadingImage(true);

        try {
            const response = await uploadAdminImage(file, 'brands');
            const uploadedUrl = response?.data?.url;

            if (!response?.success || !uploadedUrl) {
                throw new Error(response?.message || 'Logo upload failed');
            }

            setValue('logo', uploadedUrl, {
                shouldValidate: true,
                shouldDirty: true,
            });

            clearLocalPreview();

            toast.success('Brand logo uploaded successfully!');
        } catch (error) {
            clearLocalPreview();

            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Unable to upload brand logo'
            );
        } finally {
            setUploadingImage(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const removeLogo = () => {
        clearLocalPreview();

        setValue('logo', '', {
            shouldValidate: true,
            shouldDirty: true,
        });
    };

    // Create or update brand.
    const submit = async (values) => {
        if (uploadingImage) {
            toast.error('Please wait until the logo upload finishes.');
            return;
        }

        setSaving(true);

        const payload = {
            name: values.name.trim(),
            description: values.description?.trim() || '',
            logo: values.logo?.trim() || '',
            isActive: Boolean(values.isActive),
        };

        try {
            const response = editing
                ? await updateAdminBrand(editing._id, payload)
                : await createAdminBrand(payload);

            if (!response?.success) {
                throw new Error(response?.message || 'Unable to save brand');
            }

            toast.success(response.message || 'Brand saved successfully');

            setModal(false);
            setEditing(null);
            clearLocalPreview();
            reset(defaults);

            await load();
        } catch (error) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Brand could not be saved'
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete brand.
    const remove = async () => {
        if (!deleting) return;

        try {
            const response = await deleteAdminBrand(deleting._id);

            if (!response?.success) {
                throw new Error(response?.message || 'Delete failed');
            }

            setBrands((items) =>
                items.filter((item) => item._id !== deleting._id)
            );

            setDeleting(null);
            toast.success('Brand deleted successfully');
        } catch (error) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Unable to delete brand'
            );
        }
    };

    const activeBrands = brands.filter(
        (item) => item.isActive !== false
    ).length;

    const inactiveBrands = brands.length - activeBrands;

    return (
        <div className="space-y-7">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                        Catalogue management
                    </p>

                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        Brands
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage product brands, descriptions and logos.
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={load}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>

                    <button
                        onClick={openCreate}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        <Plus size={18} />
                        Add Brand
                    </button>
                </div>
            </div>

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <p className="text-sm font-medium text-gray-500">
                        Total brands
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {brands.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <p className="text-sm font-medium text-gray-500">
                        Active brands
                    </p>
                    <p className="mt-2 text-2xl font-bold text-emerald-600">
                        {activeBrands}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <p className="text-sm font-medium text-gray-500">
                        Inactive brands
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-500">
                        {inactiveBrands}
                    </p>
                </div>
            </div>

            {/* Search */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="relative max-w-xl">
                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search brands..."
                        className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                </div>
            </div>

            {/* Brand catalogue */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">
                        Brand catalogue
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                        {filtered.length} brands
                    </p>
                </div>

                {loading ? (
                    <div className="p-12 text-center text-sm text-gray-500">
                        Loading brands...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <Tags
                            size={34}
                            className="mx-auto text-gray-300"
                        />

                        <p className="mt-3 font-medium text-gray-700">
                            No brands found
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            Add a brand or change your search.
                        </p>

                        <button
                            onClick={openCreate}
                            className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white"
                        >
                            Add Brand
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left">
                            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-5 py-4">Brand</th>
                                    <th className="px-5 py-4">Slug</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4 text-right">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filtered.map((item) => (
                                    <tr
                                        key={item._id}
                                        className="transition hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                {item.logo ? (
                                                    <img
                                                        src={item.logo}
                                                        alt={item.name}
                                                        className="h-11 w-11 rounded-lg border border-gray-100 bg-white object-contain p-1"
                                                    />
                                                ) : (
                                                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                                                        <Tags size={18} />
                                                    </span>
                                                )}

                                                <div>
                                                    <p className="font-semibold text-gray-900">
                                                        {item.name}
                                                    </p>

                                                    <p className="mt-1 max-w-sm truncate text-xs text-gray-400">
                                                        {item.description || 'No description'}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-500">
                                            {item.slug || '—'}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                    item.isActive
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : 'bg-gray-100 text-gray-600'
                                                }`}
                                            >
                                                {item.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEdit(item)}
                                                    title="Edit brand"
                                                    className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-100"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    onClick={() => setDeleting(item)}
                                                    title="Delete brand"
                                                    className="rounded-lg border border-red-100 p-2 text-red-600 transition hover:bg-red-50"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add / Edit modal */}
            {modal && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/60 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !saving &&
                            !uploadingImage
                        ) {
                            setModal(false);
                            clearLocalPreview();
                        }
                    }}
                >
                    <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    {editing ? 'Edit Brand' : 'Add Brand'}
                                </h2>

                                <p className="mt-1 text-xs text-gray-500">
                                    Enter brand information and add its logo.
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setModal(false);
                                    clearLocalPreview();
                                }}
                                disabled={saving || uploadingImage}
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit(submit)}
                            noValidate
                            className="space-y-5 p-5"
                        >
                            {/* Brand name */}
                            <label className="block text-sm font-medium text-gray-700">
                                Brand name *

                                <input
                                    {...register('name')}
                                    className={field}
                                    placeholder="e.g. Nike"
                                />

                                {errors.name && (
                                    <span className="mt-1 block text-xs text-red-600">
                                        {errors.name.message}
                                    </span>
                                )}
                            </label>

                            {/* Brand logo */}
                            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
                                <div className="mb-4">
                                    <h3 className="font-semibold text-gray-900">
                                        Brand logo
                                    </h3>

                                    <p className="mt-1 text-xs text-gray-500">
                                        Upload a logo from your device or enter an image URL.
                                    </p>
                                </div>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    onChange={handleImageUpload}
                                    disabled={uploadingImage}
                                    className="hidden"
                                />

                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploadingImage}
                                    className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-6 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {uploadingImage ? (
                                        <Loader2
                                            className="mb-2 animate-spin text-emerald-600"
                                            size={30}
                                        />
                                    ) : (
                                        <UploadCloud
                                            className="mb-2 text-emerald-600"
                                            size={30}
                                        />
                                    )}

                                    <span className="text-sm font-semibold text-gray-800">
                                        {uploadingImage
                                            ? 'Uploading logo...'
                                            : 'Choose logo from your device'}
                                    </span>

                                    <span className="mt-1 text-xs text-gray-500">
                                        JPG, PNG, WEBP or GIF · Maximum 5 MB
                                    </span>
                                </button>

                                <div className="my-4 flex items-center gap-3">
                                    <div className="h-px flex-1 bg-gray-200" />
                                    <span className="text-xs font-medium text-gray-400">
                                        OR
                                    </span>
                                    <div className="h-px flex-1 bg-gray-200" />
                                </div>

                                <label className="block text-sm font-medium text-gray-700">
                                    Enter logo URL

                                    <input
                                        {...register('logo')}
                                        type="url"
                                        className={field}
                                        placeholder="https://example.com/logo.png"
                                    />
                                </label>

                                {errors.logo && (
                                    <span className="mt-1 block text-xs text-red-600">
                                        {errors.logo.message}
                                    </span>
                                )}

                                {imagePreview && (
                                    <div className="mt-4 rounded-xl border border-gray-200 bg-white p-3">
                                        <div className="mb-3 flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                                <ImageIcon
                                                    size={16}
                                                    className="text-emerald-600"
                                                />
                                                Logo preview
                                            </div>

                                            <button
                                                type="button"
                                                onClick={removeLogo}
                                                disabled={uploadingImage}
                                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                            >
                                                <Trash2 size={14} />
                                                Remove
                                            </button>
                                        </div>

                                        <img
                                            src={imagePreview}
                                            alt="Brand logo preview"
                                            className="h-36 w-full rounded-lg bg-gray-50 object-contain p-2"
                                            onError={(event) => {
                                                event.currentTarget.style.display = 'none';
                                            }}
                                        />

                                        {uploadingImage && (
                                            <p className="mt-2 text-xs text-emerald-600">
                                                Please wait while your logo is uploading.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Description */}
                            <label className="block text-sm font-medium text-gray-700">
                                Description

                                <textarea
                                    rows={3}
                                    {...register('description')}
                                    className={field}
                                    placeholder="About this brand..."
                                />

                                {errors.description && (
                                    <span className="mt-1 block text-xs text-red-600">
                                        {errors.description.message}
                                    </span>
                                )}
                            </label>

                            {/* Active status */}
                            <label className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                                <input
                                    type="checkbox"
                                    {...register('isActive')}
                                    className="h-4 w-4 accent-emerald-600"
                                />

                                <span>
                                    <span className="block font-semibold">
                                        Brand is active
                                    </span>
                                    <span className="mt-0.5 block text-xs text-gray-500">
                                        Active brands can be displayed in the store.
                                    </span>
                                </span>
                            </label>

                            {/* Actions */}
                            <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-5 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setModal(false);
                                        clearLocalPreview();
                                    }}
                                    disabled={saving || uploadingImage}
                                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving || uploadingImage}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Saving...
                                        </>
                                    ) : editing ? (
                                        'Save Changes'
                                    ) : (
                                        'Create Brand'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete confirmation */}
            {deleting && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <Trash2 size={20} />
                        </div>

                        <h2 className="mt-4 text-lg font-bold text-gray-900">
                            Delete brand?
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                            Delete <strong>{deleting.name}</strong>?
                            A brand assigned to products cannot be deleted.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setDeleting(null)}
                                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={remove}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                            >
                                Delete Brand
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
