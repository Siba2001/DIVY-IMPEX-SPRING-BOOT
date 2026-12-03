# DIVY IMPEX — Java 21 Spring Boot & MySQL Backend

This directory contains the migrated backend for **DIVY IMPEX**, replacing Google Apps Script and Google Sheets with **Java 21**, **Spring Boot 3.2**, **Spring Security (JWT + BCrypt)**, **Spring Data JPA**, **Flyway**, and **MySQL** (`divy_impex_dev`).

---

## 1. Local Setup Instructions

### Prerequisites
- **Java 21** (Temurin / OpenJDK 21)
- **Apache Maven 3.9+**
- **MySQL 5.7+ or 8.x** running on `localhost:3306`
- **Node.js 18+** (for the React frontend)

### Environment Variables (Backend)
Configure these environment variables before starting the Spring Boot server (defaults are provided in `application.yml` for local development, but **always override secrets in production**):

| Variable | Description | Default (dev) |
|---|---|---|
| `DB_URL` | MySQL JDBC URL | `jdbc:mysql://localhost:3306/divy_impex_dev?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata&characterEncoding=UTF-8` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `root` |
| `JWT_SECRET` | 256-bit HMAC signing secret | Dev fallback in `application.yml` |
| `JWT_EXPIRATION_MS` | Token TTL in ms | `43200000` (12 hours) |
| `INITIAL_ADMIN_USERNAME` | First-boot admin username (if no admin exists) | *(empty)* |
| `INITIAL_ADMIN_PASSWORD` | First-boot admin password (min 8 chars) | *(empty)* |
| `ADMIN_PORTAL_KEY` | Optional Admin Security Portal key | *(empty)* |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |

### Run Backend
```powershell
cd backend-spring
$env:INITIAL_ADMIN_USERNAME="admin"
$env:INITIAL_ADMIN_PASSWORD="ChangeMe123!"
mvn spring-boot:run
```

### Run Frontend
Ensure `.env` in the repository root contains:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```
Then run:
```powershell
npm run dev
```

---

## 2. Database Schema & Flyway

Flyway migration `src/main/resources/db/migration/V1__init_schema.sql` automatically creates:
- `companies` (unique `code`)
- `workers` (unique `employee_id`)
- `users` (unique `username`, BCrypt `password_hash`, `role`, `worker_id`)
- `diamonds` (`DECIMAL(12,4)` weights, unique `(barcode, rough_cut_no)`, FKs to `companies` and `workers`)
- `histories` (audit trail indexed by `diamond_id` and `barcode`)
- `dispatches` (challan records + `diamonds_snapshot` JSON)

---

## 3. API Mapping (Google Apps Script -> Spring Boot REST)

| Legacy GAS Action | Spring Boot Endpoint | Roles Allowed |
|---|---|---|
| `login` / `loginUser` | `POST /api/auth/login` | Public |
| `verifyAdminAccess` | `POST /api/auth/verify-admin-access` | Public |
| `getInitialData` | `GET /api/data/initial` | `ADMIN`, `SUPERVISOR`, `WORKER` |
| `getCompanies` | `GET /api/companies` | `ADMIN`, `SUPERVISOR`, `WORKER` |
| `addCompany` | `POST /api/companies` | `ADMIN`, `SUPERVISOR` |
| `updateCompany` | `PUT /api/companies/{id}` | `ADMIN`, `SUPERVISOR` |
| `deleteCompany` | `DELETE /api/companies/{id}` | `ADMIN`, `SUPERVISOR` |
| `getWorkers` | `GET /api/workers` | `ADMIN`, `SUPERVISOR`, `WORKER` |
| `addWorker` | `POST /api/workers` | `ADMIN`, `SUPERVISOR` |
| `updateWorker` | `PUT /api/workers/{id}` | `ADMIN`, `SUPERVISOR` |
| `deleteWorker` | `DELETE /api/workers/{id}` | `ADMIN`, `SUPERVISOR` |
| `getDiamonds` | `GET /api/diamonds` | `ADMIN`, `SUPERVISOR`, `WORKER` |
| `receiveDiamondsBatch` | `POST /api/diamonds/receive-batch` | `ADMIN`, `SUPERVISOR` |
| `updateDiamond` | `PUT /api/diamonds` | `ADMIN`, `SUPERVISOR` |
| `assignDiamond` / `assignDiamondsBatch` | `POST /api/diamonds/assign` & `/assign-batch` | `ADMIN`, `SUPERVISOR` |
| `startWork` | `POST /api/diamonds/start-work` | `ADMIN`, `SUPERVISOR`, `WORKER` (own diamonds) |
| `markWorkCompleted` | `POST /api/diamonds/complete-work` | `ADMIN`, `SUPERVISOR`, `WORKER` (own diamonds) |
| `depositDiamond` | `POST /api/diamonds/deposit` | `ADMIN`, `SUPERVISOR`, `WORKER` (own diamonds) |
| `verifyDiamond` | `POST /api/diamonds/verify` | `ADMIN`, `SUPERVISOR` |
| `returnUnworkableDiamond` | `POST /api/diamonds/return-unworkable` | `ADMIN`, `SUPERVISOR` |
| `getHistory` | `GET /api/histories/diamond?query=...` | `ADMIN`, `SUPERVISOR`, `WORKER` |
| `submitDiamondsToCompany` | `POST /api/dispatches/submit` | `ADMIN`, `SUPERVISOR` |
| `getUsers` | `GET /api/users` | `ADMIN` |
| `createUser` | `POST /api/users` | `ADMIN` |
| `changeUserPassword` | `PUT /api/users/password` | `ADMIN` |
| `changeUserId` | `PUT /api/users/username` | `ADMIN` |
| `deleteUser` | `DELETE /api/users/{username}` | `ADMIN` |

---

## 4. Safe Data Migration from Google Sheets

Use `migration-tools/sheets-to-mysql.mjs` on a **read-only JSON export** of your Google Sheets data (never modify production sheets):
```powershell
node backend-spring/migration-tools/sheets-to-mysql.mjs sheets-export.json > seed-divy-impex.sql
mysql -u root -p divy_impex_dev < seed-divy-impex.sql
```
Legacy PBKDF2-HMAC-SHA256 and SHA-256 password hashes are verified via `LegacyPasswordVerifier` and transparently upgraded to BCrypt on first login.
