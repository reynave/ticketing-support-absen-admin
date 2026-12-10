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
- ✅ Master Data Attendance (5 halaman, masing-masing 1 tabel):
  - Attendance Group (`/master/attendance-group`) + detail group (`/master/attendance-group/:id`)
    untuk **tambah/hapus user** group (`user.attendanceGroupId = attendance_group.id`)
  - Group Member (`/master/attendance-group-member`)
  - Group Schedule (`/master/attendance-group-schedule`)
  - Attendance Period (`/master/attendance-period`)
  - Attendance Reason (`/master/attendance-reason`)
- ✅ Global Setting (`/master/global-setting`) — baris `global_setting` id 7000–7999, **edit-only**
  (tanpa tombol Add/Delete; backend hanya menyediakan `GET` + `PUT`)
- ✅ Leave Request (`/leave/request`) — daftar pengajuan cuti/izin dari tabel **`leave_request`**
  + halaman detail `/leave/request/:id` (`leave-request-detail/`) berisi rincian hari dan tombol
  **Approve** / **Reject** untuk pengajuan **pending**. Menu di grup **MENU** (operasional),
  **bukan** MASTER DATA.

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
| rxjs | ~7.8.0 | Observable, BehaviorSubject |
| zone.js | ~0.14.10 | Change detection (BUKAN zoneless) |
| Testing | Karma + Jasmine | `ng test` |

> ⚠️ **Tidak memakai** `@ng-bootstrap/ng-bootstrap` dan `socket.io-client`.
> Keduanya **tidak** ada di `package.json` `absen-admin`. Komponen attendance hanya butuh
> `CommonModule` + `FormsModule`; filter tanggal memakai `<input type="date">` native.
> Jangan menambahkan modal/datepicker ng-bootstrap sebelum dependency-nya dipasang
> (`npm i @ng-bootstrap/ng-bootstrap@^17 @popperjs/core`).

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
    │   ├── guards/auth.guard.ts   # functional guard: cek token login saja
    │   └── interceptors/auth.interceptor.ts  # Bearer token (copy ng18)
    ├── features/
    │   ├── auth/login/            # login.component.{ts,html,css} (copy ng18, redirect diubah)
    │   ├── attendance/            # attendance-list / attendance-summary / attendance-dashboard
    │   │                          #   (copy ng18 apa adanya)
    │   ├── master/                # 6 halaman master (baru, 1 folder per tabel; 5 attendance + global setting):
    │   │   ├── attendance-group/
    │   │   │   └── attendance-group-detail/ # detail group: form EDIT + tambah/hapus user (`user.attendanceGroupId`)
    │   │   ├── attendance-group-member/
    │   │   ├── attendance-group-schedule/
    │   │   ├── attendance-period/
    │   │   ├── attendance-reason/
    │   │   └── global-setting/    # edit-only: `global_setting` id 7000-7999
    │   ├── leave/                 # halaman operasional cuti (menu grup MENU, BUKAN master data):
    │   │   └── request/           # list `leave_request` + `leave-request-detail/` (detail + Approve/Reject)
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
| `/leave/request` | `LeaveRequestComponent` | daftar `leave_request`; menu grup **MENU** (operasional) |
| `/leave/request/:id` | `LeaveRequestDetailComponent` | detail pengajuan + `leave_request_day`; tombol **Approve** / **Reject** hanya untuk status pending |
| `/master/attendance-group` | `AttendanceGroupComponent` | master `attendance_group` |
| `/master/attendance-group/:id` | `AttendanceGroupDetailComponent` | detail group: form edit group + tambah/hapus user group (`user.attendanceGroupId`) |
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
| Leave Request | `GET /leave-request`, `GET /leave-request/:id`, `GET /leave-request/leave-types` |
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
- Form create/update ditampilkan **inline di atas tabel** (bukan modal) karena project tidak
  memakai `@ng-bootstrap/ng-bootstrap`; delete memakai `confirm()`.

Detail kontrak (field, filter, aturan 400/409) ada di `server/AI-AGENT/agent-server.md`
bagian **"Attendance Master"**. Progres pengerjaan: **`AGENT/todolist.md`**.

> ⚠️ Tabel `attendance_*` versi baru **belum punya kolom `presence`** di dump `master-table.sql`;
> jalankan `server/AI-AGENT/migration-attendance-master.sql` dulu sebelum memakai halaman di atas.

### Leave Request (`/leave/request`)

