# Agent: Absen Admin — Angular 18 (Attendance Only)

> 📌 **Sumber kebenaran untuk aplikasi `frontEnd/absen-admin`.**
> Kode awal disalin dari `frontEnd/ng18` agar konvensi & kontrak API identik.
> **Per 10 Desember 2026 komponen attendance di `ng18` sudah dihapus** (route + menu + folder
> `src/app/features/attendance`), jadi `absen-admin` sekarang menjadi satu-satunya implementasi
> halaman attendance. Aturan wajib pengembangan tetap mengacu ke `AGENT/angular18-rules.md`
> (salinan dari `ng18`). Jika kode berubah, dokumen ini **wajib** di-update pada sesi yang sama.

---

## Tujuan Project

`absen-admin` adalah aplikasi Angular **khusus rekap absensi (attendance)** untuk admin.
Cakupan halaman **sengaja dibatasi**:

- ✅ Login (+ logout dari navbar)
- ✅ Attendance Dashboard (`/attendance/dashboard`)
- ✅ Attendance List (`/attendance/list`)
- ✅ Attendance Summary (`/attendance/summary`)
- ✅ Holiday (`/holiday`) — master hari libur nasional, cuti bersama, libur perusahaan,
  dan hari kerja khusus (tabel `holiday`); menu grup **MENU**
- ✅ Master Data Attendance (5 halaman, masing-masing 1 tabel) — **create/edit lewat modal ng-bootstrap**:
  - Attendance Group (`/master/attendance-group`) + detail group (`/master/attendance-group/:id`)
    untuk **tambah/hapus user** group (`user.attendanceGroupId = attendance_group.id`)
  - Group Member (`/master/attendance-group-member`)
  - Group Schedule (`/master/attendance-group-schedule`)
  - Attendance Period (`/master/attendance-period`)
  - Attendance Reason (`/master/attendance-reason`)
- ✅ Global Setting (`/master/global-setting`) — baris `global_setting` id 7000–7999, **edit-only**
  (edit lewat modal ng-bootstrap)
  (tanpa tombol Add/Delete; backend hanya menyediakan `GET` + `PUT`)
- ✅ Leave Request (`/leave/request`) — daftar pengajuan cuti/izin **pending** (`status = 1`) dari tabel
  **`leave_request`** + halaman detail `/leave/request/:id` (`leave-request-detail/`) berisi rincian
  hari dan tombol **Approve** / **Reject** untuk pengajuan **pending** + halaman riwayat
  `/leave/request/history` (`history-leave-request/`) yang menampilkan pengajuan **sudah diproses**
  (`status != 1`). Menu di grup **MENU** (operasional), **bukan** MASTER DATA.

Tidak ada halaman Task/Case/CR/Project. Master data yang ada **hanya** master attendance di atas.
Jika butuh modul lain, tambahkan halaman baru mengikuti pola `ng18` (lihat bagian "Menambah Halaman Baru").

### Tanpa Access Right

Aplikasi ini **tidak memakai access right** sama sekali: tidak ada `moduleId`, `hasPermission`,
`getAccessRights`, `decodeToken`, maupun `canAccessPage`. Pembatasan akses hanya lewat **login** —
`authGuard` memeriksa token, dan seluruh menu sidebar selalu tampil untuk user yang sudah login.
Jangan menambahkan guard access right baru di sini; kalau nanti dibutuhkan, putuskan dulu di level
produk lalu update dokumen ini.

---

## Tech Stack

| Komponen | Versi | Keterangan |
|---|---|---|
| Angular (CLI + build) | **18.2.14** | Standalone components (tanpa NgModule) |
| TypeScript | ~5.5.2 | `strict: true` + `strictTemplates: true` |
| Bootstrap CSS/JS | 5.3.8 | Via **CDN** di `index.html` |
| Bootstrap Icons + Material Symbols | CDN | Icon sidebar / tombol |
| `@ng-bootstrap/ng-bootstrap` | **^17.0.1** | Modal (`NgbModal`) — dipakai halaman Holiday (TANPA `NgbModalModule`, inject service) |
| `@angular/localize` | ^18.2.14 | Polyfill `@angular/localize/init` di polyfills `angular.json` (syarat ng-bootstrap) |
| `@popperjs/core` | ^2.11.8 | Peer dependency ng-bootstrap |
| rxjs | ~7.8.0 | Observable, BehaviorSubject |
| zone.js | ~0.14.10 | Change detection (BUKAN zoneless) |
| Testing | Karma + Jasmine | `ng test` |

> ⚠️ **`socket.io-client` tidak dipakai** di `absen-admin`.
> `@ng-bootstrap/ng-bootstrap` + `@popperjs/core` + `@angular/localize` **sudah terpasang**
> (sejak halaman Holiday, 16 Des 2026). Pola modal: `<ng-template #xxxModal let-modal>` +
> `NgbModal.open(templateRef, { centered: true, backdrop: 'static', keyboard: false, size: 'lg' })`,
> simpan `NgbModalRef`, `modal.dismiss()` / `modalRef.close()` dari komponen. Komponen tetap
> `imports: [CommonModule, FormsModule]` (cukup inject `NgbModal`).
> Filter tanggal tetap memakai `<input type="date">` native (belum ada datepicker ng-bootstrap).
> Budget warning initial `angular.json` dinaikkan **500kB → 600kB** karena bundle naik ke
> ±519.66 kB setelah ng-bootstrap masuk (error tetap 1MB).

