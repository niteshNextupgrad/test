
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import {
    Plus, Search, Package, Boxes, AlertTriangle, IndianRupee,
    Pencil, Trash2, X, ImagePlus, RefreshCw, UploadCloud,
    Image as ImageIcon, Loader2
} from 'lucide-react';

import {
    getAdminProducts,
    createAdminProduct,
    updateAdminProduct,
    deleteAdminProduct,
    getAdminCategories,
    uploadAdminImage,
} from '@/services/api';

const schema = yup.object({
    name: yup.string().trim().min(2, 'Enter at least 2 characters').max(100).required('Product name is required'),
    description: yup.string().trim().min(10, 'Description must be at least 10 characters').max(3000).required('Description is required'),
    brand: yup.string().trim().min(2).max(60).required('Brand is required'),
    category: yup.string().required('Select a category'),
    price: yup.number().typeError('Enter a valid price').positive('Price must be greater than zero').required('Price is required'),
    discountedPrice: yup.number()
        .transform((value, original) => original === '' || original == null ? undefined : value)
        .nullable()
        .notRequired()
        .when('price', ([price], rule) =>
            rule.test(
                'discount-less',
                'Discounted price must be lower than regular price',
                (value) => value == null || value < Number(price)
            )
        ),
    stock: yup.number().typeError('Enter a valid stock quantity').integer('Stock must be a whole number').min(0, 'Stock cannot be negative').required('Stock is required'),
    imageUrl: yup.string().trim().url('Enter a valid image URL').required('Product image is required'),
    sku: yup.string().trim().max(50, 'SKU must be 50 characters or less').nullable(),
    isActive: yup.boolean().default(true),
});

const emptyForm = {
    name: '',
    description: '',
    brand: '',
    category: '',
    price: '',
    discountedPrice: '',
    stock: 0,
    imageUrl: '',
    sku: '',
    isActive: true,
};

const inputClass = 'mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

const money = (value) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

