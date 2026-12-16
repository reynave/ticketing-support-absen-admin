# Todo List — Attendance & Leave Request (`frontEnd/absen-admin`)

> 📌 Dokumen progres untuk pekerjaan **master data attendance** (tabel `attendance_*`) dan
> **Leave Request** (tabel `leave_request`).
> Terakhir di-update: **10 Desember 2026**.
> Backend: `server/` · Frontend: `frontEnd/absen-admin/` (Angular 18).
> Sumber kebenaran backend tetap `server/AI-AGENT/agent-server.md`; dokumen ini hanya
> melacak **progress** agar mudah dilanjutkan.

---

## Ringkasan Progress

| # | Area | Status | Catatan |
|---|---|---|---|
| 1 | Migrasi kolom `presence` (5 tabel) | ✅ Selesai | `server/AI-AGENT/migration-attendance-master.sql` — sudah dijalankan di DB dev |
| 2 | REST API `attendance_group` | ✅ Selesai | `server/modules/attendance-group/` (service + controller + route terpisah) |
| 3 | REST API `attendance_group_member` | ✅ Selesai | `server/modules/attendance-group-member/` |
| 4 | REST API `attendance_group_schedule` | ✅ Selesai | `server/modules/attendance-group-schedule/` |
| 5 | REST API `attendance_period` | ✅ Selesai | `server/modules/attendance-period/` |
| 6 | REST API `attendance_reason` | ✅ Selesai | `server/modules/attendance-reason/` |
| 7 | Registrasi route di `server.js` | ✅ Selesai | 5 prefix `/api/attendance-*` |
| 8 | Uji end-to-end CRUD (HTTP) | ✅ Selesai | 35 check PASS (list/detail/create/update/soft delete + validasi 400/409/404) |
| 9 | Docs backend | ✅ Selesai | `server/AI-AGENT/agent-server.md` di-update (tabel, endpoint, struktur, known issues) |
| 10 | Halaman master data di `absen-admin` | ✅ Selesai | 5 halaman di `src/app/features/master/*` |
| 11 | Menu sidebar master data | ✅ Selesai | Grup **MASTER DATA** (`masterMenus`) di sidebar + mobile nav |
| 12 | Build AOT (`npm run build`) | ✅ Selesai | Sukses, initial total 432.10 kB (tanpa warning budget) |
| 13 | Smoke test UI manual di browser | ⬜ Belum | Perlu backend jalan + login; lihat langkah di bawah |
| 14 | Halaman User Internal (list + detail) | ✅ Selesai | `features/user/user-list` & `features/user/user-detail` + `UserService` |
| 15 | Uji endpoint user (HTTP) | ✅ Selesai | `GET /user?userTypeId=1`, `/user/:id`, `/user/:id/attendance`, `/attendance-group-member?userId=`, `/master/user-auth-level` |
| 16 | Global Setting (`global_setting` id 7000–7999) | ✅ Selesai | Modul baru `server/modules/global-setting/` — **hanya list + update** (tanpa create/delete) |
| 17 | Halaman Global Setting di `absen-admin` | ✅ Selesai | `features/master/global-setting/` + `GlobalSettingService` + menu sidebar (edit-only) |
| 18 | REST API user group (`user.attendanceGroupId`) | ✅ Selesai | Endpoint `attendance-group/:id/users` (list/available/assign/remove) + `userCount` + guard delete `409` |
| 19 | Halaman Detail Attendance Group | ✅ Selesai | `features/master/attendance-group/attendance-group-detail/` + route `/master/attendance-group/:id` + tombol **Detail** di list (tombol **Edit** di list dihapus, edit digabung di detail) |
| 20 | REST API `leave_request` (read-only) | ✅ Selesai | `server/modules/leave-request/` — list + detail + lookup leave type, prefix `/api/leave-request` |
| 21 | Halaman **Leave Request** (`/leave/request`) | ✅ Selesai | `features/leave/request/` — menu grup **MENU** (`moduleMenus`), **bukan** MASTER DATA |
| 22 | Uji endpoint `leave-request` (HTTP, port 3999) | ✅ Selesai | 17 pemeriksaan PASS (list, filter, detail, 400/404) |
| 23 | Build AOT setelah halaman Leave Request | ✅ Selesai | Sukses, initial total **468.49 kB** (tanpa budget warning) |
| 24 | Halaman **Leave Request Detail** + aksi Approve/Reject | ✅ Selesai | `features/leave/request/leave-request-detail/` + route `/leave/request/:id` + `PUT /api/leave-request/:id/{approve,reject}` (hanya status pending) |
| 25 | List `/leave/request` khusus **pending** + halaman **Histories** | ✅ Selesai | List memaksa `status = 1` (dropdown Status dihapus, tombol **Refresh** → **Histories**); halaman baru `features/leave/history-leave-request/` di route `/leave/request/history` (didaftarkan sebelum `:id`) memakai filter backend baru `excludeStatus = 1` |
| 26 | Backend + halaman master **Holiday** (`/holiday`) | ✅ Selesai | `server/modules/holiday/` (CRUD, hard delete) + `features/holiday/` (create/edit **modal ng-bootstrap 17**) + route `/holiday` + menu `moduleMenus` (icon `celebration`); dipakai **belum** di rekap hari kerja |
| 27 | Backend + halaman **Attendance Warning** (`/attendance/warning`) | ✅ Selesai | `server/modules/attendance-warning/` (list/summary/detail + create + mark-read, tanpa delete) + `features/attendance/attendance-warning/` (read-only, filter + KPI + tabel) + menu `moduleMenus` (icon `notification_important`); **input dari app mobile belum ada (menyusul)** |

