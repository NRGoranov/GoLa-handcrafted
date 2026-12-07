# GoLa Handcrafted - Luxury Inquiry Website

Mobile-first, high-performance Next.js single-page website for a handcrafted wooden and leather handbag atelier.

## 1) Install

```bash
npm install
```

## 2) Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 3) Deploy to Vercel

1. Push this project to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Set project environment variables from `.env.example`.
4. Deploy.

## 4) Configure email (Nodemailer)

Create a `.env.local` file:

```env
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
TO_EMAIL=your-inbox@example.com
```

The inquiry form sends submissions via `POST /api/inquiry`, which validates input and sends mail through `lib/mail.ts`.

## 5) Update products and images

- Product content lives in `lib/products.ts`.
- Each product has `id`, `name`, `description`, `dimensions`, `images`, and `customizable`.
- Place optimized image assets in `public/images` and reference them with absolute paths like `/images/petite-01.jpg`.
- The collection grid and modal will automatically reflect updated product data.

## 6) Add 3D models later (GLB)

`components/ProductViewer.tsx` is structured to support replacing the image viewer with a 3D viewer.

Recommended approach:

1. Add `.glb` files into `public/models`.
2. Extend the product model to include a model path (example: `model: "/models/petite.glb"`).
3. Update `ProductViewer`:
   - keep fallback image gallery,
   - conditionally render a GLB viewer when model exists.
4. Optionally integrate React Three Fiber (`@react-three/fiber`, `@react-three/drei`) only when needed to keep baseline bundle lean.

---

## Project scripts

- `npm run dev` - start local development server
- `npm run build` - production build
- `npm run start` - run production server
- `npm run lint` - run lint checks
- `npm run typecheck` - run TypeScript checks

## Assembly media performance

The checked-in original is the source master, not the browser playback asset. `npm run media:prepare` generates two 24 fps, seek-oriented H.264 variants and first/last-frame WebP posters. `prebuild` and `predev` invoke it; generated files are intentionally ignored. Linux/Windows x64 and macOS binaries are pinned as optional dependencies; other platforms can set `FFMPEG_PATH` to an installed FFmpeg. No video transcoding runs in a request or in a browser. Source: 1924×1076, 241 frames, 10.041667 s, 31,250,167 bytes. Reference encodes measured desktop 1440×806, 5,704,410 bytes, GOP 4, SSIM 0.989649; portrait phone 540×960, 2,605,835 bytes, GOP 6, SSIM 0.984194 relative to the resized/cropped master. The mobile crop uses the same centered portrait framing. Landscape phones and tablets use the landscape encode. The first poster renders independently of video readiness. Reduced motion and studio previews use the final still.

The hero coalesces scroll updates into one animation frame, caches geometry, queues only the most recent seek, paints completed frames before seeking again, caps mobile canvas resolution and changes mobile pin styles only at boundaries. Device and browser testing is still required: cold/warm caches, fast/reverse scroll, portrait/landscape, iOS Safari, Android Chrome, gallery/modal and navigation. The data-assembly-ready and data-assembly-frame attributes are diagnostic only. GSAP still enhances desktop page scroll; touch and reduced motion stay native.
