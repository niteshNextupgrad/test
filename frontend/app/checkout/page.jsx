import Link from 'next/link';
import { Lock, ArrowLeft, CreditCard, Wallet, Banknote, Check, ShieldCheck } from 'lucide-react';
import ProductImage from '@/components/ui/ProductImage';
import { getProduct } from '@/lib/products';

const steps = ['Cart', 'Shipping & payment', 'Confirmation'];

const payments = [
  { id: 'card', icon: CreditCard, title: 'Credit / Debit card', sub: 'Visa, Mastercard, Amex via Stripe', checked: true },
  { id: 'paypal', icon: Wallet, title: 'PayPal', sub: 'Pay with your PayPal account' },
  { id: 'cod', icon: Banknote, title: 'Cash on delivery', sub: 'Pay when your order arrives' },
];

export default function CheckoutPage() {
  const items = [
    { product: getProduct(1), size: 'M', qty: 1 },
    { product: getProduct(2), size: null, qty: 1 },
  ];

  return (
    <div className="container-x py-10">
      <div className="mb-10 flex items-center justify-between gap-4">
        <Link href="/cart" className="flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to cart
        </Link>
        <p className="flex items-center gap-1.5 text-sm text-ink-soft"><Lock className="h-4 w-4 text-brand-600" /> Secure checkout</p>
      </div>

      {/* Stepper */}
      <ol className="mx-auto mb-12 flex max-w-2xl items-center">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center last:flex-none">
            <span className="flex items-center gap-2.5 text-sm font-medium">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                i === 0 ? 'bg-brand-600 text-white' : i === 1 ? 'bg-ink text-white' : 'bg-sand text-ink-mute'
              }`}>
                {i === 0 ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`hidden sm:inline ${i === 2 ? 'text-ink-mute' : ''}`}>{s}</span>
            </span>
            {i < steps.length - 1 && <span className={`mx-4 h-px flex-1 ${i === 0 ? 'bg-brand-600' : 'bg-line'}`} />}
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* ---------- Forms ---------- */}
        <div className="min-w-0 flex-grow space-y-6">
          <section className="card p-6 sm:p-8">
            <h2 className="flex items-center gap-3 text-xl font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">1</span>
              Shipping address
            </h2>
            <form className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div><label className="field-label">First name</label><input type="text" className="field" placeholder="John" /></div>
              <div><label className="field-label">Last name</label><input type="text" className="field" placeholder="Doe" /></div>
              <div className="sm:col-span-2"><label className="field-label">Email</label><input type="email" className="field" placeholder="you@example.com" /></div>
              <div className="sm:col-span-2"><label className="field-label">Street address</label><input type="text" className="field" placeholder="123 Commerce St." /></div>
              <div><label className="field-label">City</label><input type="text" className="field" placeholder="New York" /></div>
              <div><label className="field-label">Postal code</label><input type="text" className="field" placeholder="10001" /></div>
            </form>
          </section>

          <section className="card p-6 sm:p-8">
            <h2 className="flex items-center gap-3 text-xl font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">2</span>
              Payment method
            </h2>
            <div className="mt-6 space-y-3">
              {payments.map(({ id, icon: Icon, title, sub, checked }) => (
                <label key={id} className="flex cursor-pointer items-center gap-4 rounded-xl border border-line p-4 transition hover:border-ink/40 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 has-[:checked]:ring-1 has-[:checked]:ring-brand-500">
                  <input type="radio" name="payment" defaultChecked={checked} className="h-4 w-4 accent-[#24543f]" />
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white ring-1 ring-line"><Icon className="h-5 w-5 text-ink-soft" /></span>
                  <span>
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="block text-xs text-ink-mute">{sub}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* ---------- Summary ---------- */}
        <div className="w-full flex-shrink-0 lg:w-[26rem]">
          <div className="card sticky top-44 p-6">
            <h2 className="text-xl font-semibold">Order summary</h2>

            <ul className="mt-5 space-y-4 border-b border-line pb-5">
              {items.map(({ product, size, qty }) => (
                <li key={product.id} className="flex items-center gap-4">
                  <div className="relative h-16 w-14 flex-shrink-0">
                    <div className="h-full w-full overflow-hidden rounded-lg"><ProductImage product={product} iconSize="w-6 h-6" /></div>
                    <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">{qty}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{product.name}</p>
                    {size && <p className="text-xs text-ink-mute">Size {size}</p>}
                  </div>
                  <span className="text-sm font-semibold">${(product.price * qty).toFixed(2)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd>$338.00</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd className="text-brand-600">Free</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Estimated tax</dt><dd>$33.80</dd></div>
            </dl>

            <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
              <span className="font-semibold">Total</span>
              <span className="text-3xl font-bold">$371.80</span>
            </div>

            <button className="btn-primary mt-6 w-full py-4"><Lock className="h-4 w-4" /> Place order</button>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-mute">
              <ShieldCheck className="h-3.5 w-3.5" /> Your payment information is encrypted
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
