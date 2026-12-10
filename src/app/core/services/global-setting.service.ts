import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Service master data `global_setting` blok id 7000-7999 (setting aplikasi & absensi).
 *
 * Backend hanya menyediakan list + detail + update (`PUT`), jadi **tidak ada**
 * method create/delete di sini — halaman Global Setting memang edit-only.
 */
@Injectable({
  providedIn: 'root',
})
export class GlobalSettingService {
  private readonly api = inject(ApiService);

  listGlobalSettings(query: QueryParams = {}): Observable<any> {
    return this.api.get('/global-setting', query);
  }

  getGlobalSetting(id: number | string): Observable<any> {
    return this.api.get(`/global-setting/${id}`);
  }

  /** Hanya `value` dan `note` yang boleh diubah; `name` read-only. */
  updateGlobalSetting(id: number | string, body: any): Observable<any> {
    return this.api.put(`/global-setting/${id}`, body);
  }
}
