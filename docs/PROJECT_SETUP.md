# Development setup

Requirements: Node.js 20+, npm, and MongoDB Atlas or MongoDB 7+. Frontend and backend run as separate projects.

1. Copy `backend/.env.example` to `backend/.env`. Set a strong unique JWT secret, Atlas `MONGODB_URI`, and frontend origin. Use database name `ondc` in the URI if that is the target database.
2. Install/start API from the backend directory: `npm install`, then `npm run dev`. The entry file is `src/server.js`; do not run `node server.js` from the backend root.
3. Install/start frontend in another terminal: `cd frontend`, `npm install`, `npm run dev`.
   Copy `frontend/.env.example` to `frontend/.env`. After signing in as `SUPER_ADMIN`, add the Google Maps browser key under Settings. Enable Maps JavaScript API and restrict the key by your development/production HTTP referrers.
4. Create the initial Super Admin after API dependencies are installed: set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`, then run `npm run seed:admin` from backend.
5. Sign in at `http://localhost:5173`. API health: `http://localhost:4000/health`.

For LAN testing, open `http://<development-machine-ip>:5173`. The frontend automatically targets the same machine on port 4000, and the development API accepts private-LAN Vite origins. If the health URL `http://<development-machine-ip>:4000/health` cannot be reached, allow Node.js/API port 4000 through the development machine's firewall. Production deployments must set explicit `VITE_API_URL`, `VITE_SOCKET_URL`, and `FRONTEND_ORIGIN` values.

`GET http://localhost:4000/health` reports whether MongoDB is connected. Atlas access also requires a database user and the developer machine's IP in Network Access. The dashboard reads metrics and records from MongoDB. Integration settings are restricted to superadmins; ONDC private signing keys remain in backend environment variables and ONDC traffic stays disabled until protocol authentication is verified. Do not commit `.env` files. See [backend startup and Atlas setup](../backend/README.md), [deployment](DEPLOYMENT.md), and [ONDC setup](ONDC_SETUP.md).
