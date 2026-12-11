'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { ArrowLeft, Lock, ShieldCheck, Truck, Tag, CreditCard, Banknote, RefreshCw, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import AuthGuard from '@/components/auth/AuthGuard';
import ProductImage from '@/components/ui/ProductImage';
import useAuth from '@/hooks/useAuth';
import { getCart, getAddresses, addNewAddress, createOrder, createPayment, verifyRazorpayPayment, cancelOrder, validateCoupon, getPublicStoreSettings } from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const FREE_SHIPPING_AT = 500;
const SHIPPING_FEE = 99;
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);

const schema = yup.object({
  firstName: yup.string().trim().min(2, 'Enter at least 2 characters').required('First name is required'),
  lastName: yup.string().trim().min(1, 'Last name is required').required('Last name is required'),
  email: yup.string().trim().email('Enter a valid email').required('Email is required'),
  phone: yup.string().trim().matches(/^\+?[0-9\s()-]{7,18}$/, 'Enter a valid phone number').required('Phone number is required'),
  address: yup.string().trim().min(5, 'Enter a complete street address').required('Street address is required'),
  city: yup.string().trim().required('City is required'),
  state: yup.string().trim().required('State is required'),
  postalCode: yup.string().trim().matches(/^[A-Za-z0-9 -]{3,12}$/, 'Enter a valid postal code').required('Postal code is required'),
  country: yup.string().trim().required('Country is required'),
});

const fieldClass = 'field';

