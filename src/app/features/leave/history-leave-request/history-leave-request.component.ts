import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LeaveRequestService } from '../../../core/services/leave-request.service';

interface HistoryLeaveRequestFilter {
  status: string;
  leaveTypeId: string;
  dateFrom: string;
  dateTo: string;
  keyword: string;
}

/** Status pengajuan yang **tidak** ditampilkan di halaman riwayat. */
const EXCLUDED_STATUS = 1;

/**
 * Halaman **Histories Leave Request** (`/leave/request/history`) — riwayat pengajuan
 * cuti/izin dari tabel `leave_request` yang **sudah diproses** (`status != 1`, jadi
 * approved/rejected/cancelled).
 *
 * Isi halaman sama dengan `/leave/request` (Leave Request pending), hanya berbeda pada
 * status yang diambil: list pending memfilter `status = 1`, halaman ini memfilter
 * `excludeStatus = 1` (server-side) plus guard tampilan di sisi klien. Halaman dibuka
 * dari tombol **Histories** di halaman `/leave/request`.
 *
 * Tombol **Detail** tetap membuka `/leave/request/:id` (`leave-request-detail/`) dalam
 * mode baca (tombol Approve/Reject hanya muncul untuk status pending).
 */
@Component({
  selector: 'app-history-leave-request',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './history-leave-request.component.html',
  styleUrl: './history-leave-request.component.css',
})
export class HistoryLeaveRequestComponent implements OnInit {
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly router = inject(Router);

  rows: any[] = [];
  leaveTypes: any[] = [];
  loading = false;
  errorMessage = '';

  filter: HistoryLeaveRequestFilter = this.emptyFilter();

  ngOnInit(): void {
    this.loadLeaveTypes();
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.leaveRequestService
      .listLeaveRequests({
        // `excludeStatus` = buang pengajuan pending; `status` = filter opsional 2/3/4.
        excludeStatus: EXCLUDED_STATUS,
        status: this.filter.status,
        leaveTypeId: this.filter.leaveTypeId,
        dateFrom: this.filter.dateFrom,
        dateTo: this.filter.dateTo,
        keyword: this.filter.keyword,
      })
      .subscribe({
        next: (response) => {
          const rows: any[] = Array.isArray(response?.data) ? response.data : [];

          this.loading = false;
          // Guard tampilan: riwayat tidak boleh memuat pengajuan pending.
          this.rows = rows.filter((row) => Number(row?.status) !== EXCLUDED_STATUS);
        },
        error: (error) => {
          this.loading = false;
          this.rows = [];
          this.errorMessage = error?.error?.message || 'Failed to load leave request history.';
        },
      });
  }

  resetFilter(): void {
    this.filter = this.emptyFilter();
    this.load();
  }

  /** Lookup jenis cuti untuk dropdown filter; gagal lookup tidak menghalangi list. */
  private loadLeaveTypes(): void {
    this.leaveRequestService.leaveTypes().subscribe({
      next: (response) => {
        this.leaveTypes = Array.isArray(response?.data) ? response.data : [];
      },
      error: () => {
        this.leaveTypes = [];
      },
    });
  }

  /** Buka halaman detail pengajuan (`/leave/request/:id`) — hanya baca untuk status non-pending. */
  openDetail(row: any): void {
    this.router.navigate(['/leave/request', row.id]);
  }

  /** Kembali ke daftar pengajuan pending (`/leave/request`). */
  back(): void {
    history.back();
  }

  // --- helper tampilan (template hanya melihat member component) -----------

  statusLabel(status: any): string {
    switch (Number(status)) {
      case 1:
        return 'Pending';
      case 2:
        return 'Approved';
      case 3:
        return 'Rejected';
      case 4:
        return 'Cancelled';
      default:
        return 'Unknown';
    }
  }

  statusBadgeClass(status: any): string {
    switch (Number(status)) {
      case 1:
        return 'text-bg-warning';
      case 2:
        return 'text-bg-success';
      case 3:
        return 'text-bg-danger';
      case 4:
        return 'text-bg-secondary';
      default:
        return 'text-bg-light';
    }
  }

  displayName(row: any): string {
    return row?.userName || row?.userId || '-';
  }

  initials(row: any): string {
    const name = String(row?.userName || row?.userId || '').trim();

    if (!name) {
      return '-';
    }

    const parts = name.split(/\s+/).filter((part) => part !== '');
    const first = parts[0]?.charAt(0) || '';
    const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';

    return `${first}${last}`.toUpperCase();
  }

  /** `YYYY-MM-DD` (string MySQL) → `10 Dec 2026`. */
  formatDate(value: any): string {
    const text = String(value ?? '').trim();

    if (!text || text.length < 10) {
      return '-';
    }

    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const year = text.slice(0, 4);
    const month = Number(text.slice(5, 7));
    const day = text.slice(8, 10);
    const label = months[month - 1];

    return label ? `${day} ${label} ${year}` : text.slice(0, 10);
  }

  /** `YYYY-MM-DD HH:mm:ss` (string MySQL) → `10 Dec 2026 14:16`. */
  formatDateTime(value: any): string {
    const text = String(value ?? '').trim();

    if (!text) {
      return '-';
    }

    const date = this.formatDate(text);

    if (text.length < 16) {
      return date;
    }

    return `${date} ${text.slice(11, 16)}`;
  }

  /** `totalDays`/`dayValue` decimal → `1` / `0.5` (tanpa nol di belakang). */
  formatDays(value: any): string {
    const days = Number(value ?? 0);

    if (!Number.isFinite(days)) {
      return '0';
    }

    return Number.isInteger(days) ? String(days) : days.toFixed(1);
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyFilter(): HistoryLeaveRequestFilter {
    return {
      status: '',
      leaveTypeId: '',
      dateFrom: '',
      dateTo: '',
      keyword: '',
    };
  }
}
