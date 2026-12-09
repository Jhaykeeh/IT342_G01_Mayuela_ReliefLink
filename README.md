# ReliefLink — IT342 Project Increment 2

ReliefLink is a role-based disaster-relief coordination app. Increment 2 adds real user profile management, forgot/reset password, and change-password flows, plus a full visual refresh of the existing app.

- Backend: `backend/relieflink-backend` — Spring Boot 4.1.2, Java 17, Spring Security (stateless JWT), Spring Data JPA, Validation, Lombok, jjwt 0.12.6, BCrypt, Spring Mail, PostgreSQL.
- Frontend: `web` — Vite 6 + React 19 + react-router-dom 7 + axios + `@react-google-maps/api`; icons are inline SVG.

## Getting started

1. Copy `backend/relieflink-backend/src/main/resources/application-local.properties.example` to `application-local.properties` in the same folder and fill in your database and JWT values. That file is gitignored.
2. Start the backend:
   ```powershell
   cd backend/relieflink-backend
   .\mvnw.cmd spring-boot:run
   ```
3. Start the frontend (Node 20.11+):
   ```powershell
   cd web
   npm install
   npm run dev
   ```
   The frontend defaults to `http://localhost:8080`; override with `VITE_API_URL` (see `.env.example`). CORS allows `http://localhost:5173`.

Build/verify commands:

```powershell
.\backend\relieflink-backend\mvnw.cmd -DskipTests compile   # set JAVA_HOME to a JDK 17 install first
cd web; npm run lint; npm run build
```

## Running Backend Tests

Run the backend integration test suite (JUnit 5 + Spring Boot Test + MockMvc):

```powershell
cd backend/relieflink-backend
.\mvnw.cmd test
```

macOS/Linux:

```bash
./mvnw test
```

Tests run automatically against an isolated H2 in-memory profile (`test`) configured in `src/test/resources/application-test.properties`, so they do not require PostgreSQL/Supabase credentials and do not affect Supabase data.

## Google Maps setup (Feature 3)

Add the key to `web/.env` (this file is gitignored) so Vite can expose it to the frontend:

```env
VITE_API_URL=http://localhost:8080
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

Enable the **Maps JavaScript API**, **Places API**, and **Geocoding API** in Google Cloud for that key. Restrict the key to your frontend origins such as `http://localhost:5173`. The key is intentionally not committed; `.env.example` contains only a placeholder.

The interactive map is available at `/map` for requesters, donors, and admins, and `/requests` has a List/Map toggle. The submission form at `/requests/new` uses Places autocomplete, a click/drag map picker, reverse geocoding, and browser geolocation. If the key is missing, the map APIs fail, or the browser is offline, the UI falls back to manual location/coordinate entry and the list view.

## In-kind donations (Feature 6)

Donors can open an approved or in-progress request at `/requests/:id` and choose **In-kind donation**. The modal lets them select items from the request's needed resources or add custom items, enter quantities and units, and include optional delivery/dropoff notes.

New in-kind donations are saved with `donation_type = IN_KIND`, `amount = 0`, and `status = RECORDED`. The UI confirms that the pledge is recorded and awaiting administrator confirmation. Administrators can then move the record to `CONFIRMED` or `CANCELLED` through the API. Confirmed and recorded items contribute to the request's donation progress.

Endpoints:

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/donations/in-kind` | DONOR | Record one or more physical items for an approved/in-progress request |
| PATCH | `/api/admin/donations/{donationId}/confirm` | ADMIN | Confirm or cancel a recorded in-kind donation |

Example JSON:

```json
POST /api/donations/in-kind
{"requestId":1,"items":[{"itemName":"Bottled water","quantity":20,"unit":"boxes"}],"deliveryNotes":"Drop off at the barangay hall before 5 PM."}

