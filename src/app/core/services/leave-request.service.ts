import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Service data pengajuan cuti/izin (tabel `leave_request`).
 *
 * Endpoint baca: list, detail, lookup jenis cuti. Endpoint tulis **hanya** keputusan
 * approver (`approve`/`reject`) — tidak ada create/update/delete pengajuan dari
 * `absen-admin` (pengajuan dibuat oleh aplikasi absen karyawan).
 * `leaveTypes()` dipakai untuk dropdown filter (tabel `leave_type`).
 */
@Injectable({
  providedIn: 'root',
})
export class LeaveRequestService {
  private readonly api = inject(ApiService);

  /** List pengajuan; filter `userId`, `status`, `leaveTypeId`, `dateFrom`, `dateTo`, `keyword`. */
  listLeaveRequests(query: QueryParams = {}): Observable<any> {
    return this.api.get('/leave-request', query);
  }

  /** Detail satu pengajuan + rincian hari (`days` dari `leave_request_day`). */
  getLeaveRequest(id: number | string): Observable<any> {
    return this.api.get(`/leave-request/${id}`);
  }

  /**
   * Setujui pengajuan **pending** → `status = 2`.
   * `payload.note` (opsional, max 500) disimpan ke `approvalNote`.
   */
  approveLeaveRequest(id: number | string, payload: { note?: string } = {}): Observable<any> {
    return this.api.put(`/leave-request/${id}/approve`, payload);
  }

  /**
   * Tolak pengajuan **pending** → `status = 3`.
   * `payload.note` (opsional, max 500) disimpan ke `approvalNote`.
   */
  rejectLeaveRequest(id: number | string, payload: { note?: string } = {}): Observable<any> {
    return this.api.put(`/leave-request/${id}/reject`, payload);
  }

  /** Lookup jenis cuti untuk dropdown filter (`GET /leave-request/leave-types`). */
  leaveTypes(query: QueryParams = {}): Observable<any> {
    return this.api.get('/leave-request/leave-types', query);
  }
}
