# Security Specification – TugasKu

## 1. Data Invariants
1. Setiap dokumen pada `/tasks/{taskId}` wajib dimiliki oleh pengguna terautentikasi dan terverifikasi (`request.auth.uid == data.userId`).
2. `userId` dan `createdAt` bersifat immutable setelah dokumen dibuat.
3. `createdAt` dan `updatedAt` wajib menggunakan `request.time` (server timestamp), tidak menerima timestamp palsu dari klien.
4. Seluruh string wajib memiliki batas panjang (`maxLength`) dan format regex yang identik dengan `firebase-blueprint.json`.
5. Setiap dokumen pada `/users/{userId}` hanya boleh dibaca (`get`), dibuat (`create`), dan diperbarui (`update`) oleh pemilik (`request.auth.uid == userId`). Operasi `list` pada `/users` dilarang sepenuhnya.
6. Operasi `list` pada `/tasks` wajib memverifikasi `resource.data.userId == request.auth.uid` di sisi aturan keamanan (tidak bergantung pada filter klien).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Task Read**: `get /tasks/task-1` tanpa auth -> `PERMISSION_DENIED`.
2. **Cross-User Task Read**: User B membaca `get /tasks/task-user-A` -> `PERMISSION_DENIED`.
3. **Unscoped List Scraping**: `list /tasks` tanpa filter `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A membuat `/tasks/t1` dengan `userId: "user-B"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A membuat `/tasks/t1` dengan field tambahan `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Oversized String Resource Poisoning**: User A membuat `/tasks/t1` dengan `judul` sepanjang 500 karakter (`> 160`) atau `deskripsi` `> 2000` -> `PERMISSION_DENIED`.
7. **Path ID Poisoning**: User A membuat `/tasks/invalid$id!with*bad#chars` -> `PERMISSION_DENIED`.
8. **Invalid Status Enum**: User A mengirim `status: "dihapus_paksa"` -> `PERMISSION_DENIED`.
9. **Fake Client Timestamp**: User A mengirim `createdAt: "2020-01-01T00:00:00Z"` bukan `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: User A memperbarui `userId` atau `createdAt` pada dokumen yang sudah ada -> `PERMISSION_DENIED`.
11. **Unverified Email Write**: User dengan `email_verified: false` mencoba menulis `/tasks/t1` -> `PERMISSION_DENIED`.
12. **User Profile Enumeration**: User A melakukan `list /users` atau `get /users/user-B` -> `PERMISSION_DENIED`.