PATCH /api/admin/donations/1/confirm
{"status":"CONFIRMED"}
```

The `PATCH` body is optional and defaults to `CONFIRMED`; use `{"status":"CANCELLED"}` to cancel. Donation records are stored in the new `donations` and `in_kind_donation_items` tables created by `ddl-auto=update`.

## Donation and request monitoring (Feature 7)

Donation records support both `IN_KIND` and `MONETARY` types. Status values are `RECORDED`, `CONFIRMED`, `CANCELLED`, and `PAID`. Every donation response includes the linked request title/location, donor summary, type, amount, status, timestamps, and itemized goods for in-kind donations.

- Donors can view paginated pledge history at `/donor/donations`, filter by status and donation type, inspect itemized goods, and open the linked request.
- Requesters see enriched tracking at `/requests/my`: aggregated confirmed versus recorded in-kind progress, confirmed/recorded monetary totals, and the donation breakdown per request.
- Admins can use `/admin/dashboard` and `/admin/donations` for KPI cards, the pending verification queue, and the donation monitoring table with status/type filters plus inline Confirm/Cancel actions.

Endpoints:

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/donations/my?page=0&size=10&status=RECORDED&donationType=IN_KIND` | DONOR | Paginated donor pledge history |
| GET | `/api/requests/my` | REQUESTER | Requests with donation summary and per-donation breakdown |
| GET | `/api/admin/monitoring/summary` | ADMIN | Request, monetary, and in-kind monitoring totals |
| GET | `/api/admin/donations?status=RECORDED&donationType=IN_KIND` | ADMIN | Filtered donation monitoring list |

## Configuration and email

`application.properties` contains safe placeholders only. Values come from environment variables or the gitignored `application-local.properties`:

| Variable | Purpose | Default |
| --- | --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Supabase PostgreSQL connection | required |
| `JWT_SECRET` | HMAC signing secret | required |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Seeded admin account | `admin@relieflink.com` / `Admin@12345` / `ReliefLink Admin` |
| `MAIL_HOST` | SMTP host. Empty = console fallback | empty |
| `MAIL_PORT` | SMTP port | `587` |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | SMTP credentials | empty |
| `MAIL_FROM` | Sender address | `no-reply@relieflink.local` |
| `RESET_URL` | Frontend reset page used in the email link | `http://localhost:5173/reset-password` |

Mail is only attempted when `MAIL_HOST` is set. With no SMTP configured, the reset link is logged to the backend console with the prefix `SMTP not configured - password reset link for ...`, so the whole flow is demoable locally. SMTP failures also fall back to the console. The API never returns the token.

## API endpoints

Increment 1 (unchanged):

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Register DONOR or REQUESTER |
| POST | `/api/auth/login` | public | Issue JWT |
| POST | `/api/auth/logout` | Bearer | Revoke current JWT (jti) |
| GET | `/api/auth/me` | Bearer | Current user summary |
| GET | `/api/{role}/dashboard` | role | Role dashboard; admin includes counts |

Increment 2 (new):

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/users/me` | Bearer | Full profile of the JWT subject |
| PUT | `/api/users/me` | Bearer | Update `fullName` and `contactNumber` only |
| PUT | `/api/users/me/password` | Bearer | Change password; validates current, confirm, and difference; revokes the current JWT |
| POST | `/api/auth/forgot-password` | public | Always returns the same 200 message; emails/logs a single-use 15-minute link |
| POST | `/api/auth/reset-password` | public | Consumes the token and sets a new password (8-72 chars) |

Feature 6 (in-kind donations):

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/donations/in-kind` | DONOR | Record in-kind items for an approved/in-progress request; status starts as `RECORDED` |
| PATCH | `/api/admin/donations/{donationId}/confirm` | ADMIN | Move a recorded in-kind donation to `CONFIRMED` or `CANCELLED` |