---

## Cara Menjalankan

| Command | Fungsi |
|---|---|
| `npm start` | `ng serve` → `http://localhost:4200` |
| `npm run build` | `prebuild` (build-info) lalu `ng build` → `dist/absen-admin` |
| `npm run watch` | `generate-build-info` + `ng build --watch --configuration development` |
| `npm test` | `ng test` |
| `prebuild` (auto) | `node scripts/generate-build-info.js` → tulis `src/environments/build-info.ts` |

---

## Environment & Runtime Config

| File | Isi |
|---|---|
| `src/environments/environment.ts` | Production: baca global `apiBaseUrl` & `production` dari `env.js` |
| `src/environments/environment.development.ts` | Development: `apiBaseUrl = 'http://localhost:3000/api'` (diganti via `fileReplacements`) |
| `src/environments/build-info.ts` | **Auto-generated** (`buildCode` format `YYMMDDHHmm`) — jangan edit manual |
| `public/env/env.js` | Runtime config, dimuat `<script src="./env/env.js">` di `index.html` |

`angular.json` → konfigurasi `development` sudah memakai `fileReplacements` ke
`environment.development.ts` (sama seperti `ng18`).

---

## Struktur Folder

```
src/
├── index.html                     # CDN bootstrap + material symbols + env.js
├── main.ts                        # bootstrapApplication(AppComponent, appConfig)
├── styles.css                     # disalin dari ng18 (design token + style global)
├── environments/                  # environment.ts, environment.development.ts, build-info.ts
└── app/
    ├── app.config.ts              # zone change detection + hash router + http interceptor
    ├── app.routes.ts              # login + children AdminLayout (attendance)
    ├── app.component.ts           # <router-outlet> + bootstrapSession()
    ├── core/
    │   ├── services/              # api.service.ts, auth.service.ts, func.service.ts (copy ng18;
    │   │                          #   logika access right sudah dibuang dari auth.service.ts)
    │   │                          # + attendance-master.service.ts (CRUD 5 master attendance)
    │   │                          # + user.service.ts (list/detail user internal + lookup auth level)
    │   │                          # + global-setting.service.ts (list + update `global_setting` id 7000–7999)
    │   │                          # + leave-request.service.ts (list + detail `leave_request` + lookup
    │   │                          #   leave type + approve/reject pending)
    │   │                          # + attendance-warning.service.ts (list + summary `attendance_warning`;
    │   │                          #   create/mark-read disiapkan untuk app mobile)
    │   ├── guards/auth.guard.ts   # functional guard: cek token login saja
    │   └── interceptors/auth.interceptor.ts  # Bearer token (copy ng18)
    ├── features/
    │   ├── auth/login/            # login.component.{ts,html,css} (copy ng18, redirect diubah)
    │   ├── attendance/            # attendance-list / attendance-summary / attendance-dashboard
    │   │                          #   (copy ng18 apa adanya) + attendance-warning/ (read-only,
    │   │                          #   tabel `attendance_warning`)
    │   ├── holiday/               # master hari libur / cuti bersama (`holiday`) — menu grup MENU
    │   ├── master/                # 6 halaman master (baru, 1 folder per tabel; 5 attendance + global setting):
    │   │   ├── attendance-group/
    │   │   │   └── attendance-group-detail/ # detail group: EDIT group (modal) + tambah/hapus user (`user.attendanceGroupId`)
    │   │   ├── attendance-group-member/
    │   │   ├── attendance-group-schedule/
    │   │   ├── attendance-period/
    │   │   ├── attendance-reason/
    │   │   └── global-setting/    # edit-only: `global_setting` id 7000-7999
    │   ├── leave/                 # halaman operasional cuti (menu grup MENU, BUKAN master data):
    │   │   ├── request/           # list `leave_request` **pending** + `leave-request-detail/`
    │   │   │                      #   (detail + Approve/Reject)
    │   │   └── history-leave-request/ # riwayat: list `leave_request` yang status != pending
    │   └── user/                  # user internal (`user.userTypeId = 1`, read-only):
    │       ├── user-list/         # tabel + filter status/keyword
    │       └── user-detail/       # profil + riwayat absensi + group attendance
    └── layout/
        ├── admin-layout/          # shell: navbar + sidebar khusus attendance
        └── not-found/             # halaman 404
public/
└── env/env.js                     # config runtime (apiBaseUrl, production)
scripts/
└── generate-build-info.js         # prebuild script
AGENT/                             # dokumentasi ini + angular18-rules.md + todolist.md
```

---

## Routing

