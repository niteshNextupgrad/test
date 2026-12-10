# MyStore review package notes

## Included updates
- Added Light / Dark / System theme selection with local persistence and system preference support.
- Added an early theme bootstrap to reduce theme flash on page load.
- Added shared dark-mode design token overrides and updated key storefront surfaces to use theme tokens.
- Added a keyboard-visible focus treatment, skip-to-main-content link, and reduced-motion support.
- Added global metadata defaults, homepage metadata, product-specific metadata, product JSON-LD, robots.txt, and sitemap generation.
- Added no-index metadata for admin and seller workspace routes and private-route layouts where applicable.
- Fixed the malformed seller layout metadata object found during review.

## Configuration required before deployment
Set these frontend environment variables for the actual deployment:
- `NEXT_PUBLIC_SITE_URL=https://your-real-store-domain.example`
- `NEXT_PUBLIC_API_URL=https://your-backend-api.example`

The sitemap currently includes the first 48 products returned by the products API. If the store has more than 48 products, extend sitemap generation to paginate through all published products or expose a dedicated sitemap endpoint.

## Validation performed
- Backend JavaScript files passed `node --check`.
- JSON files, including package manifests, passed JSON parsing.
- The project build was not run in this environment because dependencies are not installed and a full dependency install/build could not be completed here. Run `npm install` and `npm run build` in `frontend`, and `npm install` in `backend`, before deployment.

## Important scope note
This package contains theme, SEO, accessibility, and the fixes listed above. It is not a guarantee that every existing business workflow has been fully tested end-to-end against a live database, payment gateway, email provider, or push-notification service.
