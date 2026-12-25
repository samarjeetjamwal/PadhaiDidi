# PadhaiDidi Deployment Chain

This repository ships both the **Vite + React** mobile-first frontend and the **Cloudflare Worker (`worker.js`)** proxy for Gemini Vision.

## 1. GitHub
Push this project to a GitHub repository named `padhaididi`.

## 2. Cloudflare Worker (Backend Proxy)
```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```
Copy your deployed Worker URL (for example `https://padhaididi-worker.<your-subdomain>.workers.dev/api/solve`).

## 3. Cloudflare Pages (Frontend)
1. Connect the `padhaididi` GitHub repository in Cloudflare Pages.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Add environment variable:
   - `VITE_API_URL` = `https://padhaididi-worker.<your-subdomain>.workers.dev/api/solve`
5. Deploy and verify the `*.pages.dev` preview URL.

## 4. Hostinger Custom Domain
1. In Cloudflare Pages, go to **Custom domains** → add your domain (e.g. `padhaididi.in` or `www.padhaididi.in`).
2. In Hostinger DNS Zone Editor, add the CNAME record shown by Cloudflare pointing to your `*.pages.dev` hostname.
3. Once verified, optionally set `ALLOWED_ORIGIN` in `wrangler.toml` to your custom domain and redeploy the Worker.

## Privacy Note
No homework photos are stored on any server. Images are resized on the student's device (max 1024px long edge), processed in memory with `store: false`, and immediately discarded.
