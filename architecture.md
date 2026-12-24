# Architecture

## Existing design and implementation

This is an imported, multi-page Arabic static HTML website. Preserve its existing visual design, content, images, responsive behavior, and URL paths rather than redesigning it. The ZIP includes the homepage, informational and contact pages, early-childhood content, documents, product/use pages, and QR-related content, with image assets stored alongside the HTML pages.

## Hosting

Serve the imported files directly from `public/`. Use a lightweight Python HTTP server on port 3000 for managed Preview. Publish static files using a no-op build (`true`) with `public` as the output directory. Do not enable backend or database features.