export default function AdminProductsPage() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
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
        clearErrors,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(schema),
        defaultValues: emptyForm,
    });

    const imageUrl = watch('imageUrl');

    const imagePreview = imageUrl || localPreview;

    // Clean up temporary browser preview URLs.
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

    const loadData = async () => {
        setLoading(true);

        try {
            const [productResponse, categoryResponse] = await Promise.all([
                getAdminProducts({ limit: 100 }),
                getAdminCategories(),
            ]);

            if (!productResponse?.success) {
                throw new Error(productResponse?.message || 'Could not load products');
            }

            setProducts(Array.isArray(productResponse.data) ? productResponse.data : []);

            setCategories(
                Array.isArray(categoryResponse?.data)
                    ? categoryResponse.data.filter((item) => item.isActive !== false)
                    : []
            );
        } catch (error) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Unable to load product data'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const filteredProducts = useMemo(() => {
        return products.filter((product) => {
            const value = search.trim().toLowerCase();

            return !value || [
                product.name,
                product.brand,
                product.slug,
                product.category?.name,
            ].some((item) =>
                String(item || '').toLowerCase().includes(value)
            );
        });
    }, [products, search]);

    const lowStock = products.filter(
        (item) => Number(item.stock) > 0 && Number(item.stock) <= 10
    ).length;

    const outOfStock = products.filter(
        (item) => Number(item.stock) === 0
    ).length;

    const totalStock = products.reduce(
        (sum, item) => sum + (Number(item.stock) || 0),
        0
    );

    const openCreate = () => {
        setEditing(null);
        clearLocalPreview();
        reset(emptyForm);
        setModalOpen(true);
    };

    const openEdit = (product) => {
        setEditing(product);
        clearLocalPreview();

        reset({
            name: product.name || '',
            description: product.description || '',
            brand: product.brand || '',
            category: product.category?._id || product.category || '',
            price: product.price ?? '',
            discountedPrice: product.discountedPrice ?? '',
            stock: product.stock ?? 0,
            imageUrl: product.images?.[0] || '',
            sku: product.variants?.[0]?.sku || '',
            isActive: product.isActive !== false,
        });

        setModalOpen(true);
    };

    // Upload image to Cloudinary.
    const handleImageUpload = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        // Validate file type.
        if (!file.type.startsWith('image/')) {
            toast.error('Please select a valid image file.');
            event.target.value = '';
            return;
        }

        // Match the backend's 5 MB limit.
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
            const response = await uploadAdminImage(file, 'products');
            const uploadedUrl = response?.data?.url;

            if (!response?.success || !uploadedUrl) {
                throw new Error(response?.message || 'Image upload failed');
            }

            // Save the permanent Cloudinary URL in the form.
            setValue('imageUrl', uploadedUrl, {
                shouldValidate: true,
                shouldDirty: true,
            });

            clearErrors('imageUrl');
            clearLocalPreview();

            toast.success('Image uploaded successfully!');
        } catch (error) {
            clearLocalPreview();

            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Unable to upload image'
            );
        } finally {
            setUploadingImage(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleRemoveImage = () => {
        clearLocalPreview();

        setValue('imageUrl', '', {
            shouldValidate: true,
            shouldDirty: true,
        });
    };

    const onSubmit = async (values) => {
        if (uploadingImage) {
            toast.error('Please wait until the image upload finishes.');
            return;
        }

        setSaving(true);

        const payload = {
            name: values.name.trim(),
            description: values.description.trim(),
            brand: values.brand.trim(),
            category: values.category,
            price: Number(values.price),
            discountedPrice:
                values.discountedPrice === '' || values.discountedPrice == null
                    ? ''
                    : Number(values.discountedPrice),
            stock: Number(values.stock),
            images: [values.imageUrl.trim()],
            variants: values.sku?.trim()
                ? [{ sku: values.sku.trim() }]
                : [],
            isActive: Boolean(values.isActive),
        };

        try {
            const response = editing
                ? await updateAdminProduct(editing._id, payload)
                : await createAdminProduct(payload);

            if (!response?.success) {
                throw new Error(response?.message || 'Unable to save product');
            }

            toast.success(
                response.message ||
                (editing ? 'Product updated' : 'Product created')
            );

            setModalOpen(false);
            setEditing(null);
            clearLocalPreview();
            reset(emptyForm);

            await loadData();
        } catch (error) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Product could not be saved'
            );
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleting) return;

        try {
            const response = await deleteAdminProduct(deleting._id);

            if (!response?.success) {
                throw new Error(response?.message || 'Unable to delete product');
            }

            setProducts((current) =>
                current.filter((item) => item._id !== deleting._id)
            );

            toast.success('Product deleted successfully');
            setDeleting(null);
        } catch (error) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                'Delete failed'
            );
        }
    };

    return (
        <div className="space-y-7">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                        Catalogue management
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        Products
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Create, edit and manage products in your store.
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>

                    <button
                        onClick={openCreate}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        <Plus size={18} />
                        Add Product
                    </button>
                </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    ['Total Products', products.length, Package, 'bg-blue-50 text-blue-600'],
                    ['Total Stock', totalStock.toLocaleString('en-IN'), Boxes, 'bg-emerald-50 text-emerald-700'],
                    ['Low Stock', lowStock, AlertTriangle, 'bg-amber-50 text-amber-700'],
                    ['Out of Stock', outOfStock, IndianRupee, 'bg-red-50 text-red-600'],
                ].map(([title, value, Icon, color]) => (
                    <div
                        key={title}
                        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">{title}</p>
                                <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
                            </div>

                            <span className={`rounded-xl p-3 ${color}`}>
                                <Icon size={22} />
                            </span>
                        </div>
                    </div>
                ))}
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
                        placeholder="Search by product, brand or category..."
                        className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                </div>
            </div>

            {/* Product catalogue */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div>
                        <h2 className="font-semibold text-gray-900">Product catalogue</h2>
                        <p className="mt-1 text-xs text-gray-500">
                            {filteredProducts.length} products
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="p-12 text-center text-sm text-gray-500">
                        Loading products...
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="p-12 text-center">
                        <Package className="mx-auto text-gray-300" size={34} />
                        <p className="mt-3 font-medium text-gray-700">No products found</p>
                        <p className="mt-1 text-sm text-gray-500">
                            Create your first product or change your search.
                        </p>

                        <button
                            onClick={openCreate}
                            className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white"
                        >
                            Add Product
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left">
                            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-5 py-4">Product</th>
                                    <th className="px-5 py-4">Category / Brand</th>
                                    <th className="px-5 py-4">Price</th>
                                    <th className="px-5 py-4">Stock</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4 text-right">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredProducts.map((product) => (
                                    <tr
                                        key={product._id}
                                        className="transition hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={product.images?.[0] || '/file.svg'}
                                                    alt={product.name}
                                                    className="h-12 w-12 rounded-lg border border-gray-100 object-cover"
                                                />

                                                <div>
                                                    <p className="font-semibold text-gray-900">
                                                        {product.name}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        {product.variants?.[0]?.sku || product.slug}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-sm text-gray-800">
                                                {product.category?.name || '—'}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                {product.brand}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                                            {money(product.discountedPrice || product.price)}
                                            {product.discountedPrice ? (
                                                <span className="ml-2 text-xs text-gray-400 line-through">
                                                    {money(product.price)}
                                                </span>
                                            ) : null}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`text-sm font-semibold ${
                                                product.stock === 0
                                                    ? 'text-red-600'
                                                    : product.stock <= 10
                                                        ? 'text-amber-600'
                                                        : 'text-gray-800'
                                            }`}>
                                                {product.stock}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                product.isActive
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-gray-100 text-gray-600'
                                            }`}>
                                                {product.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEdit(product)}
                                                    title="Edit product"
                                                    className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-100"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    onClick={() => setDeleting(product)}
                                                    title="Delete product"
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
            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/60 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !saving && !uploadingImage) {
                            setModalOpen(false);
                            clearLocalPreview();
                        }
                    }}
                >
                    <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    {editing ? 'Edit Product' : 'Add New Product'}
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Enter product details and add a product image.
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setModalOpen(false);
                                    clearLocalPreview();
                                }}
                                disabled={saving || uploadingImage}
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit(onSubmit)}
                            noValidate
                            className="space-y-5 p-5"
                        >
                            <div className="grid gap-4 sm:grid-cols-2">

                                <label className="text-sm font-medium text-gray-700">
                                    Product name *
                                    <input
                                        {...register('name')}
                                        className={inputClass}
                                        placeholder="e.g. Premium Cotton T-Shirt"
                                    />
                                    {errors.name && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.name.message}
                                        </span>
                                    )}
                                </label>

                                <label className="text-sm font-medium text-gray-700">
                                    Brand *
                                    <input
                                        {...register('brand')}
                                        className={inputClass}
                                        placeholder="Brand name"
                                    />
                                    {errors.brand && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.brand.message}
                                        </span>
                                    )}
                                </label>

                                <label className="text-sm font-medium text-gray-700">
                                    Category *
                                    <select {...register('category')} className={inputClass}>
                                        <option value="">Select category</option>
                                        {categories.map((category) => (
                                            <option key={category._id} value={category._id}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>

                                    {errors.category && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.category.message}
                                        </span>
                                    )}

                                    {categories.length === 0 && (
                                        <span className="mt-1 block text-xs text-amber-600">
                                            Create a category first from the Categories page.
                                        </span>
                                    )}
                                </label>

                                <label className="text-sm font-medium text-gray-700">
                                    SKU (optional)
                                    <input
                                        {...register('sku')}
                                        className={inputClass}
                                        placeholder="e.g. TSH-001"
                                    />
                                    {errors.sku && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.sku.message}
                                        </span>
                                    )}
                                </label>

                                <label className="text-sm font-medium text-gray-700">
                                    Price (₹) *
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        {...register('price')}
                                        className={inputClass}
                                        placeholder="1999"
                                    />
                                    {errors.price && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.price.message}
                                        </span>
                                    )}
                                </label>

                                <label className="text-sm font-medium text-gray-700">
                                    Discounted price (₹)
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        {...register('discountedPrice')}
                                        className={inputClass}
                                        placeholder="Optional"
                                    />
                                    {errors.discountedPrice && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.discountedPrice.message}
                                        </span>
                                    )}
                                </label>

                                <label className="text-sm font-medium text-gray-700">
                                    Stock quantity *
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        {...register('stock')}
                                        className={inputClass}
                                        placeholder="0"
                                    />
                                    {errors.stock && (
                                        <span className="mt-1 block text-xs text-red-600">
                                            {errors.stock.message}
                                        </span>
                                    )}
                                </label>

                                <label className="flex items-center gap-3 pt-7 text-sm font-medium text-gray-700">
                                    <input
                                        type="checkbox"
                                        {...register('isActive')}
                                        className="h-4 w-4 accent-emerald-600"
                                    />
                                    Product is active and visible
                                </label>
                            </div>

                            {/* Product image upload */}
                            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
                                <div className="mb-4">
                                    <h3 className="font-semibold text-gray-900">
                                        Product image *
                                    </h3>
                                    <p className="mt-1 text-xs text-gray-500">
                                        Upload from your device or enter an existing image URL.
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
                                    className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-7 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {uploadingImage ? (
                                        <Loader2 className="mb-2 animate-spin text-emerald-600" size={30} />
                                    ) : (
                                        <UploadCloud className="mb-2 text-emerald-600" size={30} />
                                    )}

                                    <span className="text-sm font-semibold text-gray-800">
                                        {uploadingImage ? 'Uploading image...' : 'Choose image from your device'}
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

                                <label className="text-sm font-medium text-gray-700">
                                    Enter image URL
                                    <input
                                        {...register('imageUrl')}
                                        type="url"
                                        className={inputClass}
                                        placeholder="https://example.com/product.jpg"
                                    />
                                </label>

                                {errors.imageUrl && (
                                    <span className="mt-1 block text-xs text-red-600">
                                        {errors.imageUrl.message}
                                    </span>
                                )}

                                {imagePreview && (
                                    <div className="mt-4 rounded-xl border border-gray-200 bg-white p-3">
                                        <div className="mb-3 flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                                <ImageIcon size={16} className="text-emerald-600" />
                                                Image preview
                                            </div>

                                            <button
                                                type="button"
                                                onClick={handleRemoveImage}
                                                disabled={uploadingImage}
                                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                            >
                                                <Trash2 size={14} />
                                                Remove
                                            </button>
                                        </div>

                                        <img
                                            src={imagePreview}
                                            alt="Product preview"
                                            className="h-44 w-full rounded-lg bg-gray-50 object-contain"
                                            onError={(event) => {
                                                event.currentTarget.style.display = 'none';
                                            }}
                                        />

                                        {uploadingImage && (
                                            <p className="mt-2 text-xs text-emerald-600">
                                                Please wait while your image is being uploaded.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Description */}
                            <label className="block text-sm font-medium text-gray-700">
                                Description *
                                <textarea
                                    rows={4}
                                    {...register('description')}
                                    className={inputClass}
                                    placeholder="Describe the product, features and details..."
                                />
                                {errors.description && (
                                    <span className="mt-1 block text-xs text-red-600">
                                        {errors.description.message}
                                    </span>
                                )}
                            </label>

                            {/* Form actions */}
                            <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-5 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setModalOpen(false);
                                        clearLocalPreview();
                                    }}
                                    disabled={saving || uploadingImage}
                                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving || uploadingImage || categories.length === 0}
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
                                        'Create Product'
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
                            Delete product?
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                            This will permanently delete <strong>{deleting.name}</strong>.
                            This action cannot be undone.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setDeleting(null)}
                                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={confirmDelete}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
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
