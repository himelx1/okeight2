# OkEight Security Specification

## 1. Data Invariants
- Target Firestore Database ID: `ai-studio-3df0cfa5-15df-4430-9540-95e2fabfdc76` (never `(default)`).
- Every document in `/apps/{appId}` must have a valid slug ID matching `^[a-zA-Z0-9_\-]+$` (1–128 chars), matching its `id` field.
- Public clients can only `get` or `list` `/apps/{appId}` documents whose `status` is `'live'` or `'upcoming'`. Documents with `status == 'hidden'` are strictly restricted to admin UID `kXWMieSjRVdbMFzwqsnhr0ugQ7q2`.
- Only `request.auth != null && request.auth.uid == 'kXWMieSjRVdbMFzwqsnhr0ugQ7q2'` can `create`, `update`, or `delete` documents in `/apps/{appId}`, or read `hidden` documents.
- Every `create` and `update` on `/apps/{appId}` must pass `isValidAppItem(incoming(), appId)` with strict key whitelisting (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), bounded string sizes, safe URL protocol checks (`http://` or `https://`), bounded `tags` array (`<= 12`), and immutable `id` / `createdAt`.
- All other paths default-deny read and write.
- `/settings/store` allows public `get` (no `list`, no `delete`) and admin-UID-only validated `create`/`update`.
- Frontend Admin guard immediately signs out any authenticated user whose `uid !== 'kXWMieSjRVdbMFzwqsnhr0ugQ7q2'` and renders an unauthorized error.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/apps/test-app` with valid body.
2. Authenticated non-admin UID `create` on `/apps/test-app` with valid body.
3. Unauthenticated `get` on `/apps/secret-app` where `status == "hidden"`.
4. Unauthenticated `list` on `/apps` without `where('status', 'in', ['live', 'upcoming'])`.
5. Admin `create` on `/apps/bad..id` containing invalid path characters.
6. Admin `create` on `/apps/shadow` with extra ghost field `isVerified: true`.
7. Admin `create` on `/apps/xss` with `websiteUrl: "javascript:alert(1)"`.
8. Admin `create` on `/apps/data-uri` with `iconUrl: "data:image/svg+xml,<svg/>"`.
9. Admin `create` on `/apps/tag-bomb` with `tags` array of 50 strings (exceeds max 12).
10. Admin `update` on `/apps/valid-app` mutating immutable `createdAt` or `id`.
11. Admin `update` on `/apps/valid-app` poisoning `name` with a 10,000-character string.
12. Any non-admin UID attempting `read` or `write` on `/apps` with `status == "hidden"` or on any undeclared path.
