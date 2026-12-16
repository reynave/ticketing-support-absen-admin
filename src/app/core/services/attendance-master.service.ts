import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { UserService } from './user.service';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Service master data attendance.
 *
 * Satu method per resource — mengikuti backend yang juga memisahkan
 * controller per tabel (`/attendance-group`, `/attendance-group-member`, ...).
 * Semua response masih `any` (konvensi project: tidak membuat interface response API).
 */
@Injectable({
  providedIn: 'root',
})
export class AttendanceMasterService {
  private readonly api = inject(ApiService);
  private readonly userService = inject(UserService);

  // --- attendance_group ---------------------------------------------------
  listGroups(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-group', query);
  }

  createGroup(body: any): Observable<any> {
    return this.api.post('/attendance-group', body);
  }

  updateGroup(id: number | string, body: any): Observable<any> {
    return this.api.put(`/attendance-group/${id}`, body);
  }

  deleteGroup(id: number | string): Observable<any> {
    return this.api.delete(`/attendance-group/${id}`);
  }

  /** Detail satu group (`memberCount`, `scheduleCount`, `userCount`). */
  getGroup(id: number | string): Observable<any> {
    return this.api.get(`/attendance-group/${id}`);
  }

  /**
   * User yang terdaftar di group — relasinya `user.attendanceGroupId = group.id`
   * (bukan `attendance_group_member`). Dipakai halaman detail group.
   */
  listGroupUsers(id: number | string, query: QueryParams = {}): Observable<any> {
    return this.api.get(`/attendance-group/${id}/users`, query);
  }

  /** User internal yang belum ada di group ini (pilihan panel "Add User"). */
  listAssignableUsers(id: number | string, query: QueryParams = {}): Observable<any> {
    return this.api.get(`/attendance-group/${id}/users/available`, query);
  }

  /** Tambah/pindahkan user ke group: backend set `user.attendanceGroupId = id`. */
  assignGroupUsers(id: number | string, userIds: string[]): Observable<any> {
    return this.api.post(`/attendance-group/${id}/users`, { userIds });
  }

  /** Keluarkan satu user dari group (`attendanceGroupId` dikembalikan ke 0). */
  removeGroupUser(id: number | string, userId: string): Observable<any> {
    return this.api.delete(
      `/attendance-group/${id}/users/${encodeURIComponent(String(userId))}`
    );
  }

  // --- attendance_group_member -------------------------------------------
  listGroupMembers(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-group-member', query);
  }

  createGroupMember(body: any): Observable<any> {
    return this.api.post('/attendance-group-member', body);
  }

  updateGroupMember(id: number | string, body: any): Observable<any> {
    return this.api.put(`/attendance-group-member/${id}`, body);
  }

  deleteGroupMember(id: number | string): Observable<any> {
    return this.api.delete(`/attendance-group-member/${id}`);
  }

  // --- attendance_group_schedule -----------------------------------------
  listGroupSchedules(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-group-schedule', query);
  }

  createGroupSchedule(body: any): Observable<any> {
    return this.api.post('/attendance-group-schedule', body);
  }

  updateGroupSchedule(id: number | string, body: any): Observable<any> {
    return this.api.put(`/attendance-group-schedule/${id}`, body);
  }

  deleteGroupSchedule(id: number | string): Observable<any> {
    return this.api.delete(`/attendance-group-schedule/${id}`);
  }

  // --- attendance_period --------------------------------------------------
  listPeriods(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-period', query);
  }

  createPeriod(body: any): Observable<any> {
    return this.api.post('/attendance-period', body);
  }

  updatePeriod(id: number | string, body: any): Observable<any> {
    return this.api.put(`/attendance-period/${id}`, body);
  }

  deletePeriod(id: number | string): Observable<any> {
    return this.api.delete(`/attendance-period/${id}`);
  }

  // --- attendance_reason --------------------------------------------------
  listReasons(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-reason', query);
  }

  createReason(body: any): Observable<any> {
    return this.api.post('/attendance-reason', body);
  }

  updateReason(id: number | string, body: any): Observable<any> {
    return this.api.put(`/attendance-reason/${id}`, body);
  }

  deleteReason(id: number | string): Observable<any> {
    return this.api.delete(`/attendance-reason/${id}`);
  }

  // --- holiday (hari libur / cuti bersama) --------------------------------
  listHolidays(query: QueryParams = {}): Observable<any> {
    return this.api.get('/holiday', query);
  }

  createHoliday(body: any): Observable<any> {
    return this.api.post('/holiday', body);
  }

  updateHoliday(id: number | string, body: any): Observable<any> {
    return this.api.put(`/holiday/${id}`, body);
  }

  deleteHoliday(id: number | string): Observable<any> {
    return this.api.delete(`/holiday/${id}`);
  }

  // --- lookup -------------------------------------------------------------
  /**
   * User internal (`userTypeId = 1`) untuk dropdown member & approver.
   * Implementasinya ada di `UserService` (dipakai juga oleh halaman user).
   */
  listInternalUsers(query: QueryParams = {}): Observable<any> {
    return this.userService.listInternalUsers(query);
  }
}
