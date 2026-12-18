# Quest — Requirement Attendance (`absen-admin`)

> Sumber: 11 poin requirement dari user (ditulis apa adanya di bagian **Requirement asli**).
> Audit: **16 Desember 2026** — membandingkan requirement dengan kondisi kode saat ini
> (`server/` + `frontEnd/absen-admin/` + `frontEnd/absen/`) dan skema DB (`server/AI-AGENT/master-table.sql`).
> Dokumen ini **hanya pemetaan "sudah / sebagian / belum"** untuk dianalisa — belum ada pekerjaan baru.
>
> Legenda: ✅ Selesai · 🟡 Sebagian (pondasi/master ada, alur + UI belum) · ⬜ Belum.
>
> **Update 16 Desember 2026**: modul backend `modules/holiday` + halaman `/holiday` sudah
> dibuat (lihat `todolist.md` bagian **8f**) — poin 10 tinggal pemakaian di perhitungan hari kerja.
>
> **Update 16 Desember 2026 (2)**: modul backend `modules/attendance-warning` + halaman
> admin `/attendance/warning` sudah dibuat (lihat `todolist.md` bagian **8h**) — poin 4
> tinggal **pengirim warning dari app mobile / scheduler** (menyusul) dan popup di `frontEnd/absen`.
>
> **Update 18 Desember 2026**: audit ulang poin 11 — ditambahkan `GET /api/leave-request/quota-summary`
> (`user.annualLeave` − `SUM(leave_request_day)` `archived = 0`) dan kartu **Annual Leave Balance**
> di `frontEnd/absen` (`/leave` & `/historyLeave`) kini memakai endpoint tersebut (sama dengan
> riwayat cuti). **Poin 11 belum selesai**: masih ada 5 kekurangan di bagian **Belum ada**
> (cancel+refund, UI saldo/ledger admin, carry over/hangus otomatis, `deductLeave`, upload
> attachment + backfill).

## Requirement asli

1. jam kantor ada setting 8.30 sd 5.30pm, jam puasa bisa beda
2. master absen group, setting jam disini
3. dispensasi telat s.d 9am, pulang jam 6pm, check wajib 8hour+ 1hour (9hour)
4. warning checkin jika lupa / telat,
5. hadir tapi telat bisa kasih info, (popup message)
6. jika lewat , message karena apa alesannya (master data dan other input ),
7. form ijin tidak hadir, asalan apa, tgl breapa.
8. untuk data absen 25 bulan lalu s/d 24 bulan berjalan.
9. request lupa check out, check in ,
10. master data hari libur , cuti bersama, scadule kerja ,
11. pengajuan cuti dan saldo cuti,

## Ringkasan Status

