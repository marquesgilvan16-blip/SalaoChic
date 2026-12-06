# Security Specification — SalãoChic Firestore Rules

## 1. Data Invariants
1. **Default Deny**: All paths not explicitly matched are denied read and write access.
2. **PII Isolation**: User contact details (`users/{userId}/private/contact`) and barber WhatsApp numbers (`barbers_private/{barberId}`) are strictly isolated from public/peer reads (`isOwner` or `isAdmin` only). Slot availability (`booked_slots`) contains zero PII.
3. **Role Integrity**: Clients cannot self-assign `role: "admin"`, `role: "barber"`, or arbitrarily inflate `stamps` or `tier` on their own profile.
4. **Booking Integrity**: Clients can create appointments only for themselves (`clientId == request.auth.uid`) and cannot directly transition an appointment to `concluido` or flip `loyaltyCredited` to `true` (only Admin can finalize sessions and credit stamps).
5. **Terminal State Lock**: Appointments in terminal status (`concluido`, `cancelado`) are locked against further client edits.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: `POST /users/{uid}` with `role: "admin"`.
2. **Shadow Ghost Field on Profile**: `POST /users/{uid}` with extra field `isVipBypass: true`.
3. **Client Stamp Inflation**: `PATCH /users/{uid}` changing `stamps: 99`.
4. **Peer PII Scrape**: `GET /users/{otherUid}/private/contact` as non-admin user.
5. **Barber Phone Scrape**: `GET /barbers_private/thomas` as non-admin user.
6. **Spoofed Appointment Owner**: `POST /appointments/apt1` with `clientId: "victim_uid"`.
7. **Client Self-Completion & Stamp Credit**: `PATCH /appointments/apt1` changing `status: "concluido", loyaltyCredited: true` as client.
8. **Client-Spoofed Timestamp**: `POST /appointments/apt1` with `createdAt` set to a fake past string/timestamp instead of `request.time`.
9. **ID Poisoning**: `POST /appointments/${"a".repeat(200)}` (exceeds 128 chars or invalid chars).
10. **Blanket Appointment List Scrape**: `LIST /appointments` without filtering by `clientId == request.auth.uid` as non-admin.
11. **Unauthorized Supply Mutation**: `PATCH /supplies/lamina` as non-admin client.
12. **Fake Expense Injection**: `POST /transactions/tx1` with `type: "despesa"` or `clientId != request.auth.uid` as non-admin.
