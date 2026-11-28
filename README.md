# HomeCare — Smart Home Maintenance & Repair Booking Platform

**HomeCare** is an end-to-end, full-stack home maintenance and repair booking platform built for **Customers**, **Service Technicians (Providers)**, and **Administrators**. It unifies a **Spring Boot 3.3.5** REST & WebSocket backend, a **React Native + Expo SDK 58** cross-platform app (Android APK & Vercel Web), and a **React + Vite** Admin Management Portal.

Whether a homeowner needs an urgent plumbing repair, AC foam-jet servicing, electrical diagnostics, or scheduled deep cleaning, HomeCare handles discovery, smart technician matching, conflict-free slot booking, real-time job tracking, AI-assisted troubleshooting, online payments, and PDF invoicing in one cohesive system.

---

## Live Links & Android APK Download

| Component | Link | Description |
|---|---|---|
| **Live Web App (Vercel)** | https://homecare-mobile.vercel.app | Expo Web app connected to the cloud backend |
| **Android APK Download** | [Download HomeCare.apk](https://expo.dev/artifacts/eas/FS1CHIqPLrlOsG8kWW8xYJGurrO_jlzujCsMY8yk6Sw.apk) | Standalone Android APK (EAS Preview Build) |

> **Note on Render Free Tier:** After 15 minutes of inactivity, Render's free container sleeps; the first request may take ~50–60 seconds to wake up.
> **Note on APK Hosting:** The compiled Android `.apk` is ~108 MB (above GitHub's 100 MB per-file limit), so it is hosted on Expo EAS and linked directly above.

---

## System Architecture

```text
┌───────────────────────────┐      ┌───────────────────────────┐
│   HomeCare-Mobile         │      │   HomeCare-Admin          │
│   Expo SDK 58 (RN + Web)  │      │   React + Vite + Tailwind │
│   Android APK / Vercel    │      │   Admin Portal            │
└─────────────┬─────────────┘      └─────────────┬─────────────┘
              │ HTTPS REST + STOMP WebSocket     │
              └────────────────┬─────────────────┘
                               ▼
              ┌──────────────────────────────────┐
              │   HomeCare-Backend (Render)      │
              │   Spring Boot 3.3.5 (Java 17)    │
              │   JWT + RBAC + Rate Limiting     │
              │   Pessimistic Booking Locking    │
              └───────┬──────────────────┬───────┘
                      │                  │
        ┌─────────────▼─────┐    ┌───────▼──────────────────┐
        │  MySQL 8 / H2     │    │  External Integrations   │
        │  JPA / Hibernate  │    │  Gemini AI · Razorpay    │
        └───────────────────┘    │  SMTP Mail · OpenPDF     │
                                 └──────────────────────────┘
```

---

## Repository Structure

```text
HomeCare/
├── HomeCare-Backend/   # Java 17 + Spring Boot 3.3.5 REST & WebSocket API
├── HomeCare-Mobile/    # React Native + Expo SDK 58 (Android APK & Vercel Web)
├── HomeCare-Admin/     # React + Vite + Tailwind Admin Management Portal
├── docs/               # APK download QR code & documentation assets
├── Dockerfile          # Root Docker build for Render (builds HomeCare-Backend)
└── README.md
```

---

## Detailed Features

### 1. Customer Experience (`HomeCare-Mobile`)
- **Onboarding & Secure Authentication**:
  - Animated Welcome screen with custom HomeCare branding and role-based entry (`Customer` vs `Service Provider`).
  - Form validation powered by **React Hook Form + Zod**, JWT access tokens + refresh token rotation stored in `expo-secure-store` (mobile) / `localStorage` (web).
  - Forgot-password & role-aware auto-redirection.
- **Service Catalog & Smart Discovery**:
  - 8 seeded service categories (**Plumbing, Electrical, Carpentry, Cleaning, AC Services, Painting, Appliance Repair, Pest Control**) with dynamic category hero visuals, search, and price/rating details.
- **Address Book & Location Services**:
  - Save, manage, and select multiple service addresses (`Home`, `Work`, etc.) with GPS location detection (`expo-location`) and nearby technician filtering.
- **Conflict-Free Booking Engine**:
  - Date & time-slot selection, smart technician auto-assignment or manual selection, coupon code application, emergency priority booking, and dynamic GST + commission price breakdown.
- **Payments & Digital PDF Invoices**:
  - Razorpay payment integration with server-side HMAC-SHA256 signature verification, payment history screen, and downloadable **OpenPDF** digital invoices.
- **Live Job Tracking & In-App Chat**:
  - Real-time booking status updates (`PENDING -> ACCEPTED -> ON_THE_WAY -> ARRIVED -> IN_PROGRESS -> COMPLETED`) and customer-technician messaging over **STOMP WebSockets**.
- **AI Repair Assistant**:
  - Text and photo-based home repair diagnostics powered by **Gemini AI**, including instant severity assessment and electrical/gas/water safety alerts.
- **Maintenance Reminders, Reviews & Support**:
  - Recurring home maintenance reminders, post-service ratings/reviews, notifications center, complaint & refund requests, and Light/Dark theme switching.

### 2. Service Provider (Technician) Experience (`HomeCare-Mobile`)
- **Provider Onboarding & Verification**: Dedicated technician registration and verification status tracking.
- **Dashboard & Earnings KPIs**: Overview of active jobs, completed services, ratings, and earnings settlements.
- **Job Lifecycle Management**: Accept or reject incoming booking requests and advance active jobs through each stage (`ACCEPTED -> ON_THE_WAY -> ARRIVED -> IN_PROGRESS -> COMPLETED`).
- **Schedule & Availability Control**: Configure working hours/slots and block unavailable dates to prevent overbooking.

### 3. Admin Portal (`HomeCare-Admin`)
- **Executive Dashboard**: Platform-wide KPIs for bookings, revenue, active providers, and customers.
- **Catalog Management**: Create, edit, and toggle service categories and individual services with pricing & duration rules.
- **User & Provider Operations**: Manage customer accounts, review/verify service providers, and oversee payouts & settlements.
- **Bookings, Complaints & Reports**: Monitor all bookings end-to-end, resolve customer complaints/refunds, inspect platform reports, and configure commission/tax settings.

### 4. Backend Architecture & Reliability (`HomeCare-Backend`)
- **Security & Access Control**: Stateless JWT authentication, refresh token rotation, BCrypt(12) password hashing, role-based access control (`CUSTOMER`, `PROVIDER`, `ADMIN`), `/api/v1/auth/**` rate limiting (`RateLimitFilter`), CORS, and admin audit logging.
- **Double-Booking Prevention**: Database-level `PESSIMISTIC_WRITE` locking during slot reservation.
- **Automated Scheduling & Notifications**: Spring `@Scheduled` maintenance reminder checks (`ReminderScheduler`) and email/in-app notifications.
- **Testing & Documentation**: Automated JUnit 5 & Mockito unit/integration tests plus interactive Swagger UI (`/swagger-ui.html`).

---

## Core API Modules (`/api/v1`)

| Module | Purpose |
|---|---|
| `/auth/**` | Registration, login, token refresh, password reset |
| `/services/**` | Categories, service catalog, search & filtering |
| `/addresses/**` | Customer address CRUD & default address selection |
| `/providers/**` | Nearby providers, profiles, availability & blocked dates |
| `/bookings/**` | Price estimation, booking creation, status transitions |
| `/payments/**` & `/invoices/**` | Razorpay orders, verification, settlements, PDF invoices |
| `/tracking/**` | Real-time location/status updates & chat |
| `/ai/repair-assistant` | Gemini AI repair troubleshooting & safety tips |
| `/reviews/**`, `/reminders/**`, `/complaints/**` | Ratings, scheduled reminders, disputes & refunds |
| `/admin/**` | Platform analytics, verification, settings & audit logs |

---

## Tech Stack

- **Backend**: Java 17, Spring Boot 3.3.5, Spring Security, Spring Data JPA, H2 (dev) / MySQL 8 (prod), STOMP WebSocket, OpenPDF, Springdoc OpenAPI, Lombok, JUnit 5
- **Mobile & Web Frontend**: React Native 0.88, Expo SDK 58, Expo Router, TypeScript, TanStack React Query, Zustand, React Hook Form, Zod, React Native Paper, Axios, Socket.IO / STOMP
- **Admin Dashboard**: React, Vite, Tailwind CSS
- **Cloud & CI/CD**: Render (Docker backend), Vercel (Expo Web), Expo EAS (Android APK)

---

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| **Customer** | `customer@homecare.in` | `Customer@123` |
| **Provider** | `rajesh.plumber@homecare.in` | `Provider@123` |
| **Admin** | `admin@homecare.in` | `Admin@123` |

---

## Running Locally

### 1. Backend (`HomeCare-Backend`)
```bash
cd HomeCare-Backend
mvn spring-boot:run
```
- Starts on `http://localhost:8080` using the `dev` profile (H2 in-memory DB with seeded demo data).
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- For MySQL production mode, set `SPRING_PROFILES_ACTIVE=prod`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET`.

### 2. Mobile & Web (`HomeCare-Mobile`)
```bash
cd HomeCare-Mobile
npm install
npx expo start
```
Configure `EXPO_PUBLIC_API_URL` in `.env` (for example `https://homecare-backend-g1vo.onrender.com/api/v1` or `http://localhost:8080/api/v1`).

### 3. Admin Portal (`HomeCare-Admin`)
```bash
cd HomeCare-Admin
npm install
npm run dev
```