Legenda: ✅ selesai · 🟡 sedang berjalan · ⬜ belum · ⛔ diblokir.

---

## Backend (SELESAI)

### 1. Migrasi database

- [x] `server/AI-AGENT/migration-attendance-master.sql`
  - Menambah `presence TINYINT(2) NOT NULL DEFAULT 1` ke:
    `attendance_group`, `attendance_group_member`, `attendance_group_schedule`,
    `attendance_period`, `attendance_reason`.
  - Idempoten (`ADD COLUMN IF NOT EXISTS`, MariaDB 10.4). MySQL 5.7 → hapus `IF NOT EXISTS`.
  - **Wajib dijalankan** sebelum endpoint master attendance dipakai (tanpa kolom ini semua query
    gagal `Unknown column 'presence'`).
  - Status di DB dev: ✅ sudah dijalankan & diverifikasi lewat `information_schema`.

### 2. File backend yang dibuat

| File | Isi |
|---|---|
| `server/helpers/attendanceMaster.js` | Validasi/normalisasi bersama: `httpError`, `parseId`, `requireText`, `optionalText`, `normalizeDate`, `normalizeTime`, `normalizeInt`, `normalizeFlag`, `normalizeWorkDays`, `getActorId` |
| `server/modules/attendance-group/attendance-group.{service,controller,route}.js` | CRUD `attendance_group` |
| `server/modules/attendance-group-member/attendance-group-member.{service,controller,route}.js` | CRUD `attendance_group_member` |
| `server/modules/attendance-group-schedule/attendance-group-schedule.{service,controller,route}.js` | CRUD `attendance_group_schedule` |
| `server/modules/attendance-period/attendance-period.{service,controller,route}.js` | CRUD `attendance_period` |
| `server/modules/attendance-reason/attendance-reason.{service,controller,route}.js` | CRUD `attendance_reason` |
| `server/modules/global-setting/global-setting.{service,controller,route}.js` | List + update `global_setting` blok id 7000–7999 (**tanpa** create/delete) |
| `server/server.js` | Tambah 5 `require` + 5 `app.use` (`/api/attendance-group*`, `/api/attendance-period`, `/api/attendance-reason`) |

> **1 controller per master data** — permintaan eksplisit. Tidak ada controller gabungan.

### 3. Aturan bisnis yang sudah diimplementasikan

- [x] **Soft delete** `presence = 0` untuk semua DELETE (tidak ada hard delete).
- [x] Timestamp `NOW()`, `inputBy`/`updateBy` = `user.id` dari token (fallback `'1'` di dev).
- [x] `attendance_group.code` unik → duplikat aktif `409`; nilai milik baris soft-deleted
      **mengaktifkan kembali** baris lama (menghindari `ER_DUP_ENTRY`).
- [x] `attendance_period.periodCode` unik, format `YYYY-MM`, auto dari `startDate` bila kosong;
      pola revive sama seperti group.
- [x] `DELETE /attendance-group/:id` → `409` bila masih ada **member aktif** (`attendance_group_member`)
      **atau** masih dipakai user (`user.attendanceGroupId = id`); schedule aktif group
      ikut di-soft-delete (dalam satu transaksi).
- [x] `DELETE /attendance-period/:id` → `409` bila `isClosed = 1` (harus dibuka dulu).
- [x] `attendance_group_member`: validasi `groupId` (group aktif), `userId`/`approverUserId`
      (user aktif), `validTo >= validFrom`, dan tolak member aktif ganda (`validTo IS NULL`).
- [x] `attendance_group_schedule`: `workDays` dinormalkan (`'5,1,3'` → `'1,3,5'`), jam dinormalkan
      ke `HH:MM:SS`, `requiredMinutes`/`breakMinutes` ≥ 0.
- [x] `attendance_reason`: `requireNote` 0/1, `sortOrder` ≥ 0. Kolom `category` **dihapus**
      (migrasi `AI-AGENT/migration-remove-attendance-reason-category.sql`) → tanpa filter `category`,
      tanpa alias `categoryName`, list diurutkan `sortOrder`, `id`.
- [x] `isClosed` 1 → isi `closedBy` + `closedDate = NOW()`; 0 → reset `''`/`NULL`.

### 4. Endpoint yang tersedia