| Path | Component | Catatan |
|---|---|---|
| `/login` | `LoginComponent` | publik; redirect ke `/attendance/dashboard` bila sudah login |
| `/attendance/dashboard` | `AttendanceDashboardComponent` | default redirect dari `''` |
| `/attendance/list` | `AttendanceListComponent` | |
| `/attendance/summary` | `AttendanceSummaryComponent` | |
| `/attendance/warning` | `AttendanceWarningComponent` | warning `attendance_warning` (belum check in / telat / belum check out / jam kerja kurang); **read-only**, input dari app mobile (menyusul); menu grup **MENU** |
| `/holiday` | `HolidayComponent` | master `holiday` (libur nasional, cuti bersama, libur perusahaan, hari kerja khusus); menu grup **MENU** |
| `/leave/request` | `LeaveRequestComponent` | daftar `leave_request` **pending** (`status = 1`); tombol **Histories** → `/leave/request/history`; menu grup **MENU** (operasional) |
| `/leave/request/history` | `HistoryLeaveRequestComponent` | riwayat: daftar `leave_request` yang **sudah diproses** (`status != 1`); didaftarkan **sebelum** `/leave/request/:id` |
| `/leave/request/:id` | `LeaveRequestDetailComponent` | detail pengajuan + `leave_request_day`; tombol **Approve** / **Reject** hanya untuk status pending |
| `/master/attendance-group` | `AttendanceGroupComponent` | master `attendance_group` |
| `/master/attendance-group/:id` | `AttendanceGroupDetailComponent` | detail group: edit group (modal) + tambah/hapus user group (`user.attendanceGroupId`) |
| `/master/attendance-group-member` | `AttendanceGroupMemberComponent` | master `attendance_group_member` |
| `/master/attendance-group-schedule` | `AttendanceGroupScheduleComponent` | master `attendance_group_schedule` |
| `/master/attendance-period` | `AttendancePeriodComponent` | master `attendance_period` |
| `/master/attendance-reason` | `AttendanceReasonComponent` | master `attendance_reason` |
| `/master/global-setting` | `GlobalSettingComponent` | `global_setting` id 7000–7999, **edit-only** |
| `/master/user` | `UserListComponent` | list user internal (`userTypeId = 1`) |
| `/master/user/:id` | `UserDetailComponent` | detail user + riwayat absensi + group |
| `**` | `NotFoundComponent` | |

Semua route attendance & master berada di children `AdminLayoutComponent` dengan `canActivate: [authGuard]`
(hanya memeriksa token login — tidak ada pemeriksaan access right per halaman).
Routing memakai **hash location** (`/#/attendance/list`) karena `withHashLocation()`.

> Perbedaan path dengan `ng18`: saat modul attendance masih ada di sana, path-nya
> `/report/attendance/*`. Modul itu sudah dihapus, dan di `absen-admin` path dipersingkat
> menjadi `/attendance/*` (sesuai sidebar & redirect login).

---

## Service & Endpoint yang Dipakai

Semua request lewat `ApiService` (`get/post/put/delete`), prefix `environment.apiBaseUrl`.

| Page | Endpoint |
|---|---|
| Attendance List | `GET /attendance` (`userId`, `workDateFrom`, `workDateTo`, `keyword`) |
| Attendance Summary | `GET /attendance/dashboard` (`month`) |
| Attendance Dashboard | `GET /attendance/summary` |
| Attendance Warning | `GET /attendance-warning` (`userId`, `workDateFrom`, `workDateTo`, `warningType`, `isRead`, `keyword`), `GET /attendance-warning/summary` (filter sama) |
| Leave Request | `GET /leave-request` (`status = 1`), `GET /leave-request/:id`, `GET /leave-request/leave-types` |
| Leave Request History | `GET /leave-request` (`excludeStatus = 1`, opsional `status` 2/3/4) |
| Leave Request Detail | `GET /leave-request/:id`, `PUT /leave-request/:id/approve`, `PUT /leave-request/:id/reject` |
| User List (internal) | `GET /user` (`userTypeId = 1`, `status`, `keyword`) |
| User Detail | `GET /user/:id`, `GET /user/:id/attendance`, `GET /attendance-group-member?userId=:id` |
| Auth | `POST /auth/login`, `GET /auth/me` |

### Master Data Attendance

5 halaman UI + 5 modul backend terpisah (satu controller per tabel). Semua request lewat
`AttendanceMasterService` (`core/services/attendance-master.service.ts`) yang membungkus `ApiService`.

| Page | Prefix API | Tabel |
|---|---|---|
| `/master/attendance-group` | `/attendance-group` | `attendance_group` |
| `/master/attendance-group-member` | `/attendance-group-member` | `attendance_group_member` |
| `/master/attendance-group-schedule` | `/attendance-group-schedule` | `attendance_group_schedule` |
| `/master/attendance-period` | `/attendance-period` | `attendance_period` |
| `/master/attendance-reason` | `/attendance-reason` | `attendance_reason` |

