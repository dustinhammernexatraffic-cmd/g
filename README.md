# Gemstone and jewellery store

An online store for gemstones, rudraksha and jewellery, with an admin area. Built with Next.js 16, React 19, Tailwind 4 and a SQLite database.

## Run it on your computer

You need Node.js 20.9 or newer.

```powershell
npm install
```

```powershell
npm run setup
```

```powershell
npm run dev
```

Open http://localhost:3000. The first `npm run setup` creates `.env.local`, the database, an admin account and the sample catalogue. It is safe to run again: existing data is kept.

## Admin

Go to http://localhost:3000/admin. The email and password are `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local`. They are only used to create the first account, so change the password later in the shop under Account, Profile.

| To change | Go to |
| --- | --- |
| Brand name, tagline, contact details, GSTIN, shipping and cash on delivery rules | Settings |
| Products, pictures, prices, stock | Products |
| Order status, tracking, refunds | Orders, Returns |
| Announcement bar and homepage banners | Banners |
| About page, policies, journal, FAQs | Content |
| Laboratory report numbers that buyers can check | Certificates |
| Custom designs, consultations and messages | Requests |
| A copy of every email | Emails |

## Before you open

1. **Settings**: your brand name (the current one is a placeholder), phone, WhatsApp number, email, address and GSTIN. Invoices are marked "Test copy" until a GSTIN is set.
2. **Sample data**: Settings has a "Remove sample data" button. It deletes the sample products, reviews, certificates and orders.
3. **Payments**: add your Razorpay keys (below) and set `TEST_PAYMENTS=false`.
4. **Email**: add your SMTP details (below). Until then, emails are saved in Admin, Emails, and not sent.
5. **About page**: write your own story. The current text makes no claims about your history.
6. **Photos**: the lifestyle photos, including the "On Instagram" section, are stock photos loaded from Unsplash. Replace them in `src/lib/photos.ts`. Product pictures are computer images of the samples.
7. **Legal and tax**: have the four policies checked by a lawyer and the GST rates and HSN codes checked by an accountant. Each product has its own rate and code.

## Settings file

`.env.local` holds keys and passwords. Do not share it or commit it. `.env.example` lists every setting.

| Name | What it does |
| --- | --- |
| `SITE_URL` | The public address, such as `https://www.example.com`. Used in emails, the sitemap and secure cookies. |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | A local file by default. Can be a Turso address and token. |
| `UPLOAD_DIR` | The folder for uploaded pictures and customer design files. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | UPI, cards and net banking. |
| `TEST_PAYMENTS` | `true` shows a pretend payment when there are no Razorpay keys. Never use it on the live site. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Your email provider. |

Restart the site after changing this file.

### Razorpay

1. Start with **test mode** keys from the Razorpay dashboard and place an order with each payment type.
2. Add a webhook to `<SITE_URL>/api/razorpay/webhook` with the events `payment.captured` and `order.paid`. Put its secret in `RAZORPAY_WEBHOOK_SECRET`. This confirms orders when a buyer pays and closes the page too early.
3. Switch to live keys when the test orders work.

Refunding a Razorpay order or return in Admin sends the money back through Razorpay straight away. For cash on delivery, you send the money yourself by UPI or bank transfer, and Admin records it.

## Put it online

The simplest choice is a small server (VPS) with Node.js and a folder that is kept between restarts:

```powershell
npm ci
```

```powershell
npm run setup
```

```powershell
npm run build
```

```powershell
npm run start
```

Put it behind HTTPS and set `SITE_URL` to the `https://` address. Keep it running with a process manager such as pm2 or systemd, and run one copy of the site: the sign-in limits and the file database expect that. The web server in front (nginx or similar) must set `X-Forwarded-For` to the visitor's address and replace any value the visitor sent, because the limit on sign-in attempts uses it.

Hosts that wipe the disk between requests, such as Vercel, need a Turso database and a different home for uploads. `src/lib/files.ts` is the only file that reads and writes them.

## Backups

Back up the whole `data` folder every day. It holds the database and all uploads. Stop the site first, or copy `store.db`, `store.db-wal` and `store.db-shm` together.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site while you work on it |
| `npm run build`, `npm run start` | Builds and runs the live version |
| `npm run typecheck` | Checks the code for type errors |
| `npm run setup` | Creates anything that is missing |
| `npm run db:reset` | Deletes the store data and adds the samples again. Stops if there are real orders. |

## Where things are

| Folder | Contents |
| --- | --- |
| `src/app/(store)` | Shop pages |
| `src/app/admin` | Admin pages and actions |
| `src/app/actions` | Cart, checkout, account and form actions |
| `src/lib` | Prices, GST, orders, payments, email, sign-in |
| `src/components` | Shared parts of the pages |
| `scripts/seed` | Sample catalogue and text |
| `data` | Database and uploads, not committed |
