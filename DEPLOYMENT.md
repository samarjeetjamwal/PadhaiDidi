# PadhaiDidi Cloudflare Setup & Troubleshooting

You can deploy PadhaiDidi on **Cloudflare Pages** as **one single project** (recommended — no CORS setup or `VITE_API_URL` needed) or split it into **Cloudflare Worker + Cloudflare Pages**.

## Option A — Single Cloudflare Pages Project (Recommended)

This repo now includes `functions/api/solve.js`, which automatically runs `worker.js` at `/api/solve` on Cloudflare Pages.

1. Push the latest code (including `functions/api/solve.js` and the updated `worker.js`) to your GitHub repo (`padhaididi`).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select `padhaididi`.
3. Configure **Build settings**:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Open **Settings → Variables and Secrets** and add **both** for **Production** (and Preview if testing previews):
   - `NODE_VERSION` = `22` (Environment variable — required for Vite 8)
   - `GEMINI_API_KEY` = your Gemini API key (**add as Secret / Encrypted**)
   - Do **not** set `VITE_API_URL` when using Option A — the app will call `/api/solve` on the same domain automatically.
5. **Trigger a new deployment** (**Deployments → Retry deployment** or push a commit). Cloudflare only applies new variables/secrets on a fresh deploy.

### Quick 1-Second Health Check (Option A)
Open in your browser:
```
https://<your-project>.pages.dev/api/solve
```
You should see:
```json
{ "ok": true, "service": "padhaididi-solver", "api_key_configured": true, "model": "gemini-3.5-flash-lite" }
```
- If you see `404` or HTML instead of JSON: `functions/api/solve.js` was not pushed or deployed yet.
- If `api_key_configured` is `false`: `GEMINI_API_KEY` is missing or was added after the last deploy (add it as a Secret and redeploy).

---

## Option B — Separate Cloudflare Worker + Cloudflare Pages

Use this only if you want `worker.js` deployed separately:

1. **Deploy the Worker**:
   ```bash
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY -c wrangler.worker.toml
   npx wrangler deploy -c wrangler.worker.toml
   ```
2. Open `https://padhaididi-worker.<your-subdomain>.workers.dev/api/solve` in a browser and confirm `"api_key_configured": true`.
3. In **Cloudflare Pages → Settings → Variables and Secrets**, add:
   - `NODE_VERSION` = `22`
   - `VITE_API_URL` = `https://padhaididi-worker.<your-subdomain>.workers.dev/api/solve`
4. **Trigger a new Cloudflare Pages deployment** (Vite bakes `VITE_API_URL` into the bundle at *build time*, not runtime).

---

## Common Reasons Cloudflare Fails

| Symptom | Cause | Fix |
|---|---|---|
| Build fails on Cloudflare Pages | Default Node version is too old for Vite 8 | Set `NODE_VERSION` = `22` and retry build |
| `Could not reach the solver service` | Missing `functions/api/solve.js`, or wrong `VITE_API_URL`, or CORS block | Push `functions/api/solve.js` and remove `VITE_API_URL` (Option A), or recheck Worker URL |
| `GEMINI_API_KEY is not configured` | Secret missing or added to Preview instead of Production | Add `GEMINI_API_KEY` as a Secret in Production, then redeploy |
| `Gemini API key or request issue (HTTP 403/400)` | Invalid/restricted key or billing/quota issue | Generate a valid Gemini API key in Google AI Studio and update the Secret |
| `Could not solve this photo right now` with HTML response | Request hit SPA `index.html` instead of `/api/solve` | Make sure `functions/api/solve.js` is in the repo root and redeploy |

## Hostinger Custom Domain
1. In Cloudflare Pages → **Custom domains**, add your domain (e.g. `padhaididi.in` or `www.padhaididi.in`).
2. In Hostinger **DNS Zone Editor**, add the CNAME record Cloudflare displays pointing to `<your-project>.pages.dev`.
3. Once active, both the frontend and `/api/solve` work automatically on your custom domain.
