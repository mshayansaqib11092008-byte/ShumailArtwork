# Shumail's Shizz Bliss Studio — Netlify Edition

The PHP store, converted so it runs free on **Netlify** (no PHP needed).

| Before (PHP)                         | Now (Netlify)                                             |
|--------------------------------------|-----------------------------------------------------------|
| `*.php` pages + `includes/`          | Plain `.html` pages + `js/layout.js` (header/footer/cart) |
| `data/products.json` edited by PHP   | Same file used as the starting catalog; live edits are saved in **Netlify Blobs** |
| `save-order.php` → `orders.json`     | `netlify/functions/orders.mjs` → Netlify Blobs            |
| `admin/*.php` + PHP session          | `public/admin/index.html` + `login.mjs` (signed token)    |
| `assets/uploads/` (file uploads)     | `upload.mjs` + `media.mjs` (stored in Netlify Blobs)      |

## Deploy (free, ~5 minutes)

> Use Git (or the Netlify CLI) — **not** drag-and-drop. Drag-and-drop doesn't install the packages the admin functions need.

1. Create a GitHub repo and upload the contents of **this folder** (`netlify/`, `public/`, `netlify.toml`, `package.json`).
   Do **not** upload the old `php/` folder (it's 600 MB of Windows PHP binaries you no longer need).
2. In Netlify: **Add new site → Import from Git** → pick the repo. Settings are read from `netlify.toml` automatically.
3. Before/after the first deploy: **Site configuration → Environment variables → Add**
   - `ADMIN_PASSWORD` = your new admin password  (**important** — the old password was in the code; pick a new one)
   - *(optional)* `SESSION_SECRET` = any long random text
4. Deploy. Your store is live; the admin panel is at `https://YOUR-SITE.netlify.app/admin/`.

## Using the admin
- **Products:** add / edit / delete, upload pictures (auto-shrunk in your browser), paste YouTube or video links. Changes are live instantly.
- **Orders:** every order placed through the cart appears here; change status (pending → delivered) or delete.
- Customers also still get the **Order via WhatsApp** button.

## Limits to know about
- Direct uploads are limited to ~5 MB per file (Netlify function limit). For videos, paste a **YouTube link** or a direct `.mp4` URL.
- Orders are only visible in the admin panel — Netlify doesn't email them. Check the Orders tab (a dot shows pending orders), or tell customers to use WhatsApp for urgent orders.
- Contact / Commission forms still open the customer's email app or WhatsApp (same as before).

## Run locally (optional)
```bash
npm install
npx netlify dev      # http://localhost:8888  (admin at /admin/)
```

## Cleanup note
`data/products.json` still contains a test product named "nknk" (price Rs. 8,999). Delete it from the admin after deploying.
