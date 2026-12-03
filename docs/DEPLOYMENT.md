# Deployment guide

Deploy frontend and backend separately. Build frontend using `npm run build` and serve `frontend/dist` from a static host/CDN. Run backend `npm start` behind TLS termination on a managed Node service or container platform. Set `NODE_ENV=production`, a managed MongoDB URI, strong independent JWT secrets, exact allowed `FRONTEND_ORIGIN`, and secrets via the deployment secret store. Configure health checks against `/health`, logs/alerts, database backups, retention, and rate limits appropriate to expected traffic.

Socket.IO needs sticky sessions or a compatible adapter for horizontal scaling. Add Redis for shared socket fan-out/jobs if scaling beyond one API instance. Configure Maps, FCM, and Cloudinary credentials only after implementing the chosen provider integration. Keep upload MIME/size checks and private document access in place before exposing rider document uploads.

This codebase is an initial functional foundation; before public production use, finish refresh-token rotation and revocation, password reset/MFA, resource-level authorization, rider-to-order ownership checks, callback signature verification and official ONDC certification, privacy controls/consent UI, validated document uploads, operational monitoring, and deployment-specific load/security review.
