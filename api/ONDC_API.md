# ONDC API boundary

Callbacks are mounted under `/api/v1/ondc/on_*` for local wiring. The network protocol URL, headers, callback authentication, signature canonicalization, registry key refresh, acknowledgement semantics, and role/domain actions must follow the participant's current approved ONDC contract. This implementation intentionally returns HTTP 503 and does not ingest callbacks until callback verification is implemented and configured. No production calls are simulated. Do not expose private keys in frontend settings.

Official references: [ONDC logistics API contract](https://github.com/ONDC-Official/ONDC-Protocol-Specs/blob/master/protocol-specifications/core/v0/api/logistics.yaml), [ONDC official developer quickstart](https://github.com/ONDC-Official/developer-docs/blob/main/Tech_Quickstart_Guide.md). Confirm the active version and onboarding flow with ONDC because published specifications and registration requirements can change.
