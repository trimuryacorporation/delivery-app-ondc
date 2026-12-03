# TRIMURYA DELIVERY

Food delivery operations and logistics management platform, organized as separate React frontend, Express API, and documentation projects.

## Quick start

1. Install Node.js 20+ and MongoDB 7+.
2. Copy `backend/.env.example` to `backend/.env` and configure `MONGODB_URI`, `JWT_SECRET`, and `FRONTEND_ORIGIN`.
3. Copy `frontend/.env.example` to `frontend/.env`.
4. In separate terminals run `cd backend && npm install && npm run dev` and `cd frontend && npm install && npm run dev`.
5. Create the first super admin using the documented bootstrap command: `cd backend && npm run seed:admin`.

Frontend: http://localhost:5173 · API: http://localhost:4000/api/v1 · Health: http://localhost:4000/health

See [setup](docs/PROJECT_SETUP.md), [API documentation](api/README.md), and [ONDC onboarding](docs/ONDC_SETUP.md). ONDC callbacks and signing must be validated against the current official specification and participant credentials before staging or production use. This repository does not claim production network access.

Development login accounts and the MongoDB seed command are listed in [backend/README.md](backend/README.md). They share a development-only password; never use these accounts outside a private development database.

## Development login credentials

These accounts are created by `cd backend && npm run seed:users` after `backend/.env` has a valid MongoDB URI. All four use the same development-only password, `Kunu@123`.

| Role | Login ID | Password |
|---|---|---|
| Super Admin | `superadmin@trimurya.com` | `Kunu@123` |
| Admin | `admin@trimurya.com` | `Kunu@123` |
| Rider | `rider@trimurya.com` | `Kunu@123` |
| User | `user@trimurya.com` | `Kunu@123` |

Do not use these accounts outside a private development database. Change the passwords before any shared staging or production deployment.

## Scope

This source provides an operational dashboard, role-aware REST API, MongoDB models, order and rider assignment flows, socket events, and an ONDC integration boundary. Maps, push delivery, cloud uploads, and ONDC registry access require credentials and infrastructure configured by the operator.
# delivery-app-ondc
