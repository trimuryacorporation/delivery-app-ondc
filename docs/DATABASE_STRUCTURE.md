# MongoDB structure

Mongoose models are centralized in `backend/src/models/index.js` for easy discovery. Collections: User (all roles, password hash excluded by default), Order (ONDC identifiers, addresses, customer, status and embedded history), RiderAssignment (offer/accept state and expiry), OrderEvent, RiderLocation (TTL expiry), Notification, AuditLog, DeliveryZone, Restaurant, Payment, Settlement, RiderDocument, ONDCConfig, ONDCTransaction, ONDCWebhookLog, and SystemSetting.

Indexes cover user email/role, order status/source/date and transaction identifiers, assignments by rider/status, rider location TTL, transaction/message IDs, and delivery zone city. Orders embed immutable progression records for quick timeline reads; events and audit entries provide operational audit trails. Configure backup, encryption at rest, retention, and access controls in the MongoDB deployment.