Feature 7 (donation and request monitoring):

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/donations/my` | DONOR | Paginated donation history; filters: `status`, `donationType`, `page`, `size` |
| GET | `/api/requests/my` | REQUESTER | Request list enriched with donation summary and breakdown |
| GET | `/api/admin/monitoring/summary` | ADMIN | Request and donation KPI totals |
| GET | `/api/admin/donations` | ADMIN | Donation monitoring list; filters: `status`, `donationType` |

Example JSON bodies:

```json
PUT /api/users/me        {"fullName":"Juan Dela Cruz","contactNumber":"0917 123 4567"}
PUT /api/users/me/password {"currentPassword":"OldPass123","newPassword":"NewPass456","confirmPassword":"NewPass456"}
POST /api/auth/forgot-password {"email":"donor@example.com"}
POST /api/auth/reset-password {"token":"<token-from-link>","newPassword":"NewPass456"}
```

Errors keep the existing shape: `{ "status": 400, "message": "...", "errors": { "field": "..." } }`. Validation failures populate `errors`; invalid/expired/used reset links and password mismatches use `message`.

## Testing forgot/reset locally

1. Register or log in as a donor/requester. Keep the backend console visible.
2. `POST /api/auth/forgot-password` with that email (or use the Login → Forgot password page). The response is always `If an account exists for that email, a password reset link has been sent.`
3. Copy the URL from the backend console (`http://localhost:5173/reset-password?token=...`) and open it in the browser.
4. Enter a new password (8-72 characters) and confirm. You are redirected to `/login` with a success message; log in with the new password.
5. Reusing the same link returns `This password reset link has already been used`. Requesting another link invalidates earlier unused links.
6. To check expiry without waiting 15 minutes, set the stored token's `expires_at` to the past (local database only):
   ```sql
   UPDATE password_reset_tokens SET expires_at = NOW() - INTERVAL '1 minute' WHERE used = false;
   ```
   Then submit that link again: `This password reset link has expired`.
7. Unknown emails return the same generic 200 message and produce no link.