Pola sama untuk semua prefix: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`.

| Prefix | Tabel | Filter list |
|---|---|---|
| `/api/attendance-group` | `attendance_group` | `status`, `keyword` |
| `/api/attendance-group-member` | `attendance_group_member` | `groupId`, `userId`, `approverUserId`, `status`, `validOn`, `activeOnly`, `keyword` |
| `/api/attendance-group-schedule` | `attendance_group_schedule` | `groupId`, `status`, `keyword` |
| `/api/attendance-period` | `attendance_period` | `isClosed`, `year`, `keyword` |
| `/api/attendance-reason` | `attendance_reason` | `status`, `keyword` |
| `/api/global-setting` | `global_setting` (id 7000–7999) | `keyword` |

`/api/global-setting` **tidak** punya `POST`/`DELETE` (edit-only): hanya `GET /`, `GET /:id`, `PUT /:id`.

Endpoint user-group (relasi `user.attendanceGroupId = attendance_group.id`):

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/attendance-group/:id/users` | User group; filter `keyword` |
| GET | `/api/attendance-group/:id/users/available` | User internal yang belum di group ini (+ `currentGroupCode`/`currentGroupName`) |
| POST | `/api/attendance-group/:id/users` | Body `{ userIds: [...] }` → set `attendanceGroupId = :id` |
| DELETE | `/api/attendance-group/:id/users/:userId` | Set `attendanceGroupId = 0` |

Contoh request (dev, tanpa token → header `x-user-id`):

```bash
# list
curl http://localhost:3000/api/attendance-reason

# create group
curl -X POST http://localhost:3000/api/attendance-group \
  -H "content-type: application/json" -H "x-user-id: IT-DEV" \
  -d "{\"code\":\"SHIFT-1\",\"name\":\"Shift 1\"}"

# soft delete (presence = 0)
curl -X DELETE http://localhost:3000/api/attendance-group/2 -H "x-user-id: IT-DEV"
```

### 5. Verifikasi yang sudah dijalankan

- [x] `node --check` untuk 17 file JS baru/berubah → lolos.
- [x] Migrasi dijalankan di DB dev → 5 kolom `presence` ada (`tinyint(2)`, default `1`).
- [x] Server test pada port `3999` + 35 pemeriksaan HTTP:
  - CRUD lengkap kelima master (create/update/list/detail/delete) → sesuai harapan.
  - Validasi: `requireNote` 2 → `400`; `workDays` `1,8` → `400`; `startTime` `25:00` → `400`;
    kode group duplikat → `409`; member aktif ganda → `409`; `userId` tidak ada → `400`.
  - Guard: hapus group yang masih punya member → `409`; hapus periode closed → `409`.
  - Setelah DELETE: `GET /:id` → `404`, dan baris di DB tetap ada dengan `presence = 0`.
  - Baris uji dihapus kembali (hard delete khusus data test) → DB bersih.
- [x] Artefak sementara (script test/migrasi, log, pid) sudah dihapus.

---

## Frontend `absen-admin` (SELESAI)

> Implementasi mengikuti `AGENT/agent-absen-admin.md`: standalone component, `inject()`,
> template-driven form (`FormsModule` + `NgForm`), HTTP `<any>`, tanpa access right,
> state `loading`/`saving`/`errorMessage`, **form create/edit di modal ng-bootstrap**
> (`NgbModal` + `<ng-template #...Modal let-modal>`, lihat subseksi **8g**).

### 6. Service layer

- [x] `src/app/core/services/attendance-master.service.ts` — `AttendanceMasterService`
  membungkus `ApiService` dengan method per resource:
  - group: `listGroups`, `createGroup`, `updateGroup`, `deleteGroup`
  - member: `listGroupMembers`, `createGroupMember`, `updateGroupMember`, `deleteGroupMember`
  - schedule: `listGroupSchedules`, `createGroupSchedule`, `updateGroupSchedule`, `deleteGroupSchedule`
  - period: `listPeriods`, `createPeriod`, `updatePeriod`, `deletePeriod`
  - reason: `listReasons`, `createReason`, `updateReason`, `deleteReason`
  - lookup: `listInternalUsers()` → `GET /user?userTypeId=1` (delegasi ke `UserService`)
- [x] Query param memakai tipe `QueryParams = Record<string, string | number | boolean | null | undefined>`
      (cocok dengan signature `ApiService.get`).
- [x] `src/app/core/services/user.service.ts` — `UserService` untuk halaman user internal:
      `listInternalUsers()`, `getUser(id)`, `getUserAttendance(id)`, `getUserGroups(id)`,
      `listAuthLevels(status?)`.

### 7. Halaman (1 halaman per master data, folder terpisah)

- [x] `features/master/attendance-group/` — tabel + form **create** (code, name, note, status),
      filter status/keyword, kolom `userCount`/`memberCount`/`scheduleCount`;
      edit group dipindah ke halaman detail (lihat 8d).
- [x] `features/master/attendance-group-member/` — tabel member + filter group/user/activeOnly/keyword;
      form: dropdown group (`GET /attendance-group?status=1`), dropdown user internal
      (`GET /user?userTypeId=1`), approver opsional, `validFrom`/`validTo` (`<input type="date">`).