| # | Requirement | Status | Backend (`server/`) | Admin UI (`absen-admin`) | Kekurangan utama |
|---|---|---|---|---|---|
| 1 | Jam kantor 08.30–17.30 + jam puasa beda | 🟡 | `global_setting` 7001/7002 ada (08.30 / 17.30) | `/master/global-setting` (edit-only) ✅ | Belum ada setting **jam puasa**; nilai 7001/7002 **belum dibaca** kode attendance (masih hard-code 08:15 / 17:00) |
| 2 | Master absen group + setting jam | ✅ | CRUD `attendance_group`, `attendance_group_schedule` (jam lengkap), assign user | `/master/attendance-group`, `/master/attendance-group/:id`, `/master/attendance-group-schedule` | Schedule belum dipakai saat check-in / hitung telat |
| 3 | Dispensasi telat ≤ 09:00, pulang 18:00, wajib 9 jam | 🟡 | Kolom schedule sudah default persis: `graceUntilTime 09:00`, `latestEndTime 18:00`, `requiredMinutes 540`, `breakMinutes 60`; kolom `attendance.lateMinutes/earlyOutMinutes/workMinutes` ada | Master schedule bisa diedit | Mesin hitung belum ada: `attendance.service.js` masih hard-code telat 08:15 & pulang 17:00; `lateMinutes` selalu 0 |
| 4 | Warning check-in lupa / telat | 🟡 | Tabel `attendance_warning` ada di DB; `global_setting` 7005/7006 ada; **modul `/api/attendance-warning` ✅** (list/summary/detail/create/mark-read) | **`/attendance/warning` ✅ (baru, read-only)** | Pengirim warning (app mobile / scheduler) belum ada; 7005/7006 belum dibaca service; popup di `frontEnd/absen` belum ada |
| 5 | Hadir tapi telat kasih info (popup) | ⬜ | — (baru flag `isLate` internal dashboard) | — | Tidak ada perhitungan telat per schedule, tidak ada popup di absen app |
| 6 | Alasan kalau lewat (master + other input) | 🟡 | Master `attendance_reason` (14 alasan, `requireNote`) ✅; tabel `attendance_explanation` ada di DB | `/master/attendance-reason` (CRUD) ✅ | Belum ada modul/endpoint/UI input & review alasan (`attendance_explanation` belum tersentuh) |
| 7 | Form ijin tidak hadir (alasan + tanggal) | 🟡 | Tabel `leave_request`, `leave_request_day`, `leave_type` (ada tipe `PERMIT`) ✅; endpoint hanya list/detail/approve/reject | `/leave/request` (pending), `/leave/request/history`, `/leave/request/:id` (approve/reject) ✅ | Belum ada **form pengajuan** (`POST /leave-request`) & cancel, baik di admin maupun absen app |
| 8 | Data absen 25 bulan lalu s/d 24 bulan berjalan | 🟡 | `global_setting` 7003 `attCutoffStartDay=25`, 7004 `attCutoffEndDay=24` ada; master `attendance_period` (startDate/endDate/isClosed) ✅ | `/master/attendance-period` ✅ | Rekap masih pakai **bulan kalender** (tgl 1–akhir bulan) & `monthOptions` hanya 3 bulan; cutoff 25–24 / periode belum dipakai |
| 9 | Request lupa check-out / check-in | ⬜ | Tabel `attendance_correction` ada di DB; `global_setting` 7007 `attCorrectionMaxBackDays=7` ada | Dashboard hanya info "Missing check-out" (read-only) | Belum ada modul/endpoint/UI pengajuan & approval koreksi |
| 10 | Master hari libur, cuti bersama, schedule kerja | 🟡 | Tabel `holiday` (`dayType` 1–4, `deductLeave`) + 2 baris seed ✅; **modul CRUD `/api/holiday` ✅**; schedule kerja = `attendance_group_schedule` ✅ | `/master/attendance-group-schedule` ✅, **`/holiday` ✅ (baru)** | Rekap belum memperhitungkan hari libur (hanya Senin–Jumat) dan `deductLeave` belum dipakai |
| 11 | Pengajuan cuti & saldo cuti | 🟡 | **`POST /api/leave-request` ✅** (hari kerja efektif + validasi notice/attachment/half-day/overlap/saldo) + **`GET /api/leave-balance` ✅** (`modules/leave-balance`, fallback 7008) + **`GET /api/leave-request/quota-summary` ✅** (`user.annualLeave` − `SUM(leave_request_day)` `archived = 0`) + approve memotong `leave_balance_ledger` (`entryType = 2`) ✅ | Approve/Reject di detail ✅; **form pengajuan + saldo cuti di `frontEnd/absen` (`/leave`) ✅ + riwayat cuti karyawan (`/historyLeave`, tab Leave) ✅ (baru)** — kartu saldo di keduanya kini memakai `quota-summary` | Belum ada: cancel/refund (`status 4` / `entryType 6`), halaman saldo & riwayat ledger di admin, carry over/expired otomatis, `deductLeave` cuti bersama, upload file attachment, backfill ledger; kartu (`quota-summary`) belum sama dengan validasi saldo backend (`leave-balance`) |

### Pondasi yang sudah tersedia (siap dipakai untuk item yang belum)

