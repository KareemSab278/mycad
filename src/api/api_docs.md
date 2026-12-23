# API client

This folder contains the app's API client. Import domain callers from `src/api` (for example, `Auth`, `Account`, or `Invoice`). The shared transport in `apiMethods.ts` is an internal implementation detail.

## Configuration and request behavior

The client builds its HTTPS API base URL from `EXPO_PUBLIC_BASE_URL` and `EXPO_PUBLIC_ENDPOINT_PATH`. For the mobile My Coinadrink API, the endpoint path is `/api/v1/mobile/my-coinadrink`; domain callers append their relative route paths. Configure both environment variables for the target environment.

All `GET` requests are authenticated. Write requests are authenticated by default; `Auth.LogIn` opts out because no token exists yet. The client reads the current token from credential storage for each authenticated request, checks that it matches the expected token format, and sends it as a Bearer authorization token. This local format check does not establish whether the token is expired or still accepted; the backend makes that decision.

Authenticated writes require an idempotency key consisting of 32 lowercase hexadecimal characters. The transport sends it in the `Idempotency-Key` header. `Api.Patch` currently sends an HTTP `PUT` request.

The transport:

- Sends JSON request bodies when provided and expects successful JSON responses to contain a `data` property.
- Returns PDF responses as an `ArrayBuffer` when requested.
- Uses 15-second request timeouts, or 30 seconds for PDF requests.
- Does not automatically retry failed requests.
- Omits browser credentials and rejects redirects.

## Authentication and expired tokens

`Auth.LogIn` posts to `/auth/login` without authentication, validates the returned Bearer token, and saves it. `Auth.CheckToken` validates the saved token with `/me`; a missing or malformed token, or a 401 from `/me`, clears credentials and reports that the user is signed out.

For authenticated requests during a session, the backend should reject an expired or otherwise unusable token with HTTP 401 and this JSON problem response:

```json
{
  "type": "about:blank",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Please sign in again.",
  "request_id": "some bs here"
}
```

The client's special sign-out behavior is triggered by the **HTTP status** being `401` and the JSON `detail` being exactly `"Please sign in again."`. It does not match on `type`, `title`, or the body's `status` field. On a match, the registered auth handler clears saved credentials and changes the app state to signed out. The request still rejects with an API error carrying the 401 status, so the caller can handle the failed operation.

Other authenticated 401 responses request reauthentication but do not use this special full sign-out path. Non-401 responses do not trigger either 401 handler behavior. The client never automatically replays a failed write after the user signs in again.

Because signing out changes the protected navigation state, a form screen may unmount after a 401. Form values are not automatically persisted; save a draft if they must survive reauthentication. A caller should not automatically replay a write unless it has an explicit, safe retry strategy.

## Errors

For non-success HTTP responses, the client uses a non-empty JSON `detail` as the error message when available, otherwise it uses a generic message. It exposes these failures as `ApiError` values with an HTTP `status` and, when available, a `requestId` from the `x-request-id` header or the problem response's `request_id`.

Network, timeout, and response-reading failures use status `0`. Unexpected successful response formats use status `502`. Callers can use `isApiError` to identify API errors.

## Available domain callers

The public barrel in `index.ts` exports these callers:

| Caller | Operations |
| --- | --- |
| `Auth` | `LogIn`, `CheckToken`, `LogOut` |
| `StatusAlerts` | Get in-app status alerts across all accounts linked to the signed-in customer |
| `Account` | List accounts; get one account; list an account's delivery and customer service schedules and maintenance history; fetch all matching service calls from the last three months |
| `Invoice` | List invoices with filters; get invoice details; download an invoice PDF |
| `Machine` | List machines for an account, optionally using an `after` cursor; get machine maintenance and recent service-call history; submit maintenance, support, and refund requests as pending calls |
| `Sales` | Get daily transaction sales for an account or daily meter sales for a machine over the last three months |
| `Orders` | Placeholders for getting and updating a site's delivery schedule |
| `Products` | Placeholder for listing products |
| `Site` | List, get, create, update, and delete site-access rules; placeholder for care schedules |
| `Support` | Submit a query about an invoice |
| `User` | Get the current user's profile; search active users by full email address (account admins only) |
| `Engineer` | Fetch service-call counts and filtered service-call lists; manage engineer calls, machines, visits, maps, and assessments |
| `SubUsers` | List active and removed sub-users, create sub-users, append searched existing users, update permissions, resend invitations, and remove access (account admins only) |
| `NotificationToken` | Register the device's Expo push token |

Other unimplemented placeholder operations reject with an explicit not-implemented error and do not make network requests or return sample data. Machine service-request writes send the selected `account_id`, machine `site`/location, and `machine_id`, plus a brief `summary` and the full `description`. The contact `phone` is optional and is omitted when blank; the API stores it as an empty string. Refund requests also send the reason and purchase details. The API must validate that the selected account and site own the machine; caller identity and status remain server-derived.

Account codes used in account-scoped paths must match one uppercase letter followed by three digits. Record IDs must be positive decimal integers of at most 10 digits; machine IDs must be positive decimal integers of at most 9 digits.

The mobile user search endpoint is `GET /users/search?email=...`. It performs an exact, case-insensitive email match and returns an active user's profile. Only account administrators may search; the API returns `403` for other users and `404` when there is no active match.

Sub-user management calls use the signed-in mobile customer token and an idempotency key on every write:

- `GET /sub-users` lists the administrator's active and removed sub-users.
- `POST /sub-users` creates a sub-user and submits an activation email.
- `POST /sub-users/append` reattaches an existing user by email to the administrator's linked accounts.
- `PUT /sub-users/{user_id}/permissions` updates one or more of the six customer permissions.
- `POST /sub-users/{user_id}/invitation` resends the activation email.
- `DELETE /sub-users/{user_id}` removes account access and permissions but retains the identity.

The list response is `{ "users": [{ "user_id": 2468, "email": "alex@example.com", "firstname": "Alex", "lastname": "Taylor", "status": "active", "permissions": { "can_view_invoices": true, "can_edit_access_rules": false, "can_view_machines": true, "can_request_service": true, "can_edit_delivery": true, "can_edit_care_schedule": true } }] }`. Include removed users with `status: "removed"` and cleared permissions. Retain the admin-to-sub-user relationship when removing access so this history remains scoped to the managing admin.

For an unlinked or removed user, append them before sending the activation invitation; use the returned `user_id` for the invitation. For a user already linked to the administrator's accounts, skip append and send the invitation directly. Each write needs a fresh 32-character lowercase hexadecimal idempotency key. A confirmed invitation retry after `email_submitted: false` uses a new key, while a retry after an unknown outcome reuses the same key and body. Stop and display account-links/staff-review errors from append instead of proceeding to invitation.
