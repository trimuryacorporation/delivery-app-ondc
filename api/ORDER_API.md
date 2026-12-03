# Order API

`GET /api/v1/orders?page=1&limit=20&status=IN_TRANSIT&source=ONDC` returns paginated order records. `GET /api/v1/orders/:id` returns the order and assigned rider.

`POST /api/v1/orders/:id/assign` body: `{"riderId":"<Mongo ObjectId>"}`. Requires Super Admin or Admin. A rider with an outstanding offered/accepted assignment cannot receive another order. Assignment offers expire after two minutes.

`PATCH /api/v1/orders/:id/status` body: `{"status":"PICKED_UP"}`. Valid transitions are enforced in `backend/src/services/orderService.js`; successful updates append order history, write an event/audit entry, and emit Socket.IO status updates. Status may be advanced by Rider role in this initial version; production deployments should bind rider updates to the assigned order.