Admin test account (seeded on startup if the email is unused): `admin@relieflink.com` / `Admin@12345`. Override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` if desired. The admin navbar now has a Profile link.

## Files created / changed

**Backend created**

- `dto/ProfileUpdateRequest.java`, `dto/ForgotPasswordRequest.java`, `dto/ResetPasswordRequest.java`, `dto/ChangePasswordRequest.java`
- `model/PasswordResetToken.java`, `repository/PasswordResetTokenRepository.java`
- `service/PasswordResetService.java`, `config/MailConfig.java`, `controller/UserController.java`
- `src/main/resources/application-local.properties.example`

**Backend changed**

- `pom.xml` (spring-boot-starter-mail)
- `service/AuthService.java` (profile update, change password + jti revocation)
- `controller/AuthController.java` (forgot/reset endpoints)
- `config/SecurityConfig.java` (public forgot/reset)
- `exception/GlobalExceptionHandler.java` (missing-header JSON error)
- `src/main/resources/application.properties` (mail/reset env placeholders)

**Frontend created**

- `components/Button.jsx`, `Input.jsx`, `PasswordInput.jsx`, `Alert.jsx`, `Card.jsx`, `Avatar.jsx`, `Badge.jsx`, `Brand.jsx`, `AuthLayout.jsx`, `PasswordStrength.jsx`
- `pages/Profile.jsx`, `pages/ForgotPassword.jsx`, `pages/ResetPassword.jsx`
- `utils/password.js`

**Frontend changed**

- `App.jsx` (new public/profile routes), `index.html`, `src/index.css` (design system)
- `api/api.js` (avoid hard redirect on auth-related errors), `context/AuthContext.jsx` (`updateUser`)
- `components/Layout.jsx` (responsive shell, user chip, admin Profile link)
- `pages/Login.jsx`, `pages/Register.jsx`, `pages/Dashboard.jsx`, `pages/ComingSoon.jsx`
- `components/ProtectedRoute.jsx` unchanged; role guarding, login/logout, and dashboards keep their Increment 1 behavior.

## Manual test checklist

**Profile edit (browser)**

- [ ] Log in as each role; open `/{role}/profile`; data matches `/api/users/me`.
- [ ] Change full name and contact number, save; success alert appears and navbar name updates.
- [ ] Reload page and confirm persisted values; email and role are read-only.
- [ ] Submit blank name, >100-character name, and malformed contact; inline errors appear and nothing is saved.

**Other-user protection (Postman)**

- [ ] GET/PUT `/api/users/me` with user A's token always returns A's data even if a body/query contains user B's id.
- [ ] Same requests without `Authorization` return 401 JSON `Authentication required`.
- [ ] A REQUESTER token cannot access `/api/admin/dashboard` (403) and vice versa.

**Forgot/reset happy path**

- [ ] Unknown and known emails both return the identical generic 200 message.
- [ ] Console link is present when `MAIL_HOST` is empty; no token appears in the API response.
- [ ] Open link, reset with mismatched/short password → inline errors; valid password → `/login` with success message.
- [ ] Old password is rejected at login; new password works.

**Expired and reused token**

- [ ] Second request invalidates the first unused link (first returns "already been used").
- [ ] Consumed link reused → 400 with clear message.
- [ ] Expired (manually aged) link → 400 with clear message.
- [ ] `/reset-password` without `?token=` shows the missing-token state.

**Change password**

- [ ] Wrong current password → 400 "Current password is incorrect".
- [ ] New password equal to current, mismatched confirm, or outside 8-72 chars → clear error; no save.
- [ ] Valid change → app signs out, `/login` shows the success message, new password logs in, old password fails.
- [ ] Old JWT is rejected (401) on `/api/users/me` after the change; Logout still revokes normally.

**Increment 1 regression**

- [ ] Register DONOR and REQUESTER; ADMIN registration rejected.
- [ ] Login, role-based redirect, all protected routes, role-based dashboards, admin counts.
- [ ] Logout revokes the token; reusing the token after logout gives 401.
- [ ] Coming Soon links render the friendly placeholder card, and all other nav links still work.

## Increment 2 Completion Report (draft)

| Feature | Status | Evidence |
| --- | --- | --- |
| Profile read/update (name, contact only) | Complete | `GET`/`PUT /api/users/me`; profile page for all roles; navbar name refresh |
| Forgot password with generic response | Complete | `POST /api/auth/forgot-password`; same 200 message for known/unknown emails |
| Secure reset tokens | Complete | 32-byte SecureRandom, URL-safe, SHA-256 hash only, 15-minute expiry, single-use, older tokens invalidated |
| Email delivery with console fallback | Complete | Spring Mail via `MAIL_*` env vars; link logged when SMTP is absent |
| Reset password | Complete | `POST /api/auth/reset-password`; 8-72 char validation; invalid/expired/used states |
| Change password | Complete | `PUT /api/users/me/password`; current-password check, confirm match, no reuse, jti revoked, frontend signs out |
| UI refresh and reusable components | Complete | CSS variables, auth brand panels, cards, alerts, inputs, toggles, avatar, badge, responsive navbar |
| Increment 1 regression | Complete | Register/login/logout, JWT auth, role guards, dashboards unchanged in behavior |

**Endpoints added:** `GET /api/users/me`, `PUT /api/users/me`, `PUT /api/users/me/password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`.

**Database changes:** new `password_reset_tokens` table (`id`, `user_id` FK to `users`, `token_hash` unique, `expires_at`, `used`, `created_at`) created by `ddl-auto=update`; existing `users` and `revoked_tokens` tables unchanged.

**Screenshots to take**

1. Login page showing brand panel, inline fields, "Forgot password?" link.
2. Register page showing role cards and password strength indicator.
3. Requester, donor, and admin dashboards (admin with stat cards, role badge, profile summary).
4. Profile page with both cards, avatar, and validation errors.
5. Forgot-password success message and backend console reset link.
6. Reset-password page (valid token) and login redirect success message.
7. Change-password error (wrong current) and successful sign-out redirect.
8. Missing/expired/used reset link states in the browser.
9. Mobile viewport (360px) showing collapsed navbar and auth card.
