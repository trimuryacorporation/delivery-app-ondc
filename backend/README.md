# Backend startup and MongoDB Atlas

Run these commands from **Command Prompt**:

```cmd
cd /d H:\IMPDOC\ALL\delivery-app\backend
npm install
copy .env.example .env
```

Open `backend/.env` and replace `MONGODB_URI` with the Atlas connection string. In Atlas, create a database user, allow your machine's IP in Network Access, and use the cluster connection string with database name `ondc`. URL-encode special characters in the database password. Do not commit `.env` or paste its secrets into chat.

Start the API using the actual entry point:

```cmd
npm run dev
```

`node server.js` is not the command for this project: the file is `src/server.js`, and `npm run dev` launches it. The server waits for MongoDB to connect before listening on port 4000. Check `http://localhost:4000/health`; it reports `database: "connected"` when ready. If Atlas rejects the connection, check the URI, database username/password, IP allowlist, and outbound network access.

## ONDC and MongoDB

MongoDB models include `Order`, `ONDCTransaction`, and `ONDCWebhookLog`. After ONDC callbacks are authenticated, accepted order data and transaction metadata can be persisted there. Callback verification and outbound ONDC signing are currently disabled until the approved participant role, active protocol contract, registry keys, and subscriber credentials are configured. Setting `ONDC_ENABLED=true` alone does not establish an ONDC connection. See `../docs/ONDC_SETUP.md`.

## Development login accounts

Set the Atlas URI in `backend/.env`, then run `npm run seed:users`. This creates or updates these development accounts in the configured database:

| Role | Login ID | Password |
|---|---|---|
| Super Admin | `superadmin@trimurya.com` | `Kunu@123` |
| Admin | `admin@trimurya.com` | `Kunu@123` |
| Rider | `rider@trimurya.com` | `Kunu@123` |
| User | `user@trimurya.com` | `Kunu@123` |

The password is bcrypt-hashed in MongoDB. These shared credentials are for private development only; change them before staging or production. The seed command refuses to run when `NODE_ENV=production`.
