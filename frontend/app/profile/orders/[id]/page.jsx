'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, RefreshCw, XCircle, Star, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import { cancelOrder, getOrderById, createReturnRequest, getMyReturnRequests, getMyRefundRequests, getPublicStoreSettings, createReview, getMyReviews } from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);

export default function OrderDetailsPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [returnReason, setReturnReason] = useState('Damaged');
  const [returnDescription, setReturnDescription] = useState('');
  const [returnItems, setReturnItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [workflowBusy, setWorkflowBusy] = useState(false);
  const [returnRequests, setReturnRequests] = useState([]);
  const [refundRequests, setRefundRequests] = useState([]);
  const [returnWindowDays, setReturnWindowDays] = useState(30);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true); setError('');
    try {
      const response = await getOrderById(id);
      if (!response?.success) throw new Error(response?.message || 'Could not load this order');
      setOrder(response.data);
      setReturnItems((response.data.orderItems || []).map((item, index) => ({ key: `${item.productId}-${index}`, orderItemIndex: index, productId: item.productId, name: item.name, variant: item.variant || {}, maxQuantity: item.quantity, quantity: item.quantity, selected: true })));
      const [returns, refunds, settings, myReviews] = await Promise.allSettled([getMyReturnRequests(), getMyRefundRequests(), getPublicStoreSettings(), getMyReviews()]);
      if (returns.status === 'fulfilled' && returns.value?.success) setReturnRequests(returns.value.data || []);
      if (refunds.status === 'fulfilled' && refunds.value?.success) setRefundRequests(refunds.value.data || []);
      if (settings.status === 'fulfilled' && settings.value?.success) setReturnWindowDays(Number(settings.value.data.returnWindowDays) || 30);
      if (myReviews.status === 'fulfilled' && myReviews.value?.success) setReviews(myReviews.value.data || []);
    } catch (err) { setError(err.response?.data?.message || err.message || 'Unable to load order'); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { loadOrder(); }, [loadOrder]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setBusy(true);
    try {
      const response = await cancelOrder(id);
      if (!response?.success) throw new Error(response?.message || 'Could not cancel order');
      setOrder(response.data);
      dispatchCartUpdated();
      toast.success('Order cancelled. Items were returned to your cart.');
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Order cancellation failed'); }
    finally { setBusy(false); }
  };


  const submitReturn = async () => {
    if (!returnItems.some((item) => item.selected)) return toast.error('Select at least one item to return');
    if (!window.confirm('Submit this return request?')) return;
    setWorkflowBusy(true);
    try {
      const response = await createReturnRequest({ orderId: id, reason: returnReason, description: returnDescription, items: returnItems.filter((item) => item.selected).map((item) => ({ orderItemIndex: item.orderItemIndex, productId: item.productId, quantity: Number(item.quantity) })) });
      if (!response?.success) throw new Error(response?.message || 'Could not submit return request');
      toast.success('Return request submitted'); await loadOrder();
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Return request failed'); } finally { setWorkflowBusy(false); }
  };

  const submitReview = async (item, index) => {
    const draft = reviewDrafts[index] || { rating: 5, title: '', comment: '' };
    if (!draft.comment.trim()) return toast.error('Please write a short review');
    setWorkflowBusy(true);
    try {
      const response = await createReview({ productId: item.productId, orderId: id, orderItemIndex: index, rating: Number(draft.rating), title: draft.title, comment: draft.comment });
      if (!response?.success) throw new Error(response?.message || 'Could not submit review');
      toast.success('Review submitted for moderation');
      const mine = await getMyReviews();
      if (mine?.success) setReviews(mine.data || []);
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Review submission failed'); }
    finally { setWorkflowBusy(false); }
  };


  if (loading) return <div className="container-x py-16 text-center text-sm text-ink-soft">Loading order...</div>;
  if (error || !order) return <div className="container-x py-16"><div className="card p-10 text-center"><p className="text-sm text-red-600">{error || 'Order not found'}</p><button onClick={loadOrder} className="btn-outline mt-4"><RefreshCw className="h-4 w-4"/>Retry</button></div></div>;

  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.orderStatus) && !order.isPaid;
  const hasActiveReturn = returnRequests.some((item) => String(item.order?._id || item.order) === String(order._id) && !['REJECTED','REFUNDED'].includes(item.status));
  const hasActiveRefund = refundRequests.some((item) => String(item.order?._id || item.order) === String(order._id) && !['REJECTED','FAILED'].includes(item.status));
  const canReturn = order.orderStatus === 'DELIVERED' && order.deliveredAt && Date.now() - new Date(order.deliveredAt).getTime() <= returnWindowDays * 86400000 && !hasActiveReturn && !hasActiveRefund;
  return <><PageHeader title="Order details" crumbs={[{ label: 'Account', href: '/profile' }, { label: 'Orders', href: '/profile/orders' }, { label: 'Details' }]}/>
    <div className="container-x py-10"><Link href="/profile/orders" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink"><ArrowLeft className="h-4 w-4"/>Back to orders</Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="card p-6"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-5"><div><p className="text-xs text-ink-mute">Order reference</p><h1 className="mt-1 text-xl font-semibold">#{String(order._id).slice(-8).toUpperCase()}</h1><p className="mt-1 text-sm text-ink-mute">Placed {new Date(order.createdAt).toLocaleString('en-IN')}</p></div><span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold">{order.orderStatus}</span></div>
          <h2 className="mt-6 font-semibold">Items ordered</h2><div className="mt-4 divide-y divide-line">{(order.orderItems || []).map((item, index) => <div key={`${item.productId}-${index}`} className="flex flex-col gap-3 py-5"><div className="flex gap-4"><Link href={`/product/${item.productId}`} aria-label={`View ${item.name}`} className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-sand ring-1 ring-line"><ProductImage product={{ image: item.image, name: item.name, tone: 'from-[#e9e4dc] to-[#c8c0b3]' }}/></Link><div className="min-w-0 flex-1"><Link href={`/product/${item.productId}`} className="font-semibold transition hover:text-brand-600">{item.name}</Link><Link href={`/product/${item.productId}`} className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">View product <ExternalLink className="h-3 w-3"/></Link>{item.variant?.size && <p className="mt-1 text-xs text-ink-mute">Size: {item.variant.size}</p>}{item.variant?.color && <p className="text-xs text-ink-mute">Color: {item.variant.color}</p>}{item.variant?.material && <p className="text-xs text-ink-mute">Material: {item.variant.material}</p>}<p className="mt-2 text-sm text-ink-mute">Qty: {item.quantity} × {money(item.price)}</p></div><p className="font-semibold">{money(item.price * item.quantity)}</p></div>{order.orderStatus === 'DELIVERED' && !reviews.some((review) => String(review.product?._id || review.product) === String(item.productId)) && <div className="rounded-2xl border border-line bg-paper p-4"><p className="text-sm font-semibold">Rate this product</p><div className="mt-2 flex gap-1">{[1,2,3,4,5].map((rating) => <button key={rating} type="button" aria-label={`${rating} stars`} onClick={() => setReviewDrafts((old) => ({ ...old, [index]: { ...(old[index] || { title: '', comment: '' }), rating } }))} className="rounded p-1"><Star className={`h-5 w-5 ${(reviewDrafts[index]?.rating || 5) >= rating ? 'fill-amber-400 text-amber-500' : 'text-ink-mute'}`}/></button>)}</div><input value={reviewDrafts[index]?.title || ''} onChange={(e) => setReviewDrafts((old) => ({ ...old, [index]: { ...(old[index] || { rating: 5, comment: '' }), title: e.target.value } }))} placeholder="Review title (optional)" className="field mt-3"/><textarea rows={2} value={reviewDrafts[index]?.comment || ''} onChange={(e) => setReviewDrafts((old) => ({ ...old, [index]: { ...(old[index] || { rating: 5, title: '' }), comment: e.target.value } }))} placeholder="How was this product?" className="field mt-2"/><button disabled={workflowBusy} onClick={() => submitReview(item, index)} className="btn-primary mt-3">{workflowBusy ? 'Submitting...' : 'Submit review'}</button></div>}{reviews.some((review) => String(review.product?._id || review.product) === String(item.productId)) && <p className="text-xs font-medium text-brand-700">Your review has been submitted.</p>}</div>)}</div>
        </section>
        <aside className="space-y-6"><section className="card p-6"><h2 className="font-semibold">Payment summary</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd>{money(order.itemsPrice)}</dd></div>{Number(order.discountPrice) > 0 && <div className="flex justify-between text-green-700"><dt>Discount {order.couponCode ? `(${order.couponCode})` : ''}</dt><dd>−{money(order.discountPrice)}</dd></div>}<div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd>{Number(order.shippingPrice) === 0 ? 'Free' : money(order.shippingPrice)}</dd></div><div className="flex justify-between border-t border-line pt-4 text-base font-bold"><dt>Total</dt><dd>{money(order.totalPrice)}</dd></div></dl><p className="mt-4 text-xs text-ink-mute">{order.paymentMethod === 'ONLINE' ? (order.isPaid ? 'Paid online' : 'Online payment not completed') : 'Cash on delivery'}</p></section>
          <section className="card p-6"><h2 className="font-semibold">Delivery address</h2><p className="mt-3 text-sm leading-6 text-ink-soft">{order.shippingAddress?.firstName} {order.shippingAddress?.lastName}<br/>{order.shippingAddress?.address}<br/>{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}<br/>{order.shippingAddress?.country}<br/>{order.shippingAddress?.phone}</p></section>
          {canCancel && <button disabled={busy} onClick={handleCancel} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"><XCircle className="h-4 w-4"/>{busy ? 'Cancelling...' : 'Cancel order'}</button>}
          {canReturn && <section className="card space-y-3 p-5"><h2 className="font-semibold">Request a return</h2><p className="text-xs text-ink-mute">Select the items and quantities to return. Once your return is approved and received, the store calculates the eligible refund automatically. You never need to enter a refund amount.</p><div className="space-y-2">{returnItems.map((item)=><label key={item.key} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 text-sm"><span className="flex min-w-0 items-center gap-2"><input type="checkbox" checked={item.selected} onChange={e=>setReturnItems(old=>old.map(x=>x.key===item.key?{...x,selected:e.target.checked}:x))}/><span className="truncate">{item.name}</span></span><input aria-label={`Return quantity for ${item.name}`} type="number" min="1" max={item.maxQuantity} disabled={!item.selected} value={item.quantity} onChange={e=>setReturnItems(old=>old.map(x=>x.key===item.key?{...x,quantity:Math.min(item.maxQuantity,Math.max(1,Number(e.target.value)||1))}:x))} className="w-16 rounded border px-2 py-1"/></label>)}</div><select value={returnReason} onChange={e=>setReturnReason(e.target.value)} className="field"><option>Damaged</option><option>Defective</option><option>Wrong item</option><option>Not as described</option><option>Size or fit</option><option>Other</option></select><textarea value={returnDescription} onChange={e=>setReturnDescription(e.target.value)} rows={3} placeholder="Additional details (optional)" className="field"/><button disabled={workflowBusy} onClick={submitReturn} className="btn-primary w-full">{workflowBusy?'Submitting...':'Submit return request'}</button></section>}

          {(returnRequests.some((item)=>String(item.order?._id||item.order)===String(order._id)) || refundRequests.some((item)=>String(item.order?._id||item.order)===String(order._id))) && <section className="card p-5"><h2 className="font-semibold">Return & refund status</h2>{returnRequests.filter(item=>String(item.order?._id||item.order)===String(order._id)).map(item=><p key={item._id} className="mt-2 text-sm">Return: <strong>{item.status}</strong> · {item.reason}</p>)}{refundRequests.filter(item=>String(item.order?._id||item.order)===String(order._id)).map(item=><p key={item._id} className="mt-2 text-sm">Refund: <strong>{item.status}</strong> · {money(item.amount)}</p>)}</section>}
        </aside>
      </div>
    </div>
  </>;
}