- [x] `features/master/attendance-group-schedule/` — form jadwal: group, name,
      `workDays` (checkbox Mon–Sun → dikirim `'1,2,3,4,5'`), 4 kolom `<input type="time">`,
      `requiredMinutes`/`breakMinutes`, `validFrom`/`validTo`.
- [x] `features/master/attendance-period/` — tabel periode + tombol **Close/Reopen**
      (`PUT { isClosed }`), form `periodCode` (opsional, auto dari start date)/`startDate`/`endDate`.
- [x] `features/master/attendance-reason/` — tabel alasan + filter status/keyword;
      form `name`, `requireNote` (checkbox), `sortOrder`, `status` (tanpa `category`, sudah di-drop dari DB).
- [x] Semua halaman: `Delete` pakai `confirm()` lalu reload list; error dari
      `error?.error?.message || 'fallback'`; tombol `Back` memakai `history.back()`.

### 8. Routing & menu

- [x] 5 route terdaftar di `app.routes.ts` (children `AdminLayoutComponent`, `canActivate: [authGuard]`):
      `/master/attendance-group`, `/master/attendance-group-member`, `/master/attendance-group-schedule`,
      `/master/attendance-period`, `/master/attendance-reason`.
- [x] 2 route user internal: `/master/user` (list) & `/master/user/:id` (detail).
- [x] 6 entry di `masterMenus` (`admin-layout.component.ts`, tanpa `moduleId`):
      User Internal + 5 master attendance.
- [x] Sidebar dibagi 2 grup: **MENU** (attendance) & **MASTER DATA** (user + master attendance);
      mobile navbar juga menampilkan grup master.

### 8b. Halaman User Internal (`features/user/`, read-only)

- [x] `features/user/user-list/` — tabel user internal (`userTypeId = 1`) dengan kolom user
      (avatar inisial + id), email, division/position, **attendance group** (code + name dari
      `attendanceGroupCode`/`attendanceGroupName`), phone/mobile, status;
      filter `status` + `keyword` (server-side), tombol **Detail** → `/master/user/:id`.
- [x] `features/user/user-detail/` — kartu profil (inisial, nama, email, badge tipe/status/auth level),
      grid **Data Pribadi**, **Data Kepegawaian** (division, position, auth level, user type, client),
      **Audit Trail** (`inputDate/By`, `updateDate/By`), lalu tabel **Riwayat Absensi (60 terakhir)**
      dan **Group Attendance** (code, group, approver, valid from/to, status).
- [x] `:id` dibaca lewat `route.paramMap.subscribe` agar reaktif; 4 request paralel
      (`/user/:id`, `/master/user-auth-level`, `/user/:id/attendance`, `/attendance-group-member?userId=`).
- [x] Format tanggal pakai helper `formatDate()`/`formatDateTime()` (string MySQL), bukan `DatePipe`.
- [x] Respons `GET /user` memuat hash `password` — tidak pernah dirender.

### 9. Testing & build

- [x] `npm run build` (AOT + prebuild build-info) → sukses tanpa error TS/template;
      initial total **432.10 kB** (main 390.44 kB), tidak ada budget warning.
- [ ] Smoke test manual di browser: `cd server; npm run dev` (port 3000) lalu
      `cd frontEnd/absen-admin; npm start` → `http://localhost:4200/#/login`, buka kelima menu master
      dan uji create/update/delete + pesan error 400/409, lalu buka **User Internal** (list → detail).
- [x] Uji endpoint user langsung (HTTP, port 3999): `GET /user?userTypeId=1` → 24 user;
      `/user/:id` → profil + `clientName`; `/user/:id/attendance` → 2 baris (field sesuai template);
      `/user/USR-TIDAK-ADA` → 404 `User not found`; `/master/user-auth-level` → 8 level (termasuk id 13);
      `/attendance-group-member?userId=` → 200 (0 baris karena tabel masih kosong).
- [x] Update `AGENT/agent-absen-admin.md` (struktur folder, routing, service/endpoint, konvensi form).
- [x] Seragamkan **teks UI ke bahasa Inggris** di seluruh screen (label, tombol, placeholder,
      empty state, fallback `errorMessage`, `confirm()`) + `CATEGORY_LABELS` dan pesan validasi
      backend master attendance (`helpers/attendanceMaster.js`, group member/schedule/period).
      Verifikasi: `npm run build` sukses (initial total **432.12 kB**) dan scan bundle `main-*.js`
      tidak lagi memuat kata Indonesia.
- [x] **Hapus `category` pada `attendance_reason`** (kolom di-drop di DB): service backend tanpa
      `CATEGORY_LABELS`/`categoryName`/filter `category` (order jadi `sortOrder, id`), komponen tanpa
      dropdown Category (form & filter), kolom tabel Category, `categoryLabel()`, dan field `category`
      di payload. Dump `master-table.sql` + `agent-server.md` disesuaikan; migrasi dicatat di
      `server/AI-AGENT/migration-remove-attendance-reason-category.sql`.

