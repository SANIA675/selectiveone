# SELECTIVE ONE — Firestore Security Specification

## Data Invariants
1. Default-deny catch-all closes every unspecified Firestore path.
2. Public storefront reads (`products`, `brands`, `storeConfig`) are readable by all visitors; writes require verified admin (`isAdmin()`).
3. Customer PII (`users/{uid}`, `users/{uid}/addresses/{id}`) is strictly readable and writable only by `isOwner(uid)` or `isAdmin()`.
4. Customers can only list and read orders where `resource.data.customerId == request.auth.uid`; only `isAdmin()` can list all orders or advance fulfilment statuses (`Processing`, `Packed`, `Shipped`, `Delivered`, `Refunded`).
5. Customers can never assign themselves admin roles or write `/admins/{uid}`.
6. Document IDs are validated against `^[a-zA-Z0-9_-]+$` and bounded to `<= 128` characters.
7. Every string and array field is bounded in size, and `createdAt` / `updatedAt` timestamps must match `request.time`.

## Adversarial Checks ("Dirty Dozen")
1. Unauthenticated read of `/users/{uid}` -> DENIED
2. Authenticated non-owner read of another user's `/orders/{orderId}` -> DENIED
3. Blanket `list` on `/orders` by regular customer -> DENIED (enforced via `resource.data.customerId == request.auth.uid`)
4. Self-elevation write to `/admins/{uid}` -> DENIED
5. Spoofed admin email with `email_verified: false` -> DENIED
6. Shadow field (`role: "admin"`) injected on `/users/{uid}` create -> DENIED via `hasOnly`
7. Client modifying `total` or `status` to `Delivered` on own order -> DENIED
8. Non-admin modifying `/products/{id}` price or stock -> DENIED
9. Oversized string (> 2000 chars) or junk ID injected -> DENIED
10. Client mutating `customerId` or `createdAt` on order update -> DENIED
11. Unauthenticated write to `/returnRequests/{id}` -> DENIED
12. Deleting an order document via client SDK -> DENIED
