import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { AttendanceListComponent } from './features/attendance/attendance-list/attendance-list.component';
import { AttendanceSummaryComponent } from './features/attendance/attendance-summary/attendance-summary.component';
import { AttendanceDashboardComponent } from './features/attendance/attendance-dashboard/attendance-dashboard.component';
import { AttendanceWarningComponent } from './features/attendance/attendance-warning/attendance-warning.component';
import { HolidayComponent } from './features/holiday/holiday.component';
import { LeaveRequestComponent } from './features/leave/request/leave-request.component';
import { LeaveRequestDetailComponent } from './features/leave/request/leave-request-detail/leave-request-detail.component';
import { HistoryLeaveRequestComponent } from './features/leave/history-leave-request/history-leave-request.component';
import { AttendanceGroupComponent } from './features/master/attendance-group/attendance-group.component';
import { AttendanceGroupDetailComponent } from './features/master/attendance-group/attendance-group-detail/attendance-group-detail.component';
import { AttendanceGroupMemberComponent } from './features/master/attendance-group-member/attendance-group-member.component';
import { AttendanceGroupScheduleComponent } from './features/master/attendance-group-schedule/attendance-group-schedule.component';
import { AttendancePeriodComponent } from './features/master/attendance-period/attendance-period.component';
import { AttendanceReasonComponent } from './features/master/attendance-reason/attendance-reason.component';
import { GlobalSettingComponent } from './features/master/global-setting/global-setting.component';
import { UserListComponent } from './features/user/user-list/user-list.component';
import { UserDetailComponent } from './features/user/user-detail/user-detail.component';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { NotFoundComponent } from './layout/not-found/not-found.component';

/**
 * Route aplikasi absen-admin.
 * Cakupan: login + halaman attendance (dashboard/list/summary) + leave request
 * + master data attendance (group, group member, group schedule, period, reason).
 * Semua route terproteksi memakai shell `AdminLayoutComponent` + `authGuard`.
 */
export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
         component: AttendanceDashboardComponent,
      },
      {
        path: 'attendance/dashboard',
        component: AttendanceDashboardComponent,
      },
      {
        path: 'attendance/list',
        component: AttendanceListComponent,
      },
      {
        path: 'attendance/summary',
        component: AttendanceSummaryComponent,
      },
      // Warning attendance (tabel `attendance_warning`) — read-only di admin;
      // pembuatan warning dari app mobile (menyusul).
      {
        path: 'attendance/warning',
        component: AttendanceWarningComponent,
      },
      // Master hari libur nasional / cuti bersama (tabel `holiday`) — menu grup MENU.
      {
        path: 'holiday',
        component: HolidayComponent,
      },
      // Leave request (tabel `leave_request`) — halaman operasional, bukan master data.
      // Hanya menampilkan pengajuan **pending** (`status = 1`).
      {
        path: 'leave/request',
        component: LeaveRequestComponent,
      },
      // Riwayat pengajuan yang sudah diproses (`status != 1`) — dibuka dari tombol
      // **Histories** di `/leave/request`. WAJIB didaftarkan SEBELUM `leave/request/:id`
      // supaya `history` tidak ditangkap sebagai parameter `:id`.
      {
        path: 'leave/request/history',
        component: HistoryLeaveRequestComponent,
      },
      // Detail pengajuan + aksi Approve/Reject (hanya untuk status pending).
      {
        path: 'leave/request/:id',
        component: LeaveRequestDetailComponent,
      },
      // Master data attendance — satu halaman per tabel (backend juga 1 controller per tabel).
      {
        path: 'master/attendance-group',
        component: AttendanceGroupComponent,
      },
      // Detail group + pengelolaan user group (`user.attendanceGroupId`).
      {
        path: 'master/attendance-group/:id',
        component: AttendanceGroupDetailComponent,
      },
      {
        path: 'master/attendance-group-member',
        component: AttendanceGroupMemberComponent,
      },
      {
        path: 'master/attendance-group-schedule',
        component: AttendanceGroupScheduleComponent,
      },
      {
        path: 'master/attendance-period',
        component: AttendancePeriodComponent,
      },
      {
        path: 'master/attendance-reason',
        component: AttendanceReasonComponent,
      },
      // Setting aplikasi (`global_setting` id 7000-7999) — edit-only, tanpa create/delete.
      {
        path: 'master/global-setting',
        component: GlobalSettingComponent,
      },
      // User internal (`user.userTypeId = 1`) — list + detail, read-only.
      {
        path: 'master/user',
        component: UserListComponent,
      },
      {
        path: 'master/user/:id',
        component: UserDetailComponent,
      },
    ],
  },
  {
    path: '**',
    component: NotFoundComponent,
  },
];

