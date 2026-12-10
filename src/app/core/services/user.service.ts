import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Service data user internal (tabel `user` dengan `userTypeId = 1`).
 *
 * Halaman yang memakai: `features/user/user-list` dan `features/user/user-detail`.
 * Semua response masih `any` (konvensi project: tidak membuat interface response API).
 */
@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly api = inject(ApiService);

  /** List user internal + filter backend (`status`, `keyword`). */
  listInternalUsers(query: QueryParams = {}): Observable<any> {
    return this.api.get('/user', { userTypeId: 1, ...query });
  }

  /** Detail user (`GET /user/:id`, hanya `presence = 1`). */
  getUser(id: string | number): Observable<any> {
    return this.api.get(`/user/${encodeURIComponent(String(id))}`);
  }

  /** Riwayat absensi user — backend membatasi 60 baris terakhir. */
  getUserAttendance(id: string | number): Observable<any> {
    return this.api.get(`/user/${encodeURIComponent(String(id))}/attendance`);
  }

  /** Group attendance yang diikuti user (`userId` filter di group member). */
  getUserGroups(id: string | number): Observable<any> {
    return this.api.get('/attendance-group-member', { userId: String(id) });
  }

  /**
   * Lookup nama auth level (`GET /master/user-auth-level`).
   * Tanpa `status` → semua level aktif (`presence = 1`), termasuk yang berstatus
   * Inactive, supaya nama level lama tetap bisa ditampilkan di halaman detail.
   */
  listAuthLevels(status: string | number = ''): Observable<any> {
    return this.api.get('/master/user-auth-level', { status });
  }
}