Endpoint per prefix: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`
(semua `DELETE` = soft delete `presence = 0`).

- Dropdown group memakai `GET /attendance-group?status=1`; dropdown user member/approver memakai
  `GET /user?userTypeId=1` (lewat `listInternalUsers()`).
- `Group Schedule` mengirim `workDays` sebagai string ISO weekday (`1,2,3,4,5`), bukan array.
- `Attendance Period` punya aksi **Close/Reopen** yang hanya mengirim `PUT { isClosed: 1|0 }`
  (backend mengisi `closedBy`/`closedDate`); periode closed tidak boleh dihapus (409).
- Form create/update ditampilkan di **modal ng-bootstrap** (`NgbModal` + `<ng-template #...Modal let-modal>`,
  `backdrop: 'static'`, `keyboard: false`, `centered: true`, `size: 'lg'`), bukan form inline di atas
  tabel. Error simpan tampil di `modalErrorMessage` **di dalam modal**; sukses menutup modal lalu
  `successMessage` di halaman + reload list. Delete memakai `confirm()`.
- `Global Setting` edit-only juga memakai modal (`#settingModal`, `openEdit()` → modal).
- `Attendance Group`: halaman list punya tombol **Edit** (modal `#groupModal`, create/edit) +
  **Detail** + **Delete**; halaman detail punya tombol **Edit** (modal `#groupEditModal`).

Detail kontrak (field, filter, aturan 400/409) ada di `server/AI-AGENT/agent-server.md`
bagian **"Attendance Master"**. Progres pengerjaan: **`AGENT/todolist.md`**.

> ⚠️ Tabel `attendance_*` versi baru **belum punya kolom `presence`** di dump `master-table.sql`;
> jalankan `server/AI-AGENT/migration-attendance-master.sql` dulu sebelum memakai halaman di atas.

### Holiday (`/holiday`)

Halaman master **hari libur** (requirement poin 10) memakai tabel `holiday`. Service:
`AttendanceMasterService` (`listHolidays`, `createHoliday`, `updateHoliday`, `deleteHoliday`).
Ditempatkan di menu grup **MENU** (`moduleMenus`, icon `celebration`) sesuai permintaan produk.

| Page | Prefix API | Tabel | Endpoint |
|---|---|---|---|
| `/holiday` | `/holiday` | `holiday` | `GET /` (filter), `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |

- **Form create/edit memakai modal ng-bootstrap** (`<ng-template #holidayModal let-modal>` di
  akhir template + `NgbModal.open(holidayModal, { centered: true, backdrop: 'static', keyboard: false, size: 'lg' })`
  di `openModal()`); tombol `Add Holiday` → `openCreate()`, tombol `Edit` di baris → `openEdit(row)`.
  Tidak ada form inline di atas tabel. Error simpan (mis. `409`) tampil di `modalErrorMessage`
  **di dalam modal**; sukses menutup modal lalu `successMessage` di halaman + reload list.
- Field modal: `holidayDate*` (`<input type="date">`), `name*` (max 250), `dayType`
  (`1` National Holiday, `2` Collective Leave, `3` Company Holiday, `4` Special Working Day),
  `deductLeave` (checkbox), `note` (max 500), `status` (Active/Inactive).
- Filter server-side: `year` (4 digit, mis. `2026`), `dayType`, `status`, `keyword` (name/note).
- Tabel `holiday` **tidak punya `presence`** → `Delete` = **hard delete**; `holidayDate` **UNIQUE**
  → tanggal duplikat dibalas `409` (create maupun update). Pesan sukses/gagal ditampilkan di
  alert (`successMessage`/`errorMessage`).
- Data seed: `2026-12-25 Christmas Day`, `2027-01-01 New Year's Day` (keduanya `dayType = 1`).
- ⚠️ Libur ini **belum dipakai** perhitungan hari kerja rekap attendance (masih Senin–Jumat).

### Attendance Warning (`/attendance/warning`)

Halaman **operasional** (menu grup **MENU**, icon `notification_important`) untuk memantau
peringatan karyawan pada tabel `attendance_warning` (requirement poin 4). Service:
`AttendanceWarningService` (`core/services/attendance-warning.service.ts`).
**Read-only** — input warning berasal dari app mobile / scheduler yang **belum ada**
(menyusul), jadi halaman ini tidak punya form Add/Edit/Delete.

| Page | Prefix API | Tabel | Endpoint |
|---|---|---|---|
| `/attendance/warning` | `/attendance-warning` | `attendance_warning` | `GET /` (filter), `GET /summary` (filter sama) |

- `warningType`: `1` Not checked in, `2` Late check-in, `3` Not checked out,
  `4` Insufficient working hours.
- Filter server-side: `workDateFrom`/`workDateTo` (`YYYY-MM-DD`), `warningType`, `isRead`
  (All/Unread/Read), `keyword` (userId / nama user / `message`). Setiap perubahan filter
  memanggil `load()` (list + summary).
- Kartu KPI (`summary`): Total warnings, Unread, Read, Not checked in, Late check-in,
  Not checked out, Insufficient hours. Summary memakai filter yang sama dengan tabel.
- Tabel: Employee (`userName` + `userId`), Work Date, Warning Type badge, Message,
  Read badge + `readDate`, Created. Data maksimal 1000 baris (limit backend), urut
  `workDate DESC, createdDate DESC`.
- Service juga menyediakan `createWarning(body)` (`POST`) dan `markWarningRead(id)`
  (`PUT /:id/read`) — disiapkan untuk app mobile / uji manual, **belum dipakai** halaman admin.
