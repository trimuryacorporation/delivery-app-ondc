# Authentication API

`POST /api/v1/auth/login`

```json
{"email":"ops@example.com","password":"your-password"}
```

Success 200: `{"success":true,"data":{"user":{"id":"…","name":"…","email":"…","role":"ADMIN","permissions":[]},"token":"<JWT>"}}`.

Use the token as `Authorization: Bearer <JWT>`. `GET /api/v1/auth/me` returns the current account. Invalid credentials return 401; malformed input returns 400. Passwords are bcrypt hashed. Access tokens expire after `JWT_EXPIRES_IN` (default 15m). Refresh token rotation and logout revocation are not implemented; use a short expiry and re-authenticate.
