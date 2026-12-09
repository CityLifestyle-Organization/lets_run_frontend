# Let's Run - Frontend

Separate admin + public site for Let's Run (own subdomain, e.g. `run.citylifestyleindia.com`).

## Pages
Admin (login, admin accounts only) - sidebar has only these:
| Sidebar | Route |
|---|---|
| Dashboard | `/dashboard` (opens first after login) |
| User Management > Users / Roles / Admins | `/user`, `/role`, `/admin` |
| Event | `/event`, `/create-event`, `/view-event/:id` |
| Run Report | `/run-report` (Registered / Scanned / Registered, Not Scanned, Excel, resend, reminder, open/close switch) |

Also: `/login`, `/profile`, `/run-registration` (Add Data, not in the sidebar), header "Scan QR" (gate scanner, QR only).

Public (no login): `/lets-run` (form: name + mobile), `/run/:token` (link opened from WhatsApp).

## Run
    npm install
    cp .env.example .env     # VITE_API_BASE_URL = Let's Run backend, e.g. https://run-api.citylifestyleindia.com/api
    npm run dev              # http://localhost:5174
    npm run build            # dist/ -> upload to the subdomain

Optional: put scan-success.mp3 and wrong-qr.mp3 in public/sounds/ (scanner sounds).

## API the backend must provide (same shapes as today, so the old code moves over)
- Auth / users: /auth/login, /auth/profile (GET, PUT), /auth/forgot-password, /auth/reset-password-confirm, /auth/reset-password, /auth/logout, /users, /roles, /admin
- Events: /events/create, /events/get-all-events, /events/:id, /events/:id/update, /events/:id/delete, /events/:id/status
- Run (admin): /run-registrations (GET list, POST add), /run-registrations/events, /run-registrations/summary, /run-registrations/export, /run-registrations/:id (PUT, DELETE), /run-registrations/:id/resend, /run-registrations/bulk-resend, /run-registrations/bulk-reminder
- Scanner: /qr/verify, /qr/check-in
- Form switch: GET /form-switches, PUT /form-switches/letsRun  (was /form-links/switches on the main site)
- Public: GET/POST /public/lets-run, GET/POST /public/run-registration/:token
