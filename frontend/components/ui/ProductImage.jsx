import { Shirt, Headphones, Lamp, Watch, Speaker, Coffee, ShoppingBag } from 'lucide-react';

const icons = {
  shirt: Shirt,
  headphones: Headphones,
  lamp: Lamp,
  watch: Watch,
  speaker: Speaker,
  cup: Coffee,
  bag: ShoppingBag,
};

/**
 * Shows the product photo if `product.image` is set,
 * otherwise a soft designed placeholder (gradient + icon).
 */
export default function ProductImage({ product, className = '', iconSize = 'w-16 h-16' }) {
  const Icon = icons[product.icon] ?? ShoppingBag;

  if (product.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.image} alt={product.name} className={`h-full w-full object-cover ${className}`} />;
  }

  return (
    <div className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${product.tone} ${className}`}>
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/25 blur-2xl" />
      <div className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-black/5 blur-2xl" />
      <Icon className={`${iconSize} text-ink/45 transition duration-500 group-hover:scale-110`} strokeWidth={1.1} />
    </div>
  );
}
