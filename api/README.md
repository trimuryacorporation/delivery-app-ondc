# API reference

Base URL: `http://localhost:4000/api/v1`. JSON responses use `{ "success": true, "data": ... }`; failures use `{ "success": false, "message": "..." }`. Protected endpoints require `Authorization: Bearer <access-token>`. IDs are MongoDB ObjectIds. Roles: `SUPER_ADMIN`, `ADMIN`, `RIDER`.

## Authentication

`POST /auth/login` accepts `{ "email": "admin@example.com", "password": "..." }`. Returns a 200 response with `data.user` and a short lived bearer `data.token`; invalid credentials return 401. `GET /auth/me` returns the signed-in user. `POST /auth/register`, logout, and refresh are not exposed: account creation is restricted to a Super Admin and stateless access tokens expire; refresh rotation is not implemented yet.

## Orders and riders

`GET /orders?page=1&limit=20&status=ASSIGNED&source=ONDC` returns `{items,total,page,limit}`; limit is capped at 100. `GET /orders/:id` returns an order or 404. `POST /orders/:id/assign` body `{ "riderId": "<ObjectId>" }` assigns an eligible rider, returns 200, and rejects conflicts with 409. `PATCH /orders/:id/status` body `{ "status": "PICKED_UP" }` returns the updated order; invalid transitions return 409. `GET /riders` lists riders; `POST /riders` (Super Admin) creates a user with role RIDER. `GET /admin/dashboard` returns database-derived metrics and recent orders.

## Super Admin

`GET /superadmin/admins`, `POST /superadmin/admins`, and `PUT /superadmin/admins/:id` are Super Admin protected. Create body requires `name`, `email`, `password` (12+ chars), `role` (`ADMIN` or `RIDER`), optional `phone`, `city`, `zones`, and `permissions`. No hard delete endpoint is provided; deactivate by setting `active:false` using the update endpoint. The current list handler is a basic user listing and should be replaced with a dedicated admin-only query before broad deployment.

## ONDC

`POST /ondc/on_search`, `/on_select`, `/on_init`, `/on_confirm`, `/on_status`, `/on_track`, `/on_cancel`, `/on_update`, `/on_support` are callback-shaped endpoints. They return 503 until participant HTTP authorization and registry key verification are configured. They do not accept unsigned production transactions. `GET /ondc/transactions` lists stored transaction metadata. Outbound transaction routes and exact protocol action endpoints are not enabled until role and approved protocol version are set.

## Common status codes

200 success; 201 created; 400 validation error; 401 missing/invalid token; 403 role or permission denied; 404 unknown resource; 409 conflicting assignment or invalid order transition; 429 rate limited; 503 ONDC not configured; 500 unexpected server error.

See [API_ENDPOINTS.md](API_ENDPOINTS.md), [AUTH_API.md](AUTH_API.md), [ORDER_API.md](ORDER_API.md), [RIDER_API.md](RIDER_API.md), [ADMIN_API.md](ADMIN_API.md), [ONDC_API.md](ONDC_API.md). The API behavior documented here reflects this repository's current implementation; it is not an ONDC protocol contract.