- Backend: `server/modules/attendance-warning/` — tanpa `DELETE` (tabel tanpa `presence`).
  Status modul: `server/AI-AGENT/agent-server.md` bagian **"Attendance Warning"**.

### Leave Request (`/leave/request`)

Halaman **operasional** (menu grup **MENU**, bukan MASTER DATA) untuk melihat pengajuan cuti/izin
dari tabel **`leave_request`**. Service: `LeaveRequestService`
(`core/services/leave-request.service.ts`). Halaman ini **hanya menampilkan pengajuan pending**
(`status = 1`); riwayat pengajuan yang sudah diproses ada di `/leave/request/history`.

| Page | Prefix API | Tabel | Endpoint |
|---|---|---|---|
| `/leave/request` | `/leave-request` | `leave_request` + `leave_request_day` | `GET /` (filter, `status = 1` tetap), `GET /leave-types`, `GET /:id` |
| `/leave/request/history` | `/leave-request` | idem | `GET /` (`excludeStatus = 1`), `GET /leave-types`, `GET /:id` |
| `/leave/request/:id` | `/leave-request` | idem | `GET /:id`, `PUT /:id/approve`, `PUT /:id/reject` |

- **Tanpa** create/update/delete pengajuan: backend hanya menyediakan `GET` + dua aksi keputusan
  (`PUT` approve/reject). Tidak ada form Add/Edit di halaman list.
- Filter (server-side): `status` (1 pending, 2 approved, 3 rejected, 4 cancelled),
  `excludeStatus` (kebalikan `status`, dipakai halaman riwayat),
  `leaveTypeId` (dropdown dari `GET /leave-request/leave-types`), `dateFrom`/`dateTo`
  (**overlap**: pengajuan yang periodenya bersinggungan dengan rentang ikut tampil), `keyword`
  (employee / leave type / reason).
- Tidak ada dropdown **Status** di `/leave/request` (selalu `status = 1`, konstanta
  `PENDING_STATUS`) maupun di `/leave/request/history` pilihan **Pending** (riwayat hanya
  Approved/Rejected/Cancelled + `All processed`).
- Tombol **Detail** per baris bernavigasi ke route terpisah `/leave/request/:id` (bukan panel
  inline): `openDetail(row)` → `router.navigate(['/leave/request', row.id])`.
- State list: `rows`, `leaveTypes`, `loading`, `errorMessage`, `filter`. Helper tampilan:
  `statusLabel()`, `statusBadgeClass()`, `displayName()`, `initials()`, `formatDate()`,
  `formatDateTime()`, `formatDays()`.
- Attachment hanya dirender sebagai link bila nilainya URL absolut (`http(s)://` atau `/<path>`);
  selain itu ditampilkan sebagai teks biasa (hindari link `javascript:`).

#### Leave Request History (`features/leave/history-leave-request/`)

- Route `/leave/request/history` → `HistoryLeaveRequestComponent` (`app-history-leave-request`).
  **Wajib** didaftarkan sebelum `leave/request/:id` di `app.routes.ts`, kalau tidak `history`
  akan dianggap `:id` (→ "Invalid leave request id.").
- Isi halaman sama dengan `/leave/request` (filter leave type/tanggal/keyword, counter, tabel,
  tombol **Detail**), hanya status yang diambil berbeda: `excludeStatus = 1` (plus `status`
  opsional 2/3/4) sehingga **pending tidak pernah tampil** — ada guard tambahan
  `Number(row.status) !== 1` di sisi klien.
- Tombol di header hanya **Back** → `back()` → **`history.back()`** (aturan wajib, bukan
  `router.navigate`). Tombol **Refresh** di `/leave/request` diganti **Histories** →
  `openHistory()` → `router.navigate(['/leave/request/history'])`.
- Detail pengajuan non-pending dibuka di route yang sama (`/leave/request/:id`); halaman detail
  otomatis menyembunyikan tombol Approve/Reject karena `isPending()` false.

#### Leave Request Detail (`features/leave/request/leave-request-detail/`)

- Tiga kartu: **Request Information** (employee + division/position, leave type, period, reason,
  attachment, requested at, status badge), **Approval** (approved by, decision date, approval note,
  last update), dan **Leave Days** (rincian `leave_request_day` + total `totalDays`).
- Tombol **APPROVE** (`btn-success`) & **REJECT** (`btn-danger`) hanya dirender saat `isPending()`
  (`status = 1`), di dalam `decision-box` bersama textarea **Approval note (optional)**
  (`maxlength="500"`). Alur: `confirm('Approve/Reject leave request #<id> for <nama>?')` →
  `PUT /leave-request/:id/approve|reject` body `{ note }`.
- Response aksi sudah berupa detail terbaru → langsung dipakai (`this.request = response.data`),
  jadi badge status berubah dan tombol hilang **tanpa reload**, lalu `successMessage` tampil.
  `actionLoading` (`'' | 'approve' | 'reject'`) menonaktifkan kedua tombol selama request berjalan.
- Bila backend menolak (`400` sudah diproses / `409` race), data di-`load()` ulang dulu lalu
  `errorMessage` ditampilkan; status pengajuan tetap konsisten dengan server.
