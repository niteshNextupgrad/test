const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const apiUrl = process.env.NEXT_PUBLIC_API_URL;

const staticRoutes = ['', '/shop', '/about', '/contact', '/faq', '/privacy', '/terms'];

async function getProductRoutes() {
  if (!apiUrl) return [];
  try {
    const firstResponse = await fetch(`${apiUrl}/products?limit=48&page=1&sort=newest`, {
      next: { revalidate: 3600 },
    });
    if (!firstResponse.ok) return [];
    const firstResult = await firstResponse.json();
    const firstData = firstResult?.data || {};
    const products = [...(firstData.products || [])];
    const totalPages = Math.max(1, Math.min(1042, Number(firstData.totalPages) || 1));

    if (totalPages > 1) {
      const remaining = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) => index + 2).map(async (page) => {
          const response = await fetch(`${apiUrl}/products?limit=48&page=${page}&sort=newest`, {
            next: { revalidate: 3600 },
          });
          if (!response.ok) return [];
          const result = await response.json();
          return result?.data?.products || [];
        })
      );
      remaining.forEach((pageProducts) => products.push(...pageProducts));
    }

    return products
      .filter((product) => product?._id)
      .map((product) => ({
        url: `${siteUrl}/product/${product._id}`,
        lastModified: product.updatedAt || product.createdAt || new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      }));
  } catch {
    return [];
  }
}

export default async function sitemap() {
  const pages = staticRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : route === '/shop' ? 0.9 : 0.5,
  }));
  return [...pages, ...(await getProductRoutes())];
}
