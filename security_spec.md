# Mithila Network Security Specification

## 1. Data Invariants

1. **Public Read Scope**: `updates` and `socialLinks` contain only public non-PII content and are readable (`get`, `list`) by visitors.
2. **Admin-Only Mutations**: Only authenticated users with `email_verified == true` who match either the bootstrapped owner email (`rajatjha81020@gmail.com`) or have a valid document in `/admins/{emailToAdminId(email)}` may create, update, or delete `updates` and `socialLinks`.
3. **Strict PII Isolation**: `/admins/{adminId}` stores email addresses and is strictly restricted to verified admins for both reads (`get`, `list`) and writes.
4. **Immutable Ownership & Timestamps**: `authorUid` (on updates), `addedByUid` (on admins), and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Protected Owner Account**: The primary owner admin email (`rajatjha81020@gmail.com`) cannot be deleted from `/admins`, and no admin can assign `role: "owner"` except the owner email itself.
6. **Strict Schema & ID Guards**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has explicit `.size()` bounds, URLs reject `javascript:` / `data:` schemes, and no unexpected shadow fields are permitted.

## 2. Adversarial ("Dirty Dozen") Payloads

1. Unauthenticated create to `/updates/upd-1` → `PERMISSION_DENIED`
2. Authenticated non-admin create to `/updates/upd-1` → `PERMISSION_DENIED`
3. Unverified email matching owner email writing to `/updates/upd-1` → `PERMISSION_DENIED`
4. Admin creating `/updates/upd-1` with shadow field `{ isVerified: true }` → `PERMISSION_DENIED`
5. Admin creating `/updates/upd-1` with spoofed `authorUid` → `PERMISSION_DENIED`
6. Admin creating `/updates/upd-1` with fake client `createdAt` timestamp → `PERMISSION_DENIED`
7. Admin creating `/updates/upd-1` with `link: "javascript:alert(1)"` → `PERMISSION_DENIED`
8. Admin creating `/updates/invalid$id` (invalid path variable) → `PERMISSION_DENIED`
9. Admin updating `/socialLinks/soc-1` with `url` exceeding 500 chars → `PERMISSION_DENIED`
10. Unauthenticated or non-admin `get`/`list` on `/admins` (PII leak attempt) → `PERMISSION_DENIED`
11. Non-owner admin trying to add an entry with `role: "owner"` → `PERMISSION_DENIED`
12. Any user trying to delete the primary owner doc from `/admins` → `PERMISSION_DENIED`