- State: `requestId`, `request`, `loading`, `actionLoading`, `note`, `errorMessage`,
  `successMessage`; helper sama dengan list + `attachmentUrl()`.
- **Back to Leave Request** → `back()` → **`history.back()`** (aturan wajib); `Refresh` memuat ulang
  detail.
- **Data dummy** untuk demo: `cd server; npm run seed:leave` (script
  `server/scripts/seed-leave-request.js`) mengisi **10** pengajuan + **25** baris
  `leave_request_day` (status 1–4, termasuk 0.5 dan 1.5 hari). Script menandai datanya dengan
  `inputBy`/`updateBy` = `SEED-DUMMY` dan menghapus data dummy lama sebelum insert ulang,
  jadi aman dijalankan berulang. Hapus dengan
  `DELETE FROM leave_request_day WHERE requestId IN (SELECT id FROM leave_request WHERE inputBy = 'SEED-DUMMY')`
  lalu `DELETE FROM leave_request WHERE inputBy = 'SEED-DUMMY'`.

> ⚠️ Nama tabel di DB dev **snake_case**: `leave_request`, `leave_request_day`, `leave_type`.
> Dump `server/AI-AGENT/master-table.sql` masih memakai nama lama (`leaverequest`,
> `leaverequestday`, `leavetype`) — pakai nama snake_case saat menulis query baru.
> `leave_request` **tidak punya kolom `presence`**, jadi tidak ada soft delete; `status`
> adalah status pengajuan, bukan flag aktif.

### Attendance Group Detail (edit group + user group via `user.attendanceGroupId`)

Tombol **Detail** di `/master/attendance-group` membuka `/master/attendance-group/:id`
(`features/master/attendance-group/attendance-group-detail/`). Halaman ini menggabungkan **edit group**
(form `Code`/`Name`/`Status`/`Note`, sebelumnya tombol `Edit` di halaman list) dan pengelolaan user
**group** dengan relasi `user.attendanceGroupId = attendance_group.id` (bukan `attendance_group_member`,
yang tetap punya halamannya sendiri). `0`/`NULL` = belum punya group; satu user hanya di satu group.

| Aksi UI | Endpoint |
|---|---|
| Info group (code, name, status, user, schedule, note) | `GET /attendance-group/:id` |
| **Edit group** (tombol `Edit` di header → modal `#groupEditModal`) | `PUT /attendance-group/:id` |
| Daftar user group (search `keyword`) | `GET /attendance-group/:id/users` |
| Pilihan "Add User" (user internal yang belum di group ini) | `GET /attendance-group/:id/users/available` |
| Tambah/pindah user (bulk, checkbox + `Add Selected`) | `POST /attendance-group/:id/users` body `{ userIds }` |
| Keluarkan user dari group (bulk, checkbox + `Remove Selected (N)`) | `DELETE /attendance-group/:id/users/:userId` (dipanggil paralel via `forkJoin`) |

- Method service: `getGroup`, `updateGroup`, `listGroupUsers`, `listAssignableUsers`, `assignGroupUsers`,
  `removeGroupUser` (`AttendanceMasterService`).
- Halaman list `/master/attendance-group` punya **Add Group** (modal create), tombol **Edit** per baris
  (modal edit, `openEdit(row)` → `PUT /attendance-group/:id`), `Detail`, dan `Delete`.
  Edit group juga tersedia di halaman detail (`openEditForm()` → modal `#groupEditModal`,
  `saveGroup(NgForm)`, state `modalRef`/`savingGroup`/`modalErrorMessage`).
- UX: dua kolom — kiri **User In This Group** (tabel + search server-side + **checkbox per baris**,
  `Select all shown`, counter `N selected`, `Remove Selected (N)`), kanan **Add User** (search di browser,
  checkbox, `Select all shown`, counter `N selected`, `Add Selected (N)`). Kedua panel memakai konsep
  seleksi yang sama; tidak ada lagi tombol `Remove` per baris.
- Remove massal: `removeSelectedMembers()` memetakan `removeGroupUser()` per `userId` dengan
  `catchError(() => of(false))` lalu `forkJoin`, jadi satu user gagal tidak membatalkan yang lain —
  jumlah berhasil/gagal dilaporkan di `successMessage`/`errorMessage`. State: `selectedMemberIds: string[]`,
  `removingMembers`, getter `selectedMemberCount`/`allVisibleMembersSelected`.
- `user.id` bertipe **varchar** (`USR-XXXXXXXX`) → semua `userId` di TS diperlakukan sebagai
  **string** (`selectedUserIds: string[]`), jangan `Number()`.
- Kolom tabel group berubah dari `Member` menjadi **`User`** (menampilkan `userCount`).


### Global Setting (edit-only)

1 halaman UI + 1 modul backend (`modules/global-setting`). Service:
`GlobalSettingService` (`core/services/global-setting.service.ts`).

| Page | Prefix API | Tabel | Endpoint |
|---|---|---|---|
| `/master/global-setting` | `/global-setting` | `global_setting` (id 7000–7999) | `GET /` (`keyword`), `GET /:id`, `PUT /:id` |

- **Tidak ada `POST`/`DELETE`** — halaman hanya punya tombol `Edit` per baris (tanpa `Add Reason`
  dan tanpa `Delete`), sesuai permintaan produk: data existing hanya boleh diubah.
