import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LeaveRequestService } from '../../../core/services/leave-request.service';

interface LeaveRequestFilter {
  leaveTypeId: string;
  dateFrom: string;
  dateTo: string;
  keyword: string;
}

/** Status pengajuan `leave_request.status` yang ditampilkan halaman ini. */
const PENDING_STATUS = 1;

/**
 * Halaman **Leave Request** — daftar pengajuan cuti/izin dari tabel `leave_request`.
 *
 * Halaman ini **hanya menampilkan pengajuan pending** (`status = 1`) karena di sinilah
 * approver bekerja; pengajuan yang sudah diproses (approved/rejected/cancelled) ada di
 * halaman riwayat `/leave/request/history` (`history-leave-request/`) yang dibuka lewat
 * tombol **Histories**.
 *
 * Tombol **Detail** membuka halaman terpisah `/leave/request/:id`
 * (`leave-request-detail/`) yang memuat rincian hari (`leave_request_day`) sekaligus aksi
 * **Approve** / **Reject** untuk pengajuan pending.
 * Menu halaman ini ada di grup **MENU** sidebar (bukan MASTER DATA).
 */
@Component({
  selector: 'app-leave-request',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-request.component.html',
  styleUrl: './leave-request.component.css',
})
export class LeaveRequestComponent implements OnInit {
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly router = inject(Router);

  rows: any[] = [];
  leaveTypes: any[] = [];
  loading = false;
  errorMessage = '';

  filter: LeaveRequestFilter = this.emptyFilter();

  ngOnInit(): void {
    this.loadLeaveTypes();
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.leaveRequestService
      .listLeaveRequests({
        status: PENDING_STATUS,
        leaveTypeId: this.filter.leaveTypeId,
        dateFrom: this.filter.dateFrom,
        dateTo: this.filter.dateTo,
        keyword: this.filter.keyword,
      })
      .subscribe({
        next: (response) => {
          const rows: any[] = Array.isArray(response?.data) ? response.data : [];

          this.loading = false;
          // Guard tampilan: halaman ini khusus pending, walau server sudah memfilter.
          this.rows = rows.filter((row) => Number(row?.status) === PENDING_STATUS);
        },
        error: (error) => {
          this.loading = false;
          this.rows = [];
          this.errorMessage = error?.error?.message || 'Failed to load leave requests.';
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

  /** Buka halaman detail pengajuan (`/leave/request/:id`) — Approve/Reject ada di sana. */
  openDetail(row: any): void {
    this.router.navigate(['/leave/request', row.id]);
  }

  /** Buka halaman riwayat (`/leave/request/history`) — pengajuan yang sudah diproses. */
  openHistory(): void {
    this.router.navigate(['/leave/request/history']);
  }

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

  private emptyFilter(): LeaveRequestFilter {
    return {
      leaveTypeId: '',
      dateFrom: '',
      dateTo: '',
      keyword: '',
    };
  }
}