- **Global Setting** (`server/modules/global-setting/`, halaman `/master/global-setting`): blok 7000–7999,
  edit-only (`GET`/`PUT`, tanpa `POST`/`DELETE`). Baris yang sudah ada: `7001 Start Hour 08.30`,
  `7002 Close Hour 17.30`, `7003 attCutoffStartDay 25`, `7004 attCutoffEndDay 24`,
  `7005 attRemindCheckInMinutes 15`, `7006 attRemindCheckOutMinutes 0`,
  `7007 attCorrectionMaxBackDays 7`, `7008 leaveAnnualQuota 12`.
  ⚠️ Baru **7008** yang dibaca service (`leave-balance.service` → fallback jatah cuti tahunan);
  nilai 7001–7007 belum dibaca service — masih data.
- **Master attendance**: `attendance_group`, `attendance_group_member`, `attendance_group_schedule`,
  `attendance_period`, `attendance_reason` — CRUD penuh + soft delete `presence = 0`,
  semua halaman admin tersedia (menu grup **MASTER DATA**).
- **Tabel DB yang sudah ada tapi belum punya modul**: `attendance_correction`,
  `attendance_explanation`
  (`holiday` sudah punya modul + halaman `/holiday` ✅; `attendance_warning` sudah punya
  modul `/api/attendance-warning` + halaman `/attendance/warning` ✅ — read-only, input dari mobile menyusul;
  `leave_balance_ledger` sudah punya modul `/api/leave-balance` ✅ — baca saldo, ditulis saat approve `leave-request`).
- **Kolom `attendance` yang sudah ada tapi belum diisi service**: `groupId`, `scheduleId`,
  `lateMinutes`, `earlyOutMinutes`, `workMinutes`, `source` (1=check in sendiri, 2=koreksi disetujui,
  3=input admin) — `checkIn`/`checkOut` saat ini insert/update tanpa mengisi kolom-kolom ini.
- **Endpoint attendance yang ada** (`/api/attendance`): `GET /` (list), `GET /summary` (dashboard harian live),
  `GET /dashboard` (rekap bulanan), `GET /status`, `GET /my`, `POST /check-in`, `PUT /check-out`.
  ⚠️ Nama route tertukar dari intuisi (`summary` = harian, `dashboard` = bulanan).
- **Absen app karyawan** (`frontEnd/absen`): hanya halaman attendance (check-in/out + jam),
  history, profile. Belum ada popup telat, form alasan, koreksi, maupun cuti.

---

## Rincian per poin

### 1. Jam kantor 08.30–17.30, jam puasa bisa beda — 🟡 Sebagian

**Sudah ada**
- `global_setting` id 7001 `Start Hour = 08.30` dan 7002 `Close Hour = 17.30` (bisa diedit di
  `/master/global-setting`, backend `GET/PUT /api/global-setting`).
- Form edit `Value`/`Note` di halaman Global Setting (maks 50 / 500 karakter).

**Belum ada**
- Baris/field khusus **jam puasa** (Ramadan) — tidak ada baris `global_setting` untuk itu
  (pencarian `puasa|ramadan|fasting` → nol hasil di kode).
- Nilai 7001/7002 **belum dipakai** `attendance.service.js`; ambang telat & pulang masih konstanta
  hard-code: `LATE_THRESHOLD = '08:15:00'`, `END_HOURS = '17:00:00'` (baris 3–4).
- Belum ada aturan tanggal periode puasa (rentang awal–akhir Ramadan) atau flag "mode puasa".

**Perlu diputuskan**: jam puasa disimpan sebagai baris `global_setting` baru (mis. 7009/7010) atau
menempel di `attendance_group_schedule` (override per rentang tanggal). Catatan: modul
`global-setting` saat ini **tidak punya `POST`** (tidak bisa menambah baris dari UI).

### 2. Master absen group, setting jam disini — ✅ Selesai (untuk master)

**Sudah ada**
- Halaman: `/master/attendance-group` (list/create/delete), `/master/attendance-group/:id`
  (detail + edit group + assign user via `user.attendanceGroupId`),
  `/master/attendance-group-member`, `/master/attendance-group-schedule`, `/master/attendance-period`,
  `/master/attendance-reason`.
- Schedule group memuat: `workDays` (ISO 1–7, dinormalkan), `startTime`, `endTime`, `graceUntilTime`,
  `latestEndTime`, `requiredMinutes`, `breakMinutes`, `validFrom`, `validTo`, `status`.