- Form edit: `Setting` (read-only, `name` adalah kunci konfigurasi), `Value*` (max 50),
  `Note` (max 500). Payload `PUT` hanya `{ value, note }`; backend menolak `name` berbeda
  dengan `400 Field name is read-only`.
- Daftar memuat `Start Hour`, `Close Hour`, `attCutoffStartDay/EndDay`,
  `attRemindCheckIn/OutMinutes`, `attCorrectionMaxBackDays`, `leaveAnnualQuota`.
- Baris `global_setting` di luar blok 7000–7999 (mis. id 10 `digit`) tidak muncul di halaman ini —
  itu dikelola `/api/master/global-setting` (generic master di aplikasi `ng18`).

### User Internal (list + detail)

Read-only screen untuk tabel `user` dengan `userTypeId = 1`.
Service: `UserService` (`core/services/user.service.ts`). `AttendanceMasterService.listInternalUsers()`
mendelegasikan ke service ini supaya query user hanya didefinisikan sekali.

| Page | Endpoint | Keterangan |
|---|---|---|
| `/master/user` | `GET /user?userTypeId=1` + `status` + `keyword` | filter `keyword` mencakup id/email/firstName/lastName/phone/mobile |
| `/master/user/:id` | `GET /user/:id` | profil + `clientName` (404 bila `presence = 0`) |
| `/master/user/:id` | `GET /master/user-auth-level` | lookup nama level; **tanpa** filter status agar level lama tetap tampil |
| `/master/user/:id` | `GET /user/:id/attendance` | riwayat absensi, backend membatasi 60 baris |
| `/master/user/:id` | `GET /attendance-group-member?userId=:id` | group attendance yang diikuti + approver |

Catatan:
- Tabel `/master/user` menampilkan kolom **Attendance Group** (code + nama group) dari
  `attendanceGroupCode`/`attendanceGroupName`; `-` bila user belum punya group
  (`attendanceGroupId = 0`) atau group-nya sudah soft-deleted. User detail tetap menampilkan
  auth level (lookup `/master/user-auth-level`).
- Respons `GET /user` menyertakan hash `password` (query `u.*`); **jangan pernah dirender**.
- Detail memakai `route.paramMap.subscribe` (bukan snapshot) agar tetap reaktif bila `:id` berubah.
- Format tanggal ditampilkan lewat helper `formatDate()` / `formatDateTime()` di component
  (string MySQL `YYYY-MM-DD HH:mm:ss`), bukan `DatePipe`, agar tidak bergantung parsing browser.
- Belum ada form create/update/delete user di `absen-admin` (di luar scope permintaan).

`AuthService` menangani JWT:
- Key localStorage: `8tt_auth_token` & `8tt_auth_user` (migrasi otomatis dari `tt_auth_*`).
- `bootstrapSession()` dipanggil `AppComponent.ngOnInit` → session bertahan saat refresh.
- Helper access right: **tidak ada** — `hasPermission`, `getAccessRights`, `decodeToken`,
  `hasModuleAccess`, dan interface `AccessRight` sudah dihapus dari `AuthService`.

---

## Aturan Wajib `back()` (tidak boleh diulang)

> 🚫 **Semua `back()` di seluruh komponen `absen-admin` WAJIB memakai `history.back()`.**
> Tidak ada pengecualian: halaman list, halaman detail, halaman riwayat/history, maupun halaman
> master. Bentuk method harus **persis** seperti ini (referensi:
> `features/leave/request/leave-request-detail/leave-request-detail.component.ts`):

```ts
back(): void {
  history.back();
}
```

- ❌ **DILARANG** `this.router.navigate([...])` / `this.router.navigateByUrl([...])` di dalam `back()`.
  Contoh pelanggaran lama (sudah diperbaiki 16 Des 2026):
  `features/master/attendance-group/attendance-group-detail/` memakai
  `this.router.navigate(['/master/attendance-group'])`.
- ❌ Jangan mengganti nama `back()` menjadi `goBack()` / `backToList()`; template memanggil
  `(click)="back()"`.
- ❌ Jangan injeksi `Router` hanya untuk keperluan `back()` — `Router` boleh di-`inject` hanya bila
  dipakai navigasi lain (mis. `openDetail()`, `openHistory()`), seperti di
  `leave-request.component.ts` dan `history-leave-request.component.ts`.
- ✅ Label tombol tetap bebas (mis. `Back`, `Back to Leave Request`, `Back to Group List`), yang
  wajib hanya implementasi method-nya.
- ✅ Label yang menyebut tujuan (mis. "Back to Leave Request") tetap boleh walau `history.back()`
  mengikuti riwayat browser — halaman-halaman ini selalu dibuka dari halaman induknya.
- 🔍 Cek cepat sebelum selesai: `Select-String -Path src/app/features/**/*.ts -Pattern 'back\(\)'`
  lalu pastikan tidak ada `router.navigate` di dalam method tersebut.

---

## Konvensi (mengikuti `ng18`)