function Field({ label, name, register, error, type = 'text', className = '' }) {
  return <label className={`block ${className}`}>
    <span className="field-label">{label}</span>
    <input type={type} {...register(name)} className={`${fieldClass} ${error ? '!border-red-400 focus:!border-red-500' : ''}`} />
    {error && <span className="mt-1 block text-xs text-red-600">{error.message}</span>}
  </label>;
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutContent() {
  const router = useRouter();
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [saveAddress, setSaveAddress] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [storeSettings, setStoreSettings] = useState({ freeShippingThreshold: FREE_SHIPPING_AT, shippingFee: SHIPPING_FEE });

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      firstName: user?.name?.split(' ')[0] || '',
      lastName: user?.name?.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      phone: user?.mobile || '',
      address: '', city: '', state: '', postalCode: '', country: 'India',
    },
  });

  const loadCheckout = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [cartResult, addressResult, settingsResult] = await Promise.allSettled([getCart(), getAddresses(), getPublicStoreSettings()]);
      if (settingsResult.status === 'fulfilled' && settingsResult.value?.success) setStoreSettings((current) => ({ ...current, ...settingsResult.value.data }));
      if (cartResult.status !== 'fulfilled') throw cartResult.reason;
      const cartResponse = cartResult.value;
      if (!cartResponse?.success) throw new Error(cartResponse?.message || 'Could not load your cart');
      const rows = (cartResponse.data?.items || []).map((item) => {
        const product = item.productId;
        if (!product || typeof product !== 'object') return null;
        const variantPrice = Number(item.variant?.price);
        const regularPrice = Number.isFinite(variantPrice) && variantPrice > 0 ? variantPrice : Number(product.price);
        const variantDiscount = Number(item.variant?.discountedPrice);
        const baseDiscountApplies = item.variant?.price == null || regularPrice === Number(product.price);
        const salePrice = Number.isFinite(variantDiscount) && variantDiscount > 0 && variantDiscount < regularPrice
          ? variantDiscount
          : baseDiscountApplies && Number(product.discountedPrice) > 0 && Number(product.discountedPrice) < regularPrice ? Number(product.discountedPrice) : regularPrice;
        const discounted = salePrice < regularPrice;
        return {
          id: item._id || `${product._id}-${item.variant?.size || ''}-${item.variant?.color || ''}`,
          quantity: Number(item.quantity) || 1,
          variant: item.variant || {},
          product: {
            id: product._id,
            name: product.name,
            category: product.brand || 'Product',
            price: Number(salePrice) || 0,
            oldPrice: discounted ? regularPrice : null,
            image: item.variant?.images?.[0] || product.images?.[0] || '',
            images: item.variant?.images?.length ? item.variant.images : (product.images || []),
            stock: Number(item.variant?.stock ?? product.stock) || 0,
            tone: 'from-[#e9e4dc] to-[#c8c0b3]',
            icon: 'bag',
          },
        };
      }).filter(Boolean);
      setCartItems(rows);
      const addressResponse = addressResult.status === 'fulfilled' ? addressResult.value : null;
      const saved = Array.isArray(addressResponse?.data) ? addressResponse.data : [];
      setAddresses(saved);
      const preferred = saved.find((item) => item.isDefault) || saved[0];
      if (preferred) {
        setSelectedAddressId(preferred._id);
        Object.entries(preferred).forEach(([key, value]) => {
          if (['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'state', 'postalCode', 'country'].includes(key)) setValue(key, value || '');
        });
      }
      dispatchCartUpdated();
    } catch (error) {
      setLoadError(error.response?.data?.message || error.message || 'Unable to load checkout details');
    } finally {
      setLoading(false);
    }
  }, [setValue, user?.email, user?.name, user?.mobile]);

  useEffect(() => { loadCheckout(); }, [loadCheckout]);

  const subtotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0), [cartItems]);
  const discount = Math.min(Number(coupon?.discountAmount) || 0, subtotal);
  const payableItemsAmount = Math.max(0, subtotal - discount);
  const shipping = payableItemsAmount >= Number(storeSettings.freeShippingThreshold ?? FREE_SHIPPING_AT) ? 0 : (cartItems.length ? Number(storeSettings.shippingFee ?? SHIPPING_FEE) : 0);
  const total = Number((payableItemsAmount + shipping).toFixed(2));

  const selectAddress = (id) => {
    setSelectedAddressId(id);
    if (id === 'new') {
      ['firstName', 'lastName', 'phone', 'address', 'city', 'state', 'postalCode'].forEach((key) => setValue(key, ''));
      setValue('email', user?.email || '');
      setValue('country', 'India');
      return;
    }
    const address = addresses.find((item) => item._id === id);
    if (address) ['firstName', 'lastName', 'phone', 'address', 'city', 'state', 'postalCode', 'country'].forEach((key) => setValue(key, address[key] || ''));
    if (address) setValue('email', address.email || user?.email || '');
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return toast.error('Enter a coupon code');
    if (!subtotal) return toast.error('Your cart is empty');
    setCouponBusy(true);
    try {
      const response = await validateCoupon(code, subtotal);
      if (!response?.success) throw new Error(response?.message || 'Coupon is not valid');
      setCoupon({ code: response.data.coupon.code, name: response.data.coupon.name, discountAmount: Number(response.data.discountAmount) || 0 });
      toast.success('Coupon applied successfully');
    } catch (error) {
      setCoupon(null);
      toast.error(error.response?.data?.message || error.message || 'Could not apply coupon');
    } finally { setCouponBusy(false); }
  };

  const removeCoupon = () => { setCoupon(null); setCouponInput(''); };

  const onPlaceOrder = async (values) => {
    if (!cartItems.length) return toast.error('Your cart is empty');
    setSubmitting(true);
    let createdOrderId = '';
    try {
      const shippingAddress = {
        firstName: values.firstName.trim(), lastName: values.lastName.trim(), email: values.email.trim(), phone: values.phone.trim(),
        address: values.address.trim(), city: values.city.trim(), state: values.state.trim(), postalCode: values.postalCode.trim(), country: values.country.trim(),
      };

      if (saveAddress && selectedAddressId === 'new') {
        const addressResponse = await addNewAddress({ ...shippingAddress, isDefault: addresses.length === 0 });
        if (!addressResponse?.success) throw new Error(addressResponse?.message || 'Could not save the address');
      }

      let campaignId = null;
      try { campaignId = window.localStorage.getItem('mystore_campaign_id'); } catch { }
      const orderResponse = await createOrder({ shippingAddress, paymentMethod, couponCode: coupon?.code || '', campaignId });
      if (!orderResponse?.success || !orderResponse.data?._id) throw new Error(orderResponse?.message || 'Could not create your order');
      const order = orderResponse.data;
      createdOrderId = order._id;
      // Attribution is now stored on this order; don't accidentally attribute later orders.
      try { window.localStorage.removeItem('mystore_campaign_id'); } catch { }

      if (paymentMethod === 'COD') {
        dispatchCartUpdated();
        toast.success('Order placed successfully');
        router.push(`/profile/orders?placed=${order._id}`);
        return;
      }

      const paymentResponse = await createPayment({ orderId: order._id, paymentGateway: 'RAZORPAY' });
      if (!paymentResponse?.success) throw new Error(paymentResponse?.message || 'Could not start online payment');
      const paymentData = paymentResponse.data;
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) throw new Error('Payment window could not be loaded. Please try again.');

      let paymentSettled = false;   // true once the customer has paid
      let cancelling = false;       // stops the order being cancelled twice
      const cancelUnpaidOrder = async () => {
        if (paymentSettled || cancelling) return;
        cancelling = true;
        try { await cancelOrder(order._id); dispatchCartUpdated(); } catch { }
      };

      const razorpay = new window.Razorpay({
        key: paymentData.key,
        amount: paymentData.amount,
        currency: paymentData.currency || 'INR',
        name: 'MyStore',
        description: `Payment for order ${order._id}`,
        order_id: paymentData.razorOrderId,
        prefill: { name: `${values.firstName} ${values.lastName}`, email: values.email, contact: values.phone },
        notes: { orderId: order._id },
        theme: { color: '#24543f' },
        handler: async (razorResponse) => {
          paymentSettled = true; // never cancel an order the customer has paid for
          try {
            const verifyResponse = await verifyRazorpayPayment(razorResponse);
            if (!verifyResponse?.success) throw new Error(verifyResponse?.message || 'Payment verification failed');
            dispatchCartUpdated();
            toast.success('Payment successful. Your order is confirmed.');
            router.push(`/profile/orders?placed=${order._id}`);
          } catch (error) {
            toast.error(error.response?.data?.message || error.message || 'Payment verification is pending. Please check your orders.');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            if (paymentSettled) return;
            await cancelUnpaidOrder();
            setSubmitting(false);
            toast.info('Payment was cancelled. Your items have been returned to your cart.');
          },
        },
      });
      // A failed attempt is not final: the popup lets the customer retry or switch method.
      razorpay.on('payment.failed', () => {
        toast.error('Payment failed. You can retry or choose another payment method.');
      });
      razorpay.open();
      return;
    } catch (error) {
      if (createdOrderId) {
        try { await cancelOrder(createdOrderId); dispatchCartUpdated(); } catch { }
      }
      toast.error(error.response?.data?.message || error.message || 'Could not place your order');
      setSubmitting(false);
    }
  };

  if (loading) return <div className="container-x py-16"><div className="card p-10 text-center text-sm text-ink-soft">Loading your checkout...</div></div>;
  if (loadError) return <div className="container-x py-16"><div className="card flex flex-col items-center gap-4 p-10 text-center"><p className="text-sm text-red-600">{loadError}</p><button onClick={loadCheckout} className="btn-outline"><RefreshCw className="h-4 w-4" /> Try again</button></div></div>;
  if (!cartItems.length) return <div className="container-x py-16"><div className="card mx-auto max-w-lg p-10 text-center"><ShoppingBag className="mx-auto h-10 w-10 text-ink-mute" /><h1 className="mt-4 text-2xl font-semibold">Your cart is empty</h1><p className="mt-2 text-sm text-ink-soft">Add products before proceeding to checkout.</p><Link href="/shop" className="btn-primary mt-6">Browse products</Link></div></div>;

  return <div className="container-x py-10">
    <div className="mb-8 flex items-center justify-between gap-4"><Link href="/cart" className="flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink"><ArrowLeft className="h-4 w-4" />Back to cart</Link><p className="flex items-center gap-1.5 text-sm text-ink-soft"><Lock className="h-4 w-4 text-brand-600" />Secure checkout</p></div>
    <div className="mb-10 flex items-center gap-3 text-sm"><span className="font-semibold text-brand-700">1. Shipping</span><span className="text-ink-mute">—</span><span className="font-semibold">2. Payment</span><span className="text-ink-mute">—</span><span className="text-ink-mute">3. Confirmation</span></div>
    <form onSubmit={handleSubmit(onPlaceOrder)} className="flex flex-col gap-8 lg:flex-row">
      <div className="min-w-0 flex-1 space-y-6">
        <section className="card p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h1 className="text-xl font-semibold">Shipping address</h1><p className="mt-1 text-sm text-ink-soft">Where should we deliver your order?</p></div>
            {addresses.length > 0 && <select value={selectedAddressId} onChange={(event) => selectAddress(event.target.value)} className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none"><option value="new">Enter a new address</option>{addresses.map((item) => <option key={item._id} value={item._id}>{item.firstName} {item.lastName} · {item.city}{item.isDefault ? ' (Default)' : ''}</option>)}</select>}
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="First name" name="firstName" register={register} error={errors.firstName} />
            <Field label="Last name" name="lastName" register={register} error={errors.lastName} />
            <Field label="Email address" name="email" type="email" register={register} error={errors.email} />
            <Field label="Phone number" name="phone" register={register} error={errors.phone} />
            <Field label="Street address" name="address" register={register} error={errors.address} className="sm:col-span-2" />
            <Field label="City" name="city" register={register} error={errors.city} />
            <Field label="State" name="state" register={register} error={errors.state} />
            <Field label="Postal code" name="postalCode" register={register} error={errors.postalCode} />
            <Field label="Country" name="country" register={register} error={errors.country} />
          </div>
          {selectedAddressId === 'new' && <label className="mt-5 flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} className="h-4 w-4 accent-[#24543f]" />Save this address to my account</label>}
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Payment method</h2><p className="mt-1 text-sm text-ink-soft">Choose how you would like to pay.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${paymentMethod === 'COD' ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-line hover:border-ink/40'}`}><input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="mt-1 accent-[#24543f]" /><Banknote className="h-5 w-5 text-brand-700" /><span><strong className="block text-sm">Cash on delivery</strong><span className="mt-1 block text-xs text-ink-mute">Pay when your order arrives</span></span></label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${paymentMethod === 'ONLINE' ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-line hover:border-ink/40'}`}><input type="radio" name="paymentMethod" value="ONLINE" checked={paymentMethod === 'ONLINE'} onChange={() => setPaymentMethod('ONLINE')} className="mt-1 accent-[#24543f]" /><CreditCard className="h-5 w-5 text-brand-700" /><span><strong className="block text-sm">Online payment</strong><span className="mt-1 block text-xs text-ink-mute">Cards, UPI and net banking via Razorpay</span></span></label>
          </div>
          {/* {paymentMethod === 'ONLINE' && <p className="mt-4 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">Online payments require Razorpay test/live credentials in the backend environment.</p>} */}
        </section>
      </div>

      <aside className="w-full flex-shrink-0 lg:w-[26rem]"><div className="card sticky top-28 p-6">
        <h2 className="text-xl font-semibold">Order summary</h2>
        <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto border-b border-line pb-5">{cartItems.map((item) => <li key={item.id} className="flex items-center gap-3"><div className="relative h-16 w-14 flex-shrink-0 overflow-hidden rounded-lg"><ProductImage product={item.product} iconSize="w-6 h-6" /><span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">{item.quantity}</span></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.product.name}</p>{item.variant?.size && <p className="text-xs text-ink-mute">Size: {item.variant.size}</p>}{item.variant?.color && <p className="text-xs text-ink-mute">Color: {item.variant.color}</p>}{item.variant?.material && <p className="text-xs text-ink-mute">Material: {item.variant.material}</p>}</div><span className="text-sm font-semibold">{money(item.product.price * item.quantity)}</span></li>)}</ul>
        <div className="mt-5 flex gap-2"><div className="relative flex-1"><Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" /><input value={couponInput} onChange={(event) => setCouponInput(event.target.value)} disabled={Boolean(coupon)} placeholder="Coupon code" className="field !py-2.5 !pl-10 uppercase" /></div>{coupon ? <button type="button" onClick={removeCoupon} className="rounded-lg border border-line px-3 text-sm font-semibold">Remove</button> : <button type="button" disabled={couponBusy} onClick={applyCoupon} className="rounded-lg bg-ink px-4 text-sm font-semibold text-white disabled:opacity-50">{couponBusy ? 'Checking...' : 'Apply'}</button>}</div>
        {coupon && <p className="mt-2 text-xs text-green-700"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />{coupon.name} applied</p>}
        <dl className="mt-6 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd>{money(subtotal)}</dd></div>{coupon && <div className="flex justify-between"><dt className="text-green-700">Discount</dt><dd className="font-semibold text-green-700">−{money(discount)}</dd></div>}<div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd>{shipping === 0 ? <span className="text-brand-600">Free</span> : money(shipping)}</dd></div></dl>
        <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5"><span className="font-semibold">Total</span><span className="text-2xl font-bold">{money(total)}</span></div>
        <button type="submit" disabled={submitting || !cartItems.length} className="btn-primary mt-6 w-full py-4 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Processing...' : paymentMethod === 'COD' ? 'Place order' : 'Continue to payment'} <Lock className="h-4 w-4" /></button>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-mute"><ShieldCheck className="h-3.5 w-3.5" />Your checkout is protected</p>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-ink-mute"><Truck className="h-3.5 w-3.5" />Shipping is calculated from your cart</p>
      </div></aside>
    </form>
  </div>;
}

export default function CheckoutPage() {
  return <AuthGuard><CheckoutContent /></AuthGuard>;
}
