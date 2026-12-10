import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { GlobalSettingService } from '../../../core/services/global-setting.service';

/**
 * Master data `global_setting` — hanya baris id 7000 s/d 7999
 * (Start/Close Hour, cutoff periode absen, reminder, batas koreksi, kuota cuti).
 *
 * Halaman **edit-only**: tidak ada tombol Add/Delete dan backend tidak menyediakan
 * `POST`/`DELETE` untuk prefix ini. Field yang bisa diubah hanya `value` & `note`;
 * `name` ditampilkan read-only karena dipakai kode sebagai kunci konfigurasi.
 */
@Component({
  selector: 'app-global-setting',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './global-setting.component.html',
  styleUrl: './global-setting.component.css',
})
export class GlobalSettingComponent implements OnInit {
  private readonly settingService = inject(GlobalSettingService);

  rows: any[] = [];
  loading = false;
  saving = false;
  errorMessage = '';

  formOpen = false;
  editingId: number | null = null;

  filter = {
    keyword: '',
  };

  formModel = this.emptyForm();

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.settingService
      .listGlobalSettings({
        keyword: this.filter.keyword,
      })
      .subscribe({
        next: (response) => {
          this.loading = false;
          this.rows = Array.isArray(response?.data) ? response.data : [];
        },
        error: (error) => {
          this.loading = false;
          this.rows = [];
          this.errorMessage = error?.error?.message || 'Failed to load global settings.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { keyword: '' };
    this.load();
  }

  openEdit(row: any): void {
    this.editingId = Number(row.id);
    this.formModel = {
      name: row.name || '',
      value: row.value === null || row.value === undefined ? '' : String(row.value),
      note: row.note || '',
    };
    this.formOpen = true;
    this.errorMessage = '';
  }

  cancelForm(): void {
    this.formOpen = false;
    this.editingId = null;
    this.saving = false;
  }

  save(form: NgForm): void {
    if (form.invalid || this.saving || !this.editingId) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    const payload = {
      value: String(this.formModel.value || '').trim(),
      note: String(this.formModel.note || '').trim(),
    };

    this.settingService.updateGlobalSetting(this.editingId, payload).subscribe({
      next: () => {
        this.saving = false;
        this.formOpen = false;
        this.editingId = null;
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to save global setting.';
      },
    });
  }

  back(): void {
    history.back();
  }

  /** `YYYY-MM-DD HH:MM:SS` → `DD-MM-YYYY HH:MM`. */
  formatDateTime(value: any): string {
    const text = String(value || '')
      .replace('T', ' ')
      .trim();

    if (!text) {
      return '-';
    }

    const [datePart, timePart = ''] = text.split(' ');
    const [year, month, day] = datePart.split('-');

    if (!year || !month || !day) {
      return text;
    }

    const time = timePart.slice(0, 5);

    return `${day}-${month}-${year}${time ? ` ${time}` : ''}`;
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyForm() {
    return {
      name: '',
      value: '',
      note: '',
    };
  }
}