1. Standalone components; `imports: [...]` eksplisit.
2. DI pakai `inject()`.
3. **Template-Driven Form** (`FormsModule` + `NgForm`), bukan Reactive Form.
4. HTTP wajib `<any>` (`this.http.get<any>(...)`); tidak membuat interface response API.
5. Back selalu `history.back()` — lihat **Aturan Wajib `back()`** di atas (wajib, tanpa pengecualian).
6. State flag standar: `loading`, `saving`, `errorMessage`, `rows`, `filter`, `formModel`.
7. Naming: `load()`, `resetFilter()`, `trackById()`, dsb.
8. **Tanpa guard access right**: tidak ada `canAccessPage` di TS maupun `@if (!canAccessPage)` di
   template. Proteksi halaman cukup lewat `authGuard` (token).
9. Error handling: `error?.error?.message || 'fallback'` (envelope backend `{ data, message }`).
10. Komentar kode: bahasa Indonesia. **Teks UI (label, tombol, placeholder, pesan error/warning,
    `confirm()`, empty state) dan pesan validasi backend yang tampil di alert: bahasa Inggris** —
    seluruh screen `absen-admin` sudah diseragamkan ke Inggris.
11. **Form create/edit master data memakai modal ng-bootstrap** (`NgbModal` +
    `<ng-template #...Modal let-modal>`, `backdrop: 'static'`, `keyboard: false`, `centered: true`,
    `size: 'lg'`) untuk semua halaman master (`holiday`, `global-setting`, `attendance-group`,
    `attendance-group-member`, `attendance-group-schedule`, `attendance-period`, `attendance-reason`);
    tidak ada form inline di atas tabel. Simpan `NgbModalRef`, tutup lewat `modalRef.close()` (sukses)
    / `modal.dismiss()` (batal), dan tangani `modalRef.result` reject agar tidak jadi unhandled rejection.
    Tombol Hapus memakai `confirm()`.
12. Jangan memakai global JS di template (mis. `Number(x)`); buat helper di component
    (`isActive()`, `requiresNote()`, dst) karena template hanya melihat member component.

---

## Menambah Halaman Baru

1. Buat folder `src/app/features/<fitur>/<halaman>/` berisi `.component.ts/html/css`.
2. Daftarkan di `app.routes.ts` di dalam children `AdminLayoutComponent` (sebelum `path: '**'`).
3. Tambah entry menu di `admin-layout.component.ts` berisi `path`, `label`, `icon` — **tanpa**
   `moduleId`. Gunakan `moduleMenus` untuk halaman operasional, atau `masterMenus` untuk master data
   (menu master dirender pada section sidebar **MASTER DATA**).
4. Jangan menambahkan guard access right: menu langsung dirender dari array menu.
5. Tombol Back memakai `back()` → **`history.back()`** (lihat **Aturan Wajib `back()`** di atas).
6. Verifikasi: `npm run build` (harus lolos tanpa error TS/template & budget).

---

## Catatan / Batasan

- **Leave Request** (`/leave/request`) sengaja diletakkan di grup **MENU** (`moduleMenus`), **bukan**
  `masterMenus`, karena merupakan halaman operasional — bukan master data. Jika halaman ini
  dipindah lagi, ubah `admin-layout.component.ts` + `app.routes.ts` + dokumen ini sekaligus.
- **Access right sengaja tidak dipakai** (dihapus 10 Des 2026): `AccessRight`, `decodeToken`,
  `getAccessRights`, `hasModuleAccess`, `hasPermission`, `moduleId` pada menu, dan `canAccessPage`
  sudah tidak ada di kode. Siapa pun yang login bisa membuka semua halaman attendance.
- **Master data attendance** (`attendance_group`, `attendance_group_member`,
  `attendance_group_schedule`, `attendance_period`, `attendance_reason`) sudah lengkap:
  5 modul backend + 5 halaman UI (`features/master/*`) + menu grup **MASTER DATA** di sidebar.
  Form create/update ditampilkan di **modal ng-bootstrap** (`NgbModal`), delete `confirm()`.
  (Holiday — `holiday` — juga memakai modal ng-bootstrap, lihat seksi **Holiday (`/holiday`)**.)
  Progres & sisa pekerjaan opsional ada di `AGENT/todolist.md`.
- **Global Setting** (`global_setting` id 7000–7999) adalah halaman **edit-only**: backend hanya
  `GET` + `PUT`, UI tanpa tombol Add/Delete, dan field `name` sengaja read-only.
- Belum ada pagination/limit di list master (`attendance_group_member` bisa panjang bila user banyak);
  data diambil seluruhnya lalu difilter di server berdasarkan query yang tersedia.
- Belum ada unit test (project baru; `ng test` masih kosong).
- Notifikasi sukses/gagal masih memakai `alert()`/`confirm()` (belum ada toast standar).
- Sidebar sengaja tidak memuat search global, badge notifikasi, dan modal profil yang ada di
  `ng18` — tujuannya menjaga aplikasi tetap ringan tanpa dependency tambahan.
- `styles.css` masih membawa beberapa style khusus `ng18` (mis. `.rich-content-modal-dialog`,
  `.table-report`) yang belum terpakai di sini; aman, bisa dibersihkan bila perlu.
