# HomeCare-Mobile

Cross-platform **React Native + Expo (SDK 58) + TypeScript** mobile application for **HomeCare** (Android & iOS), supporting both **Customer** and **Service Provider** roles.

## Design System
- **Primary Dark / Navy**: `#0F172A`
- **Warm Accent Orange**: `#F97316`
- **Soft Peach**: `#FFF0E6` / `#FCEEE5`
- **Secondary Teal**: `#0D9488`
- **Light & Dark Themes**: Toggleable from Profile.

## Key Modules
- **Onboarding & Auth**: Animated Welcome screen, Login, Customer & Provider Registration (React Hook Form + Zod), JWT + Refresh Token stored in `expo-secure-store`.
- **Customer App**: Home dashboard, Categories & Search, Smart Technician Selection, Date/Time Slot Booking, Coupon & Emergency Booking, Payment & Digital Invoice, Live Tracking & In-App Chat, AI Repair Assistant (text + photo), Reviews.
- **Provider App**: Verification Status, Earnings & Job KPIs, Accept/Reject Requests, Job Progress (`ON_THE_WAY -> ARRIVED -> IN_PROGRESS -> COMPLETED`).

## Physical Device Testing (Important)
When testing on a physical Android/iOS device via Expo Go, replace `localhost` in `.env` with your computer's LAN IP:
```env
EXPO_PUBLIC_API_URL=http://192.168.1.100:8080/api/v1
```

## Run & Typecheck
```bash
npm install
npx tsc --noEmit
npx expo start
```

## EAS Build (Android & iOS)
```bash
npx eas-cli@latest build --platform all --profile preview
```