### 8c. Halaman Global Setting (`features/master/global-setting/`, edit-only)

- [x] Backend `server/modules/global-setting/` — list/`GET :id`/`PUT` saja untuk
      `global_setting` dengan `id >= 7000 AND id < 8000`; `400` bila `name` diubah,
      `404` bila id di luar rentang. Route didaftarkan di `server.js` sebagai `/api/global-setting`.
- [x] `src/app/core/services/global-setting.service.ts` — `listGlobalSettings()`,
      `getGlobalSetting(id)`, `updateGlobalSetting(id, { value, note })`.
- [x] `features/master/global-setting/` — tabel: ID, Setting, Value, Note, Last Update, Action.
      Form edit di modal (`#settingModal`): `Setting` (read-only), `Value*` (max 50), `Note` (max 500).
      **Tanpa** tombol Add/Delete dan tanpa aksi `DELETE`, sesuai permintaan produk.
- [x] Filter `keyword` (name/note) + tombol Reset; `Back`/`Refresh` di header.
- [x] Route `/master/global-setting` di `app.routes.ts` + menu **Global Setting** di `masterMenus`.
- [x] Uji HTTP (port 3999): 16 pemeriksaan PASS — list 8 baris (7001–7008) urut id, filter keyword,
      update `value`/`note` tersimpan, `PUT {name}` → 400, `PUT {}` → 400, `GET /10` & `GET /8000` → 404,
      `POST`/`DELETE` → 404. Data uji dikembalikan ke nilai semula.
- [x] `npm run build` sukses setelah penambahan halaman (initial total **437.49 kB**, tanpa budget warning).

### 8d. Halaman Detail Attendance Group (`features/master/attendance-group/attendance-group-detail/`)

Relasi user ↔ group memakai **`user.attendanceGroupId = attendance_group.id`** (kolom sudah ada di DB
dev: `int(11) NULL DEFAULT 0`; migrasi untuk environment lain dicatat di
`server/AI-AGENT/migration-user-attendance-group.sql`). `attendance_group_member` **tidak** dipakai
di halaman ini.

- [x] Backend `server/modules/attendance-group/` ditambah:
      `listGroupUsers`, `listAssignableUsers`, `assignUsersToGroup`, `removeUserFromGroup`
      (+ `normalizeUserIds`, `normalizeActorId`), `userCount` di `BASE_SELECT`, dan guard
      `DELETE /attendance-group/:id` → `409` bila masih dipakai user.
- [x] Route baru: `GET /:id/users`, `GET /:id/users/available`, `POST /:id/users`,
      `DELETE /:id/users/:userId` (semua `middlewares/auth`).
- [x] `AttendanceMasterService`: `getGroup`, `listGroupUsers`, `listAssignableUsers`,
      `assignGroupUsers`, `removeGroupUser`.
- [x] `attendance-group-detail/` (ts/html/css): kartu info group + **edit group via modal**
      (tombol `Edit` di header → modal `#groupEditModal`: `Code`/`Name`/`Status`/`Note` via `PUT /attendance-group/:id`)
      + dua kolom — **User In This Group** (search server-side, checkbox per baris, `Select all shown`,
      counter `N selected`, `Remove Selected (N)` → `DELETE /attendance-group/:id/users/:userId` paralel
      via `forkJoin`) dan **Add User** (search di browser, checkbox, `Select all shown`, counter,
      `Add Selected (N)`), badge `currently: <CODE>` untuk user yang akan dipindah dari group lain.
      Konsep seleksi kedua panel sama; tombol `Remove` per baris sudah dihapus.
- [x] `AttendanceGroupComponent`: tombol **Edit** (modal `#groupModal`, create/edit), **Detail**
      (route `/master/attendance-group/:id`), dan **Delete** per baris; kolom tabel `Member` diganti
      **`User`** (menampilkan `userCount`).
- [x] Route `/master/attendance-group/:id` didaftarkan di `app.routes.ts` (di dalam `AdminLayoutComponent`).
- [x] `user.id` bertipe **varchar** (`USR-...`) → `selectedUserIds: string[]`; backend juga
      memvalidasi ulang user aktif & internal sebelum `UPDATE user SET attendanceGroupId`.
- [x] Uji HTTP (port 3999): **22 pemeriksaan PASS** — list/detail memuat `userCount`, list user group,
      available tidak memuat user group ini, assign 2 user (userCount 2, hilang dari available),
      `userIds` kosong → 400, id tak dikenal → 400, group tidak ada → 404, delete group yang masih
      dipakai → **409**, remove 1 user, remove bukan member → 404, remove terakhir → group kosong,
      `userCount` kembali 0. DB dikembalikan bersih (33 user `attendanceGroupId = 0`).
- [x] `npm run build` sukses (initial total **450.81 kB**, tanpa budget warning).
- [ ] Smoke test UI di browser (login → MASTER DATA → Attendance Group → Detail → Add User).

### 8e. Halaman Leave Request (`features/leave/request/`)

Ditempatkan di grup menu **MENU** (`moduleMenus`), **bukan** MASTER DATA — halaman operasional.
Route: `/leave/request` (list) + `/leave/request/:id` (detail).

