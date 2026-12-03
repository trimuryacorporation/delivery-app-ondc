# Endpoint index

All endpoints use `/api/v1`.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/login` | Public, rate limited |
| GET | `/auth/me` | Any authenticated user |
| GET | `/admin/dashboard` | Super Admin, Admin |
| GET | `/admin/reports` | Super Admin, Admin |
| GET | `/orders` | Authenticated |
| GET | `/orders/:id` | Authenticated |
| POST | `/orders/:id/assign` | Super Admin, Admin |
| PATCH | `/orders/:id/status` | Super Admin, Admin, Rider |
| GET | `/riders` | Super Admin, Admin |
| POST | `/riders` | Super Admin |
| GET/POST | `/superadmin/admins` | Super Admin |
| PUT | `/superadmin/admins/:id` | Super Admin |
| GET | `/ondc/transactions` | Super Admin, Admin |
| POST | `/ondc/on_*` | Public callback URL; rejects until signature verification configured |
| GET | `/notifications` | Authenticated |

Health endpoint: `GET /health` (outside versioned API).