- Backend: `server/modules/attendance-group*`, `attendance-group-schedule`, `attendance-period`,
  `attendance-reason` (CRUD + soft delete; guard `409` untuk hapus group yang masih dipakai user/member).

**Belum ada**
- Schedule **belum dihubungkan** ke proses check-in / perhitungan (lihat poin 3).

### 3. Dispensasi telat s.d 9am, pulang 18:00, wajib 8 jam + 1 jam = 9 jam — 🟡 Sebagian

**Sudah ada (master)**
- Default kolom `attendance_group_schedule` **sudah persis** dengan requirement:
  `startTime 08:30:00`, `graceUntilTime 09:00:00`, `endTime 17:30:00`, `latestEndTime 18:00:00`,
  `requiredMinutes 540`, `breakMinutes 60` (60 + 540 = 600 menit = rentang 10 jam, kerja bersih 9 jam).
- Kolom `attendance.lateMinutes`, `earlyOutMinutes`, `workMinutes` sudah ada di DB.

**Belum ada (logika)**
- `attendance.service.js` belum membaca `attendance_group_schedule` / `global_setting` sama sekali:
  telat masih dihitung `inTime > '08:15:00'` dan pulang cepat `outTime < '17:00:00'` (hard-code).
- Tidak ada penerapan `graceUntilTime` (dispensasi s.d 09:00 dianggap tidak telat).
- `checkIn()`/`checkOut()` tidak mengisi `lateMinutes`, `earlyOutMinutes`, `workMinutes`, `groupId`,
  `scheduleId` (semua tetap 0 / NULL).
- Tidak ada validasi "wajib 9 jam" (warning bila kurang jam) — lihat poin 4.

### 4. Warning check-in jika lupa / telat — 🟡 Sebagian

**Sudah ada (infrastruktur)**
- Tabel `attendance_warning` di DB: `warningType` (1=belum check in, 2=telat, 3=belum check out,
  4=jam kerja kurang), `message`, `isRead`, `createdDate`, `readDate`, unik per
  `(userId, workDate, warningType)`.
- Setting `7005 attRemindCheckInMinutes = 15`, `7006 attRemindCheckOutMinutes = 0`.
- ✅ **Modul CRUD `/api/attendance-warning`** (`server/modules/attendance-warning/`):
  `GET /` (list + filter `userId`, `workDateFrom`/`workDateTo`, `warningType`, `isRead`, `keyword`),
  `GET /summary`, `GET /:id`, `POST /` (create untuk app mobile/scheduler — duplikat `409`),
  `PUT /:id/read` (mark-read idempoten). **Tanpa `DELETE`** (tabel tanpa `presence`).
- ✅ **Halaman admin `/attendance/warning`** (`features/attendance/attendance-warning/`, menu
  grup **MENU**, icon `notification_important`): **read-only** — filter tanggal/tipe/status baca/
  search + 7 kartu KPI + tabel (Employee, Work Date, Warning Type, Message, Read, Created).
  Karena input berasal dari app mobile, halaman ini tidak punya form Add/Edit/Delete.

**Belum ada**
- Pengirim warning (app mobile / scheduler atau dihitung saat check-in/out) — **menyusul**.
- Setting `7005`/`7006` belum dibaca service mana pun.
- Popup / daftar warning di absen app (`frontEnd/absen`) dan pemanggilan `PUT /:id/read` dari sana.
- Saat `check-in` berhasil, response belum memuat info telat/peringatan apa pun.

### 5. Hadir tapi telat bisa kasih info (popup message) — ⬜ Belum

**Sudah ada**
- Dashboard admin (`GET /attendance/summary`) menghitung `lateArrivals` dan kolom `isLate`
  per karyawan hari ini (memakai ambang hard-code 08:15).

**Belum ada**
- Perhitungan telat memakai schedule group + dispensasi (poin 3).
- Pesan popup/notifikasi setelah check-in di absen app (`frontEnd/absen/src/app/features/attendance/`)
  — saat ini hanya jam berjalan dan `errorMessage`.
- Teks pesan/format info telat (menit telat) di response check-in.

### 6. Alasan kalau lewat (master data + other input) — 🟡 Sebagian

