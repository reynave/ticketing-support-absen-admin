import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Service warning attendance (tabel `attendance_warning`).
 *
 * Sumber pembuatan warning = app mobile / scheduler (belum ada). Halaman admin
 * `/attendance/warning` **hanya membaca** (list + summary); `createWarning()` dan
 * `markWarningRead()` disiapkan untuk app mobile / uji manual via HTTP.
 */
@Injectable({
  providedIn: 'root',
})
export class AttendanceWarningService {
  private readonly api = inject(ApiService);

  /**
   * List warning; filter `userId`, `workDateFrom`/`workDateTo` (YYYY-MM-DD),
   * `warningType` (1..4), `isRead` (0/1), `keyword` (user id / nama / message).
   */
  listWarnings(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-warning', query);
  }

  /** Ringkasan untuk kartu KPI (filter sama dengan `listWarnings`). */
  warningSummary(query: QueryParams = {}): Observable<any> {
    return this.api.get('/attendance-warning/summary', query);
  }

  getWarning(id: number | string): Observable<any> {
    return this.api.get(`/attendance-warning/${id}`);
  }

  /** Disiapkan untuk app mobile / scheduler (belum dipakai halaman admin). */
  createWarning(body: any): Observable<any> {
    return this.api.post('/attendance-warning', body);
  }

  /** Tandai warning sudah dibaca (`isRead = 1`, `readDate = NOW()`). */
  markWarningRead(id: number | string): Observable<any> {
    return this.api.put(`/attendance-warning/${id}/read`, {});
  }
}
