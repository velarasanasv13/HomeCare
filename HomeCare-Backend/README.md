# HomeCare-Backend

Spring Boot 3.3.5 REST & WebSocket backend for the **HomeCare – Home Maintenance & Repair Booking Platform**.

## Features
- **Authentication & Security**: JWT access tokens + refresh token rotation, BCrypt(12), RBAC (`CUSTOMER`, `PROVIDER`, `ADMIN`), `/api/v1/auth/**` rate limiting, CORS, audit logging.
- **Catalog & Providers**: 8 seeded home service categories, dynamic search/filter, nearby provider ranking, availability slots, blocked dates.
- **Booking Engine**: Pessimistic-write locking (`PESSIMISTIC_WRITE`) to prevent double-booking, smart auto-assignment, dynamic price estimation with coupons & GST, valid status transitions (`PENDING -> ACCEPTED -> ON_THE_WAY -> ARRIVED -> IN_PROGRESS -> COMPLETED`).
- **Payments & Invoices**: Razorpay order creation, HMAC-SHA256 signature verification, provider commission settlements, OpenPDF digital invoice generation (`/api/v1/payments/{id}/invoice/pdf`).
- **Advanced Features**: Gemini AI Repair Assistant (`/api/v1/ai/repair-assistant`) with safety alerts, STOMP WebSocket live tracking & chat, Spring `@Scheduled` maintenance reminders, complaints & refunds.

## Tech Stack
- Java 17+ (compatible with Java 21), Spring Boot 3.3.5, Spring Security, Spring Data JPA, MySQL 8 / H2 (dev), Spring WebSocket, Spring Mail, OpenPDF, Springdoc OpenAPI, JUnit 5 & Mockito.

## Running Locally
1. Copy `.env.example` to `.env` or set environment variables.
2. **Dev mode (H2 in-memory, zero DB setup)**:
   ```bash
   mvn spring-boot:run
   ```
3. **Production mode (MySQL)**:
   Set `SPRING_PROFILES_ACTIVE=prod`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`.
4. **Swagger UI**: `http://localhost:8080/swagger-ui.html`

## Default Seeded Accounts
- **Admin**: `admin@homecare.in` / `Admin@123`
- **Customer**: `customer@homecare.in` / `Customer@123`
- **Provider**: `rajesh.plumber@homecare.in` / `Provider@123`

## Testing
```bash
mvn test
```

## Deployment (Railway / AWS)
Build and run via the included `Dockerfile`:
```bash
docker build -t homecare-backend .
docker run -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod -e DB_URL=... homecare-backend
```