**Sudah ada**
- Master `attendance_reason` CRUD + halaman `/master/attendance-reason`; 14 baris seed
  (traffic jam, health, family emergency, `Other` dengan `requireNote = 1`, dll.);
  `sortOrder`, `status`, soft delete.
- Tabel `attendance_explanation` di DB: `attendanceId`, `userId`, `workDate`,
  `explainType` (1=telat check in, 2=pulang cepat/kurang jam), `minutes`, `reasonId`,
  `note` (keterangan bebas/"Other"), `reviewStatus` (1=dikirim, 2=diterima atasan, 3=ditolak),
  `reviewedBy`, `reviewedDate`, unik per `(attendanceId, explainType)`.

**Belum ada**
- Modul/endpoint `attendance-explanation` (kirim alasan, list, review terima/tolak).
- UI karyawan: form pilih alasan (`attendance_reason`) + input "Other" + `note` saat telat/pulang cepat.
- UI admin: daftar alasan masuk + aksi terima/tolak.
- Alur otomatis yang menautkan `attendanceId`/`minutes` dari record attendance.

### 7. Form ijin tidak hadir (alasan apa, tanggal berapa) — 🟡 Sebagian

**Sudah ada**
- Tabel `leave_type` (seed 5 tipe: `ANNUAL`, `SICK`, `PERMIT` = "Permission (Ijin)", `UNPAID`,
  `SPECIAL`) lengkap dengan `deductBalance`, `requireAttachment`, `allowHalfDay`, `minNoticeDays`.
- Tabel `leave_request`, `leave_request_day`; endpoint read-only + approve/reject:
  `GET /api/leave-request`, `GET /api/leave-request/:id`, `GET /api/leave-request/leave-types`,
  `PUT /api/leave-request/:id/approve`, `PUT /api/leave-request/:id/reject`.
- Halaman admin: `/leave/request` (pending), `/leave/request/history` (status 2/3/4),
  `/leave/request/:id` (detail + approve/reject).

**Belum ada**
- Form pengajuan (create) — **tidak ada `POST /api/leave-request`**; belum ada UI di admin
  maupun di absen app.
- Aksi **cancel** pengajuan (`status = 4`) — disebut juga di `todolist.md`.
- Validasi pengajuan: `minNoticeDays`, `requireAttachment`, kuota saldo (lihat poin 11),
  tanggal libur (poin 10).

### 8. Data absen 25 bulan lalu s/d 24 bulan berjalan — 🟡 Sebagian

**Sudah ada**
- Setting `7003 attCutoffStartDay = 25` dan `7004 attCutoffEndDay = 24` (bisa diedit di Global Setting).
- Master `attendance_period`: `periodCode` (YYYY-MM), `startDate`, `endDate`, `isClosed`,
  `closedBy`, `closedDate` + halaman `/master/attendance-period` (Close/Reopen).
- `GET /api/attendance` filter `workDateFrom`/`workDateTo` (bebas), `LIMIT 1000`;
  `GET /api/attendance/dashboard?month=YYYY-MM`.

**Belum ada**
- Rekap bulanan (`getAttendanceDashboard`) memakai **bulan kalender**:
  `start = new Date(y, m-1, 1)`, `end = akhir bulan / hari ini`, dan `monthOptions = recentMonths(3)`
  (hanya 3 bulan terakhir) → belum ada rentang **25 (bulan lalu) s/d 24 (bulan berjalan)**.
- Period master (`attendance_period`) belum dipakai untuk menentukan rentang laporan,
  mengunci data (`isClosed`), atau membatasi tanggal input/koreksi.
- Belum ada pembatasan data absen berdasarkan periode (mis. tidak bisa lihat/edit bulan tertutup).

### 9. Request lupa check-out / check-in — ⬜ Belum

**Sudah ada (infrastruktur)**
- Tabel `attendance_correction`: `workDate`, `attendanceId` (NULL bila belum ada baris),
  `correctionType` (1=check in, 2=check out, 3=keduanya), `requestedCheckIn`, `requestedCheckOut`,
  `reasonId`, `note`, `status` (1=pending, 2=disetujui, 3=ditolak, 4=dibatalkan),
  `requestDate`, `approvedBy`, `approvedDate`, `approvalNote`.
