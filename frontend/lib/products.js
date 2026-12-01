// Shared mock catalogue. Replace with your API / database later.
// To use real photos, set `image: "/images/your-photo.jpg"` on a product.
// While `image` is empty, a designed placeholder is shown instead.

export const categories = [
  { slug: 'clothing', name: 'Clothing', count: 124, tone: 'from-[#e9dccb] to-[#cdb89a]', icon: 'shirt' },
  { slug: 'electronics', name: 'Electronics', count: 86, tone: 'from-[#cfdcd6] to-[#9fbbad]', icon: 'headphones' },
  { slug: 'home', name: 'Home & Living', count: 98, tone: 'from-[#f1d9ce] to-[#dfae98]', icon: 'lamp' },
  { slug: 'accessories', name: 'Accessories', count: 57, tone: 'from-[#dcd6e8] to-[#b4a9d1]', icon: 'watch' },
];

export const products = [
  {
    id: 1, name: 'Heritage Wool Overcoat', category: 'Clothing', price: 189, oldPrice: 249,
    rating: 4.8, reviews: 126, badge: 'Sale', icon: 'shirt',
    tone: 'from-[#e9dccb] to-[#cdb89a]', sizes: ['S', 'M', 'L', 'XL'], image: '',
  },
  {
    id: 2, name: 'Aero Wireless Headphones', category: 'Electronics', price: 149, oldPrice: null,
    rating: 4.7, reviews: 342, badge: 'Best seller', icon: 'headphones',
    tone: 'from-[#cfdcd6] to-[#9fbbad]', sizes: [], image: '',
  },
  {
    id: 3, name: 'Linen Table Lamp', category: 'Home & Living', price: 79, oldPrice: null,
    rating: 4.6, reviews: 58, badge: 'New', icon: 'lamp',
    tone: 'from-[#f1d9ce] to-[#dfae98]', sizes: [], image: '',
  },
  {
    id: 4, name: 'Meridian Automatic Watch', category: 'Accessories', price: 229, oldPrice: 279,
    rating: 4.9, reviews: 87, badge: 'Sale', icon: 'watch',
    tone: 'from-[#dcd6e8] to-[#b4a9d1]', sizes: [], image: '',
  },
  {
    id: 5, name: 'Everyday Cotton Tee', category: 'Clothing', price: 35, oldPrice: null,
    rating: 4.5, reviews: 410, badge: null, icon: 'shirt',
    tone: 'from-[#e8e4da] to-[#c7bfa9]', sizes: ['S', 'M', 'L', 'XL'], image: '',
  },
  {
    id: 6, name: 'Studio Smart Speaker', category: 'Electronics', price: 119, oldPrice: 139,
    rating: 4.4, reviews: 203, badge: 'Sale', icon: 'speaker',
    tone: 'from-[#d4dde6] to-[#a3b5c7]', sizes: [], image: '',
  },
  {
    id: 7, name: 'Stoneware Dinner Set', category: 'Home & Living', price: 94, oldPrice: null,
    rating: 4.7, reviews: 71, badge: 'New', icon: 'cup',
    tone: 'from-[#efe3d2] to-[#d9bf9b]', sizes: [], image: '',
  },
  {
    id: 8, name: 'Leather Weekender Bag', category: 'Accessories', price: 159, oldPrice: null,
    rating: 4.8, reviews: 96, badge: null, icon: 'bag',
    tone: 'from-[#e5d3c2] to-[#c19b7a]', sizes: [], image: '',
  },
];

export const getProduct = (id) => products.find((p) => String(p.id) === String(id)) ?? products[0];
