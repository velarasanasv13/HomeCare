# HomeCare — Smart Home Maintenance & Repair Booking Platform

**HomeCare** is a full-stack, cross-platform home maintenance and repair booking platform connecting **Customers**, **Service Technicians (Providers)**, and **Administrators**. It includes a **Spring Boot** REST & WebSocket backend, a **React Native + Expo (Android & Web)** application, and a **React + Vite Admin Dashboard**.

---

## Live Links & Android APK Download

| Component | Link | Notes |
|---|---|---|
| **Live Web App (Vercel)** | https://homecare-mobile.vercel.app | Expo Web frontend connected to Render backend |
| **Live Backend API (Render)** | https://homecare-backend-g1vo.onrender.com | Spring Boot 3.3.5 REST & STOMP WebSocket API |
| **Swagger API Docs** | https://homecare-backend-g1vo.onrender.com/swagger-ui.html | Interactive OpenAPI documentation |
| **Android APK Download** | [Download HomeCare.apk](https://expo.dev/artifacts/eas/FS1CHIqPLrlOsG8kWW8xYJGurrO_jlzujCsMY8yk6Sw.apk) | Standalone Android APK (EAS Preview Build) |

> **Note on Render Free Tier:** If the backend has been idle for 15+ minutes, the first request may take ~50–60 seconds while Render wakes up.
> **Note on APK File:** The compiled APK is ~108 MB (exceeds GitHub's 100 MB file limit), so it is hosted via Expo EAS and linked above.

### Scan QR Code to Download Android APK

![Download HomeCare Android APK](docs/homecare_android_qr.png)

---

## Repository Structure

```text
HomeCare/
├── HomeCare-Backend/   # Java 17 + Spring Boot 3.3.5 REST & WebSocket API
├── HomeCare-Mobile/    # React Native + Expo SDK 58 (Android APK & Vercel Web)
├── HomeCare-Admin/     # React + Vite Admin Management Portal
├── docs/               # APK download QR code and documentation assets
├── Dockerfile          # Root Docker build for Render (builds HomeCare-Backend)
└── README.md
```

---

## Key Features

### Customer App (`HomeCare-Mobile`)
- **Onboarding & Auth**: Animated Welcome screen, Login, Registration (React Hook Form + Zod), JWT access + refresh token rotation.
- **Smart Service Discovery**: 8 seeded service categories (Plumbing, Electrical, Carpentry, Cleaning, AC Services, Painting, Appliance Repair, Pest Control) with search and filters.
- **Address & Location Support**: Save multiple addresses, GPS/location detection, and nearby provider filtering.
- **Booking Engine**: Date/time slot booking, coupon & emergency booking, dynamic pricing with GST, and status tracking (`PENDING -> ACCEPTED -> ON_THE_WAY -> ARRIVED -> IN_PROGRESS -> COMPLETED`).
- **Payments & Invoices**: Razorpay integration and downloadable OpenPDF digital invoices.
- **AI Repair Assistant**: Text & image-based troubleshooting powered by Gemini AI with safety alerts.
- **Live Tracking & In-App Chat**: Real-time updates over STOMP WebSockets.

### Service Provider App (`HomeCare-Mobile`)
- **Provider Dashboard**: Verification status, earnings, and job KPIs.
- **Job & Schedule Management**: Accept/reject booking requests, manage availability slots & blocked dates, and update live job progress.

### Admin Dashboard (`HomeCare-Admin`)
- Manage categories, services, users, provider verification, bookings, settlements, complaints, and platform settings.

### Backend (`HomeCare-Backend`)
- Spring Boot 3.3.5, Spring Security (JWT + RBAC + rate limiting), Spring Data JPA (MySQL 8 / H2 dev), pessimistic-write locking (`PESSIMISTIC_WRITE`) to prevent double-booking, WebSockets, Spring Mail, OpenPDF, and JUnit 5 tests.

---

## Tech Stack

- **Backend**: Java 17, Spring Boot 3.3.5, Spring Security, Spring Data JPA, H2 / MySQL 8, STOMP WebSocket, OpenPDF, Springdoc OpenAPI
- **Mobile & Web Frontend**: React Native 0.88, Expo SDK 58, Expo Router, TypeScript, React Query (`@tanstack/react-query`), Zustand, React Native Paper, Axios
- **Admin Frontend**: React, Vite
- **Deployment**: Render (Docker backend), Vercel (Expo Web), Expo EAS (Android APK)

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
- Runs on `http://localhost:8080` using the `dev` profile (H2 in-memory DB).
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### 2. Mobile & Web (`HomeCare-Mobile`)
```bash
cd HomeCare-Mobile
npm install
npx expo start
```
Set `EXPO_PUBLIC_API_URL` in `.env` (for example `https://homecare-backend-g1vo.onrender.com/api/v1` or `http://localhost:8080/api/v1`).

### 3. Admin Portal (`HomeCare-Admin`)
```bash
cd HomeCare-Admin
npm install
npm run dev
```