- Setting `7007 attCorrectionMaxBackDays = 7` (batas mundur pengajuan).
- Dashboard admin menampilkan daftar "Missing check-out" (7 hari terakhir) sebagai **info**.
- Kolom `attendance.source` = 2 sudah disiapkan untuk "koreksi disetujui".

**Belum ada**
- Modul/endpoint `attendance-correction` (create pengajuan, list, approve/reject/cancel);
  belum ada UI di absen app maupun admin (`todolist.md` juga menandai ini di luar scope).
- Saat koreksi disetujui: update `attendance` (`checkIn`/`checkOut`/timestamp, `source = 2`,
  `inputBy`/`updateBy`) belum ada.

### 10. Master data hari libur, cuti bersama, schedule kerja — 🟡 Sebagian

**Sudah ada**
- **Schedule kerja**: `attendance_group_schedule` (hari kerja `workDays` ISO 1–7, jam masuk/pulang,
  `validFrom`/`validTo`) + halaman `/master/attendance-group-schedule` ✅.
- Tabel `holiday` di DB: `holidayDate` (unique), `name`, `dayType` (1=libur nasional, 2=cuti bersama,
  3=libur perusahaan, 4=hari kerja khusus masuk di akhir pekan), `deductLeave`, `note`, `status`;
  seed 2 baris (Christmas 2026-12-25, New Year 2027-01-01).