- [x] Backend `server/modules/leave-request/` (`{service,controller,route}`): `GET /api/leave-request`
      (list + join `user`/`leave_type`), `GET /api/leave-request/leave-types` (lookup dropdown),
      `GET /api/leave-request/:id` (detail + `days` dari `leave_request_day`).
      Route `leave-types` didaftarkan **sebelum** `/:id`. Tanpa `POST`/`DELETE`.
- [x] Keputusan approver: `PUT /api/leave-request/:id/approve` (→ status 2) dan
      `PUT /api/leave-request/:id/reject` (→ status 3) lewat `decideLeaveRequest()`; body `{ note }`
      opsional (max 500) → `approvalNote`, `approvedBy`/`updateBy` dari token, `approvedDate` = NOW()
      (dipakai untuk approve **maupun** reject). Status bukan pending → `400`; id invalid → `400`;
      tidak ada → `404`; kalah race (`UPDATE ... WHERE status = 1`) → `409`.
      ⚠️ `leave_balance_ledger` tidak disentuh (modul saldo belum ada).
- [x] Filter list: `status` (1 pending / 2 approved / 3 rejected / 4 cancelled → `400` bila di luar 1–4),
      `leaveTypeId`, `dateFrom`/`dateTo` (**overlap** rentang), `keyword`
      (userId / nama / leave type / reason). Urut `dateFrom DESC, id DESC`, `LIMIT 1000`.
- [x] `src/app/core/services/leave-request.service.ts` — `listLeaveRequests()`, `getLeaveRequest(id)`,
      `approveLeaveRequest(id, { note })`, `rejectLeaveRequest(id, { note })`, `leaveTypes()`.
- [x] `features/leave/request/` (list) — tabel: Request (id + requestDate), Employee (avatar + nama +
      userId), Leave Type (name + code), Period (from → to + `totalDays`), Reason, Status badge,
      Action `Detail`. Tombol **Detail** (`openDetail(row)`) sekarang **bernavigasi** ke
      `/leave/request/:id` — panel inline lama (`expandedId`/`detail`/`toggleDetail`) sudah dihapus.
- [x] `features/leave/request/leave-request-detail/` — kartu **Request Information**, **Approval**,
      **Leave Days**; tombol **APPROVE** / **REJECT** hanya muncul saat status pending
      (`isPending()`), bersama textarea catatan (max 500) + `confirm()` sebelum kirim.
      Response aksi langsung dipakai untuk render ulang (badge berubah, tombol hilang) tanpa reload.
- [x] `app.routes.ts`: route `leave/request` + `leave/request/:id` di children `AdminLayoutComponent`;
      `admin-layout.component.ts`: entry `moduleMenus` (`Leave Request`, icon `beach_access`).
- [x] Uji endpoint approve/reject (server dev port 3000, `x-user-id: USR-088FDE72`):
      approve #16 → `status 2`, `approverName = Edo Suhendra`, `approvedDate` terisi, note tersimpan;
      reject #12 → `status 3` + note; approve/reject ulang → `400 "already approved/rejected"`;
      id 999999 → `404`; id `abc` → `400`; note 501 karakter → `400`. Data lalu di-reseed
      (`npm run seed:leave`) sehingga baseline kembali (3 pending).
- [x] `npm run build` sukses setelah halaman detail (initial total **476.02 kB**, tanpa budget warning).
- [x] **Data dummy** terisi via `cd server; npm run seed:leave` → 10 pengajuan + 25 hari
      (status 1–4, 0.5/1.5 hari, attachment absolut). Terverifikasi lewat
      `GET /api/leave-request` pada server dev port 3000 (10 baris) + filter `status=1` (3),
      rentang Des 2026 (7), `keyword=annual` (5), detail #21 (2 hari, 1.5 total).
- [ ] Smoke test UI di browser (login → MENU → Leave Request → Detail → APPROVE/REJECT).
- [ ] **Belum ada** aksi cancel & form pengajuan — perlu keputusan produk
      (menyentuh `leave_balance_ledger` dan `leave_request_day`).

> ⚠️ Nama tabel di DB dev **snake_case**: `leave_request`, `leave_request_day`, `leave_type`
> (dump `master-table.sql` masih `leaverequest`/`leaverequestday`/`leavetype`).
> `leave_request` **tidak punya `presence`** → tidak ada soft delete.

### 8f. Halaman Holiday (`features/holiday/`, tabel `holiday`)

Requirement poin 10 (master hari libur & cuti bersama). Menu di grup **MENU** (`moduleMenus`,
path `/holiday`, icon `celebration`) sesuai permintaan produk.

- [x] Backend `server/modules/holiday/` (`{service,controller,route}`) — CRUD `GET /`, `GET /:id`,
      `POST /`, `PUT /:id`, `DELETE /:id`; prefix `/api/holiday` didaftarkan di `server.js`.
      Validasi via `helpers/attendanceMaster.js` (`holidayDate*` YYYY-MM-DD, `name*` max 250,
      `dayType` 1–4 default 1, `deductLeave` 0/1, `note` max 500, `status` 0/1).
      Filter list: `status`, `dayType`, `deductLeave`, `year=YYYY`, `keyword` (name/note).
