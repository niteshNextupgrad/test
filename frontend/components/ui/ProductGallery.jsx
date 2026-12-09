'use client';

import { useEffect, useState } from 'react';
import ProductImage from '@/components/ui/ProductImage';

export default function ProductGallery({ product }) {
  const fallbackImages = Array.isArray(product?.images) ? product.images.filter(Boolean) : [];
  const initialVariantImages = product?.variants?.find((variant) => Number(variant.stock || 0) > 0 && Array.isArray(variant.images) && variant.images.length)?.images || [];
  const baseImages = initialVariantImages.length ? initialVariantImages : fallbackImages;
  const [images, setImages] = useState(baseImages);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const handleVariantChange = (event) => {
      const nextImages = Array.isArray(event.detail?.images) ? event.detail.images.filter(Boolean) : [];
      setImages(nextImages.length ? nextImages : fallbackImages);
      setActiveIndex(0);
    };
    window.addEventListener('mystore:product-variant-change', handleVariantChange);
    return () => window.removeEventListener('mystore:product-variant-change', handleVariantChange);
  }, [product?.id, product?.images, product?.variants]);

  const activeImage = images[activeIndex] || product?.image || '';

  return (
    <div>
      <div className="group relative aspect-square overflow-hidden rounded-3xl bg-sand">
        <ProductImage product={{ ...product, image: activeImage }} iconSize="w-32 h-32" />
        {images.length > 1 && (
          <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
            {activeIndex + 1} / {images.length}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show product image ${index + 1}`}
              aria-pressed={activeIndex === index}
              className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
                activeIndex === index ? 'border-brand-600 ring-2 ring-brand-100' : 'border-line hover:border-brand-300'
              }`}
            >
              <img src={image} alt={`${product.name} view ${index + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}



// 'use client';

// import { useEffect, useMemo, useState } from 'react';
// import ProductImage from '@/components/ui/ProductImage';

// // Remove empty and duplicate image URLs while preserving their order.
// const uniqueImages = (...imageLists) => {
//   const seen = new Set();

//   return imageLists
//     .flatMap((list) => Array.isArray(list) ? list : [])
//     .filter((image) => {
//       if (typeof image !== 'string') return false;

//       const url = image.trim();

//       if (!url || seen.has(url)) return false;

//       seen.add(url);
//       return true;
//     });
// };

// export default function ProductGallery({ product }) {
//   // Common images uploaded in the main product form.
//   const fallbackImages = useMemo(
//     () => uniqueImages(product?.images),
//     [product?.images]
//   );

//   // Find the first available variant that has its own images.
//   const initialVariantImages = useMemo(() => {
//     const variant = product?.variants?.find(
//       (item) =>
//         Number(item.stock || 0) > 0 &&
//         Array.isArray(item.images) &&
//         item.images.length > 0
//     );

//     return uniqueImages(variant?.images);
//   }, [product?.variants]);

//   // Show variant-specific images first, followed by common images.
//   const baseImages = useMemo(
//     () => uniqueImages(initialVariantImages, fallbackImages),
//     [initialVariantImages, fallbackImages]
//   );

//   const [images, setImages] = useState(baseImages);
//   const [activeIndex, setActiveIndex] = useState(0);

//   const productId = product?._id || product?.id || product?.slug;

//   // Reset the gallery when a different product is loaded.
//   useEffect(() => {
//     setImages(baseImages);
//     setActiveIndex(0);
//   }, [productId, baseImages]);

//   // Listen for colour/variant selection from ProductActions.
//   useEffect(() => {
//     const handleVariantChange = (event) => {
//       const variantImages = uniqueImages(event.detail?.images);

//       // Selected variant images come first.
//       // Common product images remain available after them.
//       const combinedImages = uniqueImages(
//         variantImages,
//         fallbackImages
//       );

//       setImages(combinedImages);
//       setActiveIndex(0);
//     };

//     window.addEventListener(
//       'mystore:product-variant-change',
//       handleVariantChange
//     );

//     return () => {
//       window.removeEventListener(
//         'mystore:product-variant-change',
//         handleVariantChange
//       );
//     };
//   }, [fallbackImages]);

//   const activeImage =
//     images[activeIndex] ||
//     product?.image ||
//     fallbackImages[0] ||
//     '';

//   return (
//     <div className="w-full">
//       {/* Main product image */}
//       <div className="group relative aspect-square overflow-hidden rounded-3xl bg-sand">
//         <ProductImage
//           product={{
//             ...product,
//             image: activeImage,
//           }}
//           iconSize="w-32 h-32"
//         />

//         {images.length > 1 && (
//           <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
//             {activeIndex + 1} / {images.length}
//           </span>
//         )}
//       </div>

//       {/* Product image thumbnails */}
//       {images.length > 1 && (
//         <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
//           {images.map((image, index) => (
//             <button
//               key={`${image}-${index}`}
//               type="button"
//               onClick={() => setActiveIndex(index)}
//               aria-label={`Show product image ${index + 1}`}
//               aria-pressed={activeIndex === index}
//               className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
//                 activeIndex === index
//                   ? 'border-brand-600 ring-2 ring-brand-100'
//                   : 'border-line hover:border-brand-300'
//               }`}
//             >
//               <img
//                 src={image}
//                 alt={`${product?.name || 'Product'} view ${index + 1}`}
//                 loading="lazy"
//                 className="h-full w-full object-cover"
//               />
//             </button>
//           ))}
//         </div>
//       )}

//       {/* Image count information */}
//       {images.length > 0 && (
//         <p className="mt-2 text-xs text-gray-400">
//           {images.length} product {images.length === 1 ? 'image' : 'images'}
//         </p>
//       )}
//     </div>
//   );
// }
