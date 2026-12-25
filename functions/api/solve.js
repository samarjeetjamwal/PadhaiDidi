/**
 * Cloudflare Pages Function — automatically serves /api/solve when this repo
 * is deployed to Cloudflare Pages (no separate Worker or VITE_API_URL required).
 *
 * Set GEMINI_API_KEY in:
 * Cloudflare Pages -> Your Project -> Settings -> Variables and Secrets -> Add Secret
 */
import worker from '../../worker.js';

export async function onRequest(context) {
  return worker.fetch(context.request, context.env);
}