- [x] `holiday` **tidak punya `presence`** → `DELETE` = hard delete. `holidayDate` UNIQUE →
      duplikat saat create/update dibalas `409` (`Holiday on 'YYYY-MM-DD' already exists`).
- [x] `AttendanceMasterService`: `listHolidays`, `createHoliday`, `updateHoliday`, `deleteHoliday`.
- [x] Pasang dependency modal: `@ng-bootstrap/ng-bootstrap@^17.0.1`, `@popperjs/core@^2.11.8`,
      `@angular/localize@^18.2.14`; polyfill `@angular/localize/init` ditambahkan di
      `angular.json` (build + test) dan budget warning initial dinaikkan **500kB → 600kB**.
- [x] `features/holiday/holiday.component.{ts,html,css}` — tabel: Date, Name, Day Type badge,
      Deduct Leave, Note, Status, Action (Edit/Delete); **form create/edit di modal ng-bootstrap**
      (`<ng-template #holidayModal let-modal>` + `NgbModal.open(..., { centered: true,
      backdrop: 'static', keyboard: false, size: 'lg' })`; error simpan di `modalErrorMessage`
      dalam modal); filter Year/Day Type/Status/Search + Reset; `successMessage` + `errorMessage`;
      `Back` → `history.back()`.
- [x] `npm run build` sukses (initial total **519.66 kB**, tanpa warning).
- [x] Route `/holiday` di `app.routes.ts` (children `AdminLayoutComponent`).
- [x] Uji HTTP (port 3999, `x-user-id: IT-DEV`): 14 pemeriksaan PASS — list 2 baris seed,
      filter `year=2027`/`dayType`/`keyword`, create, duplikat `409`, `dayType=5` → `400`,
      tanpa `name` → `400`, tanggal invalid → `400`, `year=20` → `400`, id `abc` → `400`,
      id 999999 → `404`, update parsial OK, update tanggal bentrok → `409`, update kosong → `400`,
      hard delete lalu `404` → DB kembali 2 baris seed.
- [x] `npm run build` sukses (initial total **495.62 kB**, tanpa budget warning).
- [x] Update `AGENT/agent-absen-admin.md` + `server/AI-AGENT/agent-server.md` + `AGENT/quest.md`.
- [x] **Revisi 16 Des 2026**: form create/edit dipindah dari inline card ke **modal ng-bootstrap**
      (`NgbModal`) atas permintaan produk; dependency + polyfill localize + budget ikut disesuaikan.
- [ ] **Belum**: memakai `holiday` di perhitungan hari kerja rekap (`workingDaysInRange` masih
      Senin–Jumat) dan `deductLeave` di saldo cuti.

### 8g. Revisi 16 Des 2026 — semua form master pakai modal ng-bootstrap

Permintaan produk: create/edit di **6 halaman master** dipindah dari form inline ke modal
`NgbModal` (pola sama dengan Holiday: `<ng-template #xxxModal let-modal>`,
`NgbModal.open(..., { centered: true, backdrop: 'static', keyboard: false, size: 'lg' })`,
`modalRef.close()` saat sukses, `modal.dismiss()` untuk batal, `modalErrorMessage` di dalam modal,
`successMessage` di halaman + reload list, `modalRef.result` reject ditangani).

- [x] `/master/global-setting` — edit-only, modal `#settingModal`.
- [x] `/master/attendance-reason` — modal `#reasonModal` (create/edit + checkbox require note).
- [x] `/master/attendance-period` — modal `#periodModal` (create/edit; Close/Reopen & Delete tetap `confirm()`).
- [x] `/master/attendance-group-schedule` — modal `#scheduleModal` (work days checkbox + jam + menit;
      validasi "Select at least one work day." tampil di `modalErrorMessage`).
- [x] `/master/attendance-group-member` — modal `#memberModal` (dropdown group/user/approver).
- [x] `/master/attendance-group` — modal `#groupModal` untuk **Add Group** dan **Edit** per baris
      (sebelumnya hanya create); modal `#groupEditModal` di halaman detail
      (`/master/attendance-group/:id`) untuk edit group.
- [x] Tidak ada lagi state `formOpen`/`cancelForm()`/`cancelEditForm()` di `features/master/*`.
- [x] `npm run build` sukses (initial total **530.55 kB**, di bawah budget warning 600kB).
- [ ] Smoke test UI di browser (buka tiap modal, validasi, simpan, error simpan di modal).

### 8h. Halaman Attendance Warning (`features/attendance/attendance-warning/`, tabel `attendance_warning`)

Requirement poin 4 (warning check-in lupa / telat). Menu di grup **MENU** (`moduleMenus`,
path `/attendance/warning`, icon `notification_important`). **Input warning berasal dari
app mobile / scheduler — belum ada (menyusul)**; halaman admin hanya membaca.

