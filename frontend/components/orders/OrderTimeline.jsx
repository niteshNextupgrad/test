import { Check, Clock, Package, Truck, XCircle } from 'lucide-react';

const milestones = [
  { status: 'PENDING', label: 'Order placed', field: 'createdAt', description: 'We received the order.' },
  { status: 'CONFIRMED', label: 'Order confirmed', field: 'confirmedAt', description: 'The store confirmed the order.' },
  { status: 'PROCESSING', label: 'Processing', field: 'processingAt', description: 'The order is being prepared.' },
  { status: 'PACKED', label: 'Packed', field: 'packedAt', description: 'The package is ready for dispatch.' },
  { status: 'SHIPPED', label: 'Shipped', field: 'shippedAt', description: 'The package has left the fulfilment centre.' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery', field: 'outForDeliveryAt', description: 'The package is with the delivery partner.' },
  { status: 'DELIVERED', label: 'Delivered', field: 'deliveredAt', description: 'The package was delivered.' },
];

const rank = (status) => milestones.findIndex((item) => item.status === status);
const format = (value) => value ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

export default function OrderTimeline({ order, compact = false }) {
  if (!order) return null;
  const currentRank = rank(order.orderStatus);
  const history = Array.isArray(order.statusTimeline) ? order.statusTimeline : [];
  const isCancelled = order.orderStatus === 'CANCELLED';

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div><h2 className="font-semibold text-gray-900">Order journey</h2><p className="mt-1 text-xs text-gray-500">Recorded date and time for every fulfilment milestone</p></div>
        {isCancelled ? <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"><XCircle size={14}/>Cancelled</span> : <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Package size={14}/>{String(order.orderStatus || 'PENDING').replaceAll('_', ' ')}</span>}
      </div>
      <ol className={compact ? 'space-y-4' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>
        {milestones.map((milestone, index) => {
          const entry = [...history].reverse().find((item) => item.status === milestone.status);
          const timestamp = milestone.status === 'PENDING' ? (entry?.changedAt || order.createdAt) : (order[milestone.field] || entry?.changedAt || null);
          const done = currentRank >= index || Boolean(entry) || Boolean(timestamp);
          const active = !isCancelled && order.orderStatus === milestone.status;
          return (
            <li key={milestone.status} className={`flex min-w-0 gap-3 rounded-xl border p-3 ${done ? 'border-emerald-100 bg-emerald-50/50' : 'border-gray-100 bg-gray-50/70'}`}>
              <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${done ? 'bg-emerald-600 text-white' : 'bg-white text-gray-400 ring-1 ring-gray-200'}`}>{done ? <Check size={16}/> : <Clock size={15}/>}</span>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className={`text-sm font-semibold ${done ? 'text-gray-900' : 'text-gray-500'}`}>{milestone.label}</p>{active && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Current</span>}</div><p className="mt-1 text-xs leading-5 text-gray-500">{timestamp ? format(timestamp) : done ? 'Completed — historical time unavailable' : isCancelled ? 'Not reached' : milestone.description}</p></div>
            </li>
          );
        })}
        {isCancelled && <li className="flex min-w-0 gap-3 rounded-xl border border-rose-100 bg-rose-50/60 p-3"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-rose-600 text-white"><XCircle size={16}/></span><div><p className="text-sm font-semibold text-gray-900">Order cancelled</p><p className="mt-1 text-xs text-gray-500">{format(order.cancelledAt || history.find((item) => item.status === 'CANCELLED')?.changedAt) || 'Cancellation time not recorded'}</p></div></li>}
      </ol>
      {history.some((item) => item.note) && <div className="mt-5 border-t border-gray-100 pt-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Status update notes</p><div className="space-y-2">{history.filter((item) => item.note).map((item, index) => <p key={`${item.status}-${index}`} className="text-xs text-gray-600"><strong>{String(item.status).replaceAll('_', ' ')}:</strong> {item.note} <span className="text-gray-400">· {format(item.changedAt)}</span></p>)}</div></div>}
    </section>
  );
}