Halaman **operasional** (menu grup **MENU**, bukan MASTER DATA) untuk melihat pengajuan cuti/izin
dari tabel **`leave_request`**. Service: `LeaveRequestService`
(`core/services/leave-request.service.ts`).

| Page | Prefix API | Tabel | Endpoint |
|---|---|---|---|
| `/leave/request` | `/leave-request` | `leave_request` + `leave_request_day` | `GET /` (filter), `GET /leave-types`, `GET /:id` |
| `/leave/request/:id` | `/leave-request` | idem | `GET /:id`, `PUT /:id/approve`, `PUT /:id/reject` |

- **Tanpa** create/update/delete pengajuan: backend hanya menyediakan `GET` + dua aksi keputusan
  (`PUT` approve/reject). Tidak ada form Add/Edit di halaman list.
- Filter (server-side): `status` (1 pending, 2 approved, 3 rejected, 4 cancelled),
  `leaveTypeId` (dropdown dari `GET /leave-request/leave-types`), `dateFrom`/`dateTo`
  (**overlap**: pengajuan yang periodenya bersinggungan dengan rentang ikut tampil), `keyword`
  (employee / leave type / reason).
- Tombol **Detail** per baris bernavigasi ke route terpisah `/leave/request/:id` (bukan panel
  inline): `openDetail(row)` → `router.navigate(['/leave/request', row.id])`.
- State list: `rows`, `leaveTypes`, `loading`, `errorMessage`, `filter`. Helper tampilan:
  `statusLabel()`, `statusBadgeClass()`, `displayName()`, `initials()`, `formatDate()`,
  `formatDateTime()`, `formatDays()`.
- Attachment hanya dirender sebagai link bila nilainya URL absolut (`http(s)://` atau `/<path>`);
  selain itu ditampilkan sebagai teks biasa (hindari link `javascript:`).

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
- **Back to Leave Request** → `router.navigate(['/leave/request'])`; `Refresh` memuat ulang detail.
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
| **Edit group** (tombol `Edit` di header → form inline) | `PUT /attendance-group/:id` |
| Daftar user group (search `keyword`) | `GET /attendance-group/:id/users` |
| Pilihan "Add User" (user internal yang belum di group ini) | `GET /attendance-group/:id/users/available` |
| Tambah/pindah user (bulk, checkbox + `Add Selected`) | `POST /attendance-group/:id/users` body `{ userIds }` |
| Keluarkan user dari group (bulk, checkbox + `Remove Selected (N)`) | `DELETE /attendance-group/:id/users/:userId` (dipanggil paralel via `forkJoin`) |

- Method service: `getGroup`, `updateGroup`, `listGroupUsers`, `listAssignableUsers`, `assignGroupUsers`,
  `removeGroupUser` (`AttendanceMasterService`).
- Halaman list `/master/attendance-group` **hanya** punya form **Add Group** (create) + `Detail` + `Delete`;
  edit dilakukan di halaman detail (`openEditForm()`, `saveGroup(NgForm)`, state `formOpen`/`savingGroup`).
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

## Konvensi (mengikuti `ng18`)

1. Standalone components; `imports: [...]` eksplisit.
2. DI pakai `inject()`.
3. **Template-Driven Form** (`FormsModule` + `NgForm`), bukan Reactive Form.
4. HTTP wajib `<any>` (`this.http.get<any>(...)`); tidak membuat interface response API.
5. Back selalu `history.back()`.
6. State flag standar: `loading`, `saving`, `errorMessage`, `rows`, `filter`, `formModel`.
7. Naming: `load()`, `resetFilter()`, `trackById()`, dsb.
8. **Tanpa guard access right**: tidak ada `canAccessPage` di TS maupun `@if (!canAccessPage)` di
   template. Proteksi halaman cukup lewat `authGuard` (token).
9. Error handling: `error?.error?.message || 'fallback'` (envelope backend `{ data, message }`).
10. Komentar kode: bahasa Indonesia. **Teks UI (label, tombol, placeholder, pesan error/warning,
    `confirm()`, empty state) dan pesan validasi backend yang tampil di alert: bahasa Inggris** —
    seluruh screen `absen-admin` sudah diseragamkan ke Inggris.
11. **Form master data inline** di atas tabel (`@if (formOpen)` + `#form="ngForm"`), bukan modal —
    project tidak punya `@ng-bootstrap/ng-bootstrap`. Tombol Hapus memakai `confirm()`.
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
5. Verifikasi: `npm run build` (harus lolos tanpa error TS/template & budget).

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
  Form create/update ditampilkan inline di atas tabel (tanpa modal/ng-bootstrap), delete `confirm()`.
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