- [x] Backend `server/modules/attendance-warning/` (`{service,controller,route}`):
      `GET /` (list + join `user`), `GET /summary` (ringkasan filter sama),
      `GET /:id`, `POST /` (disiapkan untuk mobile), `PUT /:id/read` (idempoten).
      Prefix `/api/attendance-warning` didaftarkan di `server.js`.
      Validasi via `helpers/attendanceMaster.js` (`userId*` max 250 + cek ada di tabel `user` → `404`,
      `workDate*` YYYY-MM-DD, `warningType` 1–4 default 1, `message` max 500).
      Filter list/summary: `userId`, `workDateFrom`/`workDateTo`, `warningType`, `isRead`, `keyword`
      (userId / nama / message). Urut `workDate DESC, createdDate DESC`, `LIMIT 1000`.
- [x] **Tanpa `DELETE`**: tabel `attendance_warning` tidak punya `presence` dan warning = riwayat.
      UNIQUE `uqUserDateType` (`userId`, `workDate`, `warningType`) → duplikat dibalas `409`.
- [x] `AttendanceWarningService` (`core/services/attendance-warning.service.ts`):
      `listWarnings`, `warningSummary`, `getWarning`, `createWarning`, `markWarningRead`.
- [x] `features/attendance/attendance-warning/attendance-warning.component.{ts,html,css}`:
      header Back (`history.back()`) + Refresh, info alert bahwa input mobile belum terhubung,
      filter (From/To date, Warning Type, Read Status, Search) + Reset, 7 kartu KPI
      (Total, Unread, Read, Not checked in, Late check-in, Not checked out, Insufficient hours),
      tabel (Employee, Work Date, Warning Type badge, Message, Read + `readDate`, Created).
      Tidak ada form Add/Edit/Delete di halaman.
- [x] Route `/attendance/warning` di `app.routes.ts` + menu `moduleMenus`
      (`admin-layout.component.ts`).
- [x] `npm run build` sukses (initial total **540.54 kB**, di bawah budget warning 600kB).
- [x] Uji endpoint HTTP (port 3999, `x-user-id: IT-DEV`): 18 pemeriksaan PASS — list, summary,
      create `201` (`isRead = 0`, `readDate = null`), duplikat `409`, detail (join `userName`),
      summary per tipe, filter list, mark-read + idempoten (`readDate` tetap), `warningType=9` → `400`,
      `workDate` invalid → `400`, tanpa `userId` → `400`, user tidak ada → `404`, id `abc` → `400`,
      id 999999 → `404`, `workDateFrom` invalid → `400`, `warningType=5` → `400`.
      Baris uji dibersihkan dari DB lewat script node (modul tanpa DELETE) → tabel kembali 0 baris.
- [x] Update `AGENT/agent-absen-admin.md` + `server/AI-AGENT/agent-server.md` + `AGENT/quest.md`.
- [ ] **Belum**: pengirim warning (app mobile / scheduler) + setting `7005/7006`
      (`attRemindCheckInMinutes`/`attRemindCheckOutMinutes`) belum dibaca service mana pun.
- [ ] **Belum**: penanda "sudah dibaca" dari app mobile (`PUT /attendance-warning/:id/read`)
      dan popup warning di `frontEnd/absen`.
- [ ] Smoke test UI di browser (`MENU` → Attendance Warning: filter, KPI, tabel kosong/berisi).

### 10. Opsional / belum diputuskan

- [ ] Submenu collapse "Master Data" di sidebar (sekarang berupa section label, bukan accordion).
- [ ] Search/pagination server-side untuk `attendance_group_member` (bisa besar bila user banyak).
      Saat ini endpoint mengembalikan seluruh baris (tanpa `LIMIT`).
- [ ] Halaman rekap `attendance_correction` / `attendance_explanation` masih di luar scope
      (tabel sudah ada, endpoint belum).

---

## Catatan Penting

1. **`presence` vs `status`**: DELETE hanya mengubah `presence = 0`; `status` adalah flag aktif
   non-aktif yang boleh diubah user lewat form. Jangan menukar keduanya.
2. **Unique + soft delete**: `attendance_group.code` dan `attendance_period.periodCode` tetap
   unik walau baris sudah `presence = 0`. Karena itu backend me-revive baris lama, bukan insert baru.
   Frontend tidak perlu menangani kasus ini — cukup tampilkan pesan `409` bila kode masih aktif.
3. **Member ganda**: satu user hanya boleh punya satu baris aktif (`validTo IS NULL`) per group.
   Untuk memindahkan user, isi `validTo` baris lama atau hapus barisnya dulu.
4. **Tanpa access right**: seluruh endpoint memakai `authMiddleware` (token), tanpa cek `moduleId`.
   Siapa pun yang login boleh CRUD master data — sesuai keputusan produk untuk `absen-admin`.
5. **Migrasi wajib**: bila DB baru di-clone dari `master-table.sql`, jalankan
   `server/AI-AGENT/migration-attendance-master.sql` **sebelum** memakai fitur ini.



