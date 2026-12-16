import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttendanceWarningService } from '../../../core/services/attendance-warning.service';

/**
 * Halaman operasional **Attendance Warning** (tabel `attendance_warning`) —
 * peringatan untuk karyawan: belum check in, telat, belum check out, jam kerja kurang.
 *
 * Halaman ini **read-only** (tanpa form Add/Edit/Delete): sumber pembuatan warning
 * adalah **app mobile / scheduler** (belum terpasang — menunggu keputusan produk).
 * Penandaan "sudah dibaca" (`isRead`/`readDate`) juga dilakukan app mobile.
 * Isi halaman: filter + kartu ringkasan (`GET /attendance-warning/summary`) + tabel
 * (`GET /attendance-warning`, maksimal 1000 baris).
 */
@Component({
  selector: 'app-attendance-warning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-warning.component.html',
  styleUrl: './attendance-warning.component.css',
})
export class AttendanceWarningComponent implements OnInit {
  private readonly warningService = inject(AttendanceWarningService);

  rows: any[] = [];
  summary = this.emptySummary();
  loading = false;
  errorMessage = '';

  filter = {
    workDateFrom: '',
    workDateTo: '',
    warningType: '',
    isRead: '',
    keyword: '',
  };

  readonly warningTypeOptions = [
    { value: 1, label: 'Not checked in' },
    { value: 2, label: 'Late check-in' },
    { value: 3, label: 'Not checked out' },
    { value: 4, label: 'Insufficient working hours' },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    const query = {
      workDateFrom: this.filter.workDateFrom,
      workDateTo: this.filter.workDateTo,
      warningType: this.filter.warningType,
      isRead: this.filter.isRead,
      keyword: this.filter.keyword,
    };

    this.warningService.listWarnings(query).subscribe({
      next: (response) => {
        this.loading = false;
        this.rows = Array.isArray(response?.data) ? response.data : [];
      },
      error: (error) => {
        this.loading = false;
        this.rows = [];
        this.errorMessage = error?.error?.message || 'Failed to load attendance warnings.';
      },
    });

    // Ringkasan KPI memakai filter yang sama; bila gagal, cukup reset ke nol (tidak menimpa errorMessage).
    this.warningService.warningSummary(query).subscribe({
      next: (response) => {
        this.summary = { ...this.emptySummary(), ...(response?.data || {}) };
      },
      error: () => {
        this.summary = this.emptySummary();
      },
    });
  }

  resetFilter(): void {
    this.filter = {
      workDateFrom: '',
      workDateTo: '',
      warningType: '',
      isRead: '',
      keyword: '',
    };
    this.load();
  }

  back(): void {
    history.back();
  }

  warningTypeLabel(value: any): string {
    const option = this.warningTypeOptions.find((item) => item.value === Number(value));
    return option ? option.label : '-';
  }

  warningTypeBadgeClass(value: any): string {
    switch (Number(value)) {
      case 1:
        return 'text-bg-danger';
      case 2:
        return 'text-bg-warning';
      case 3:
        return 'text-bg-info';
      case 4:
        return 'text-bg-secondary';
      default:
        return 'text-bg-light';
    }
  }

  isRead(value: any): boolean {
    return Number(value) === 1;
  }

  formatDate(value: any): string {
    return value ? String(value).slice(0, 10) : '';
  }

  /** `YYYY-MM-DD HH:mm` dari datetime MySQL; kosong → '-'. */
  formatDateTime(value: any): string {
    if (!value) {
      return '-';
    }

    return String(value).replace('T', ' ').slice(0, 16);
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptySummary() {
    return {
      total: 0,
      read: 0,
      unread: 0,
      notCheckedIn: 0,
      late: 0,
      notCheckedOut: 0,
      insufficientHours: 0,
    };
  }
}