- ✅ **Modul CRUD `holiday`** (`server/modules/holiday/`, prefix `/api/holiday`): list/detail/create/
  update/**hard delete** (tabel tanpa `presence`), filter `status`/`dayType`/`deductLeave`/`year`/
  `keyword`; tanggal duplikat → `409`.
- ✅ **Halaman admin `/holiday`** (`features/holiday/`, menu grup **MENU**, icon `celebration`):
  tabel + **form create/edit di modal ng-bootstrap** (`NgbModal`) + filter tahun/tipe/status/search.
- ✅ **Revisi 16 Des 2026**: create/edit di semua halaman master kini **modal ng-bootstrap** —
  `/master/global-setting` (edit-only), `/master/attendance-reason`, `/master/attendance-period`,
  `/master/attendance-group-schedule`, `/master/attendance-group-member`,
  `/master/attendance-group` (+ edit group di `/master/attendance-group/:id`).

**Belum ada**
- Pemakaian `holiday` di perhitungan: rekap menghitung hari kerja hanya `dow !== 0 && dow !== 6`
  (`workingDaysInRange`, `lastWorkingDays`) — libur nasional/cuti bersama belum dikecualikan,
  `dayType = 4` (hari kerja khusus di akhir pekan) belum dihitung masuk.
- `deductLeave` (cuti bersama memotong saldo) belum dipakai di mana pun.

### 11. Pengajuan cuti dan saldo cuti — 🟡 Sebagian

**Sudah ada**
- Tabel `leave_balance_ledger`: `userId`, `leaveTypeId`, `periodYear`, `entryDate`,
  `entryType` (1=jatah, 2=terpakai, 3=penyesuaian, 4=carry over, 5=hangus, 6=refund),
  `amount` decimal(6,1), `expireDate`, `requestId`, `note`.
- Setting `7008 leaveAnnualQuota = 12` (jatah cuti tahunan default) → dibaca
  `leave-balance.service` sebagai fallback jatah saat ledger belum punya baris kredit.
- `leave_type.deductBalance` (Annual = 1, lainnya 0), `allowHalfDay`, `requireAttachment`, `minNoticeDays`.
- Admin: list pending + history + detail + approve/reject (`leave_request`, `leave_request_day`
  dengan `totalDays` 0.5/1.5 dst.).
- **Baru**: `POST /api/leave-request` (`createLeaveRequest`) — `userId` dari token, `totalDays` +
  `leave_request_day` dihitung backend dari hari kerja efektif (Senin–Jumat kecuali `holiday`
  aktif; `dayType = 4` masuk), validasi `minNoticeDays`/`requireAttachment`/`allowHalfDay`/
  overlap `409`/saldo `400`, `halfDayDate` → `dayValue 0.5`.
- **Baru**: modul `leave-balance` (`GET /api/leave-balance?userId=&periodYear=`) — saldo per
  jenis cuti: `entitlement` (entryType 1/3/4/6, `expireDate` lewat tidak dihitung) − `used`
  (entryType 2) − `expired` (entryType 5); fallback jatah 7008.
- **Baru**: approve pengajuan `deductBalance = 1` memotong saldo — insert `leave_balance_ledger`
  (`entryType = 2`, `requestId`, `amount = totalDays`, `periodYear = YEAR(dateFrom)`) dalam
  transaksi yang sama; reject tidak menyentuh ledger. Saldo dicek ulang saat approve.
- **Baru**: layar karyawan di `frontEnd/absen` route `/leave` (`features/leave/leave-request/`)
  — saldo cuti, form pengajuan (jenis cuti, tanggal, half day, alasan, attachment link), daftar
  pengajuan milik user; dibuka dari tombol **Leave Request** di halaman Attendance.
- **Baru**: layar riwayat cuti karyawan route `/historyLeave` (`features/leave/history-leave/`,
  tab **Leave** di bottom nav) — filter status di client, kartu collapse dengan detail
  (`GET /leave-request/:id` lazy → rincian hari `days`).
- **Baru (18 Des 2026)**: `GET /api/leave-request/quota-summary` (`getLeaveQuotaSummary`) —
  jatah cuti user login (`req.user.id`): `user.annualLeave` − `SUM(leave_request_day.dayValue
  WHERE archived = 0)`, semua status pengajuan ikut dihitung. Kartu **Annual Leave Balance** di
  `/leave` dan `/historyLeave` sama-sama memakai endpoint ini (`LeaveRequestService.getQuotaSummary()`);
  method `getBalance()` di service `frontEnd/absen` sudah dihapus.

**Belum ada**
- Aksi **cancel** pengajuan (`status = 4`) + **refund** saldo (`entryType = 6`) — route
  `leave-request` hanya punya `GET`/`POST`/`PUT approve`/`PUT reject` (tanpa `/:id/cancel`);
  tampilan riwayat sudah mengenal status 4 tetapi belum ada aksi pembatalan.
- UI admin: halaman saldo cuti karyawan + riwayat ledger (`absen-admin` belum punya route/menu;
  backend juga belum punya endpoint daftar baris ledger — `leave-balance` hanya ringkasan saldo).
- Carry over / hangus otomatis (baris `entryType` 4/5 harus diinput manual; `expireDate` hanya
  diabaikan saat baca saldo; tidak ada job/scheduler atau endpoint tulis ledger selain approve).
- `holiday.deductLeave` (cuti bersama memotong saldo) belum dipakai — perhitungan cuti hanya
  membaca `holidayDate` + `dayType`; `deductLeave` baru dipakai CRUD/filter master `holiday`.
- Upload file attachment (masih berupa teks/URL max 500, tanpa multer di modul `leave-request` —
  `middlewares/upload.middleware.js` baru dipakai ticket/cases/change-requests) & backfill ledger
  untuk pengajuan approved lama (tidak ada script di `server/scripts/`).
- **Ketidaksamaan angka saldo**: kartu di `frontEnd/absen` menampilkan `quota-summary`
  (`user.annualLeave` − semua `leave_request_day`), sedangkan validasi `POST /leave-request`
  dan cek ulang saat approve memakai `leave-balance.service` (`leave_balance_ledger` + fallback
  7008) — sisa saldo di kartu bisa berbeda dari batas yang ditegakkan backend.

---

## Ringkasan "yang belum ada modul/endpoint" (kandidat backend baru)

| Prefix usulan | Tabel | Dipakai untuk poin |
|---|---|---|
| ✅ `/api/holiday` (sudah dibuat) | `holiday` | 10 |
| `/api/attendance-correction` | `attendance_correction` | 9 |
| `/api/attendance-explanation` | `attendance_explanation` | 6 |
| ✅ `/api/attendance-warning` (sudah dibuat) | `attendance_warning` | 4 |
| ✅ `/api/leave-balance` (sudah dibuat) | `leave_balance_ledger` | 11 |
| ✅ `POST /api/leave-request` (sudah dibuat) | `leave_request`, `leave_request_day` | 7, 11 |
| (tambah) `PUT /api/leave-request/:id/cancel` + refund saldo | `leave_request`, `leave_balance_ledger` | 7, 11 |
| (ubah) `modules/attendance` | baca `attendance_group_schedule` + `global_setting` | 1, 3, 5 |

## Temuan penting untuk dianalisa

1. **Data master sudah lengkap, mesin perhitungan belum.** Semua setting (7001–7008) dan kolom
   schedule (grace 09:00, latest end 18:00, required 540) sudah ada nilainya, tetapi belum ada
   kode yang membacanya — `attendance.service.js` masih hard-code `08:15` / `17:00`.
2. **Dua tabel sudah dibuat di DB tapi belum punya modul**: `attendance_correction`,
   `attendance_explanation` (`holiday` ✅ `/api/holiday`, `attendance_warning` ✅
   `/api/attendance-warning`, `leave_balance_ledger` ✅ `/api/leave-balance`).
3. **Satu karyawan bisa beda jam** karena jam ada di `attendance_group_schedule` per group
   (item 2) — jadi logika telat/pulang/kurang jam sebaiknya membaca schedule group user
   (`user.attendanceGroupId` → schedule aktif dengan `validFrom`/`validTo`), bukan global setting saja.
4. **Jam puasa (poin 1)** belum punya tempat penyimpanan; perlu keputusan bentuk (baris global
   setting baru vs override schedule vs rentang tanggal). Modul `global-setting` saat ini tanpa `POST`,
   jadi menambah baris baru perlu salah satu: seed SQL/migrasi, atau ubah modul agar boleh create
   khusus blok 7000–7999.
5. **Cutoff 25–24 (poin 8)** sudah ada setting dan master `attendance_period`, tetapi rekap dan
   dashboard belum memakainya; `monthOptions` juga masih 3 bulan.
6. **Perubahan schema mengikuti pola yang sudah ada**: modul per tabel + controller terpisah,
   soft delete `presence = 0` (tabel tanpa kolom `presence`: `holiday`, `attendance_*`,
   `leave_*`), teks UI admin berbahasa Inggris, komentar kode berbahasa Indonesia.

## Usulan urutan pengerjaan (belum dikerjakan — untuk dianalisa)

1. **Poin 1 + 3 + 5**: satukan sumber jam (schedule group + global setting + opsi jam puasa),
   hitung `lateMinutes`/`earlyOutMinutes`/`workMinutes` di `checkIn`/`checkOut`, isi `groupId`/`scheduleId`,
   dan kembalikan info telat di response check-in (untuk popup poin 5).
2. **Poin 10**: ~~modul + halaman master `holiday`~~ ✅ **selesai 16 Des 2026** (`modules/holiday`
   + halaman `/holiday`); **sisa**: pakai `holiday` di perhitungan hari kerja rekap
   (`workingDaysInRange`/`lastWorkingDays`) dan `deductLeave` di saldo cuti.
3. **Poin 8**: pakai `attendance_period` / cutoff 25–24 di rekap + opsi bulan lebih banyak.
4. **Poin 6**: modul + UI `attendance_explanation` (alasan telat/pulang cepat, pilih dari
   `attendance_reason` + "Other").
5. **Poin 4**: ~~modul + halaman admin `attendance_warning`~~ ✅ **selesai 16 Des 2026**
   (`modules/attendance-warning` + `/attendance/warning`, read-only); **sisa**: pengirim warning
   dari app mobile / scheduler + pemakaian setting reminder 7005/7006.
6. **Poin 9**: modul + UI `attendance_correction` (batas mundur 7007).
7. **Poin 7 + 11**: ~~`POST /leave-request` + `leave_balance_ledger` + UI saldo cuti di absen~~
   ✅ **selesai** (`POST /api/leave-request`, `GET /api/leave-balance`, approve potong saldo,
   layar `/leave` di `frontEnd/absen`); **sisa**: cancel + refund, UI saldo/ledger di admin,
   cuti bersama `deductLeave`.
