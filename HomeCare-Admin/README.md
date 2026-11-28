# HomeCare-Admin

React + TypeScript + Vite + Tailwind CSS administration dashboard for **HomeCare**.

## Features
- Admin JWT Authentication (`admin@homecare.in` / `Admin@123`)
- Live Platform Analytics & Recharts Breakdown
- Service Provider Verification (Approve / Reject / Suspend)
- Customer Management (Search, Block / Unblock)
- Categories & Services Catalog Management
- Bookings Monitor, Payment Transactions & Refunds, Commission Configuration
- Customer Complaints Resolution & Audit Trail Reports

## Setup & Run
```bash
npm install
cp .env.example .env
npm run dev
```

## Production Build
```bash
npm run build
```
Deploy the `dist/` folder to Vercel, Netlify, or AWS S3 + CloudFront with HTTPS pointing to your `HomeCare-Backend` URL.
