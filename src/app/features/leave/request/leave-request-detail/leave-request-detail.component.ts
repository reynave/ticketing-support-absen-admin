import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LeaveRequestService } from '../../../../core/services/leave-request.service';

/**
 * Halaman **Leave Request Detail** (`/leave/request/:id`).
 *
 * Menampilkan satu pengajuan `leave_request` beserta rincian hari
 * (`leave_request_day`), dan menyediakan aksi **Approve** / **Reject** yang
 * hanya muncul selama status pengajuan masih **pending** (1).
 *
 * Aksi memakai `PUT /leave-request/:id/approve|reject` dengan body `{ note }`
 * (catatan approver, opsional, max 500). `approvedBy` diisi backend dari token
 * (bukan dari body), `approvedDate` = waktu keputusan, `approvalNote` = `note`.
 *
 * Response aksi sudah berupa detail terbaru, jadi halaman langsung dirender ulang:
 * badge status berubah dan tombol aksi hilang tanpa reload.
 */
@Component({
  selector: 'app-leave-request-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-request-detail.component.html',
  styleUrl: './leave-request-detail.component.css',
})
export class LeaveRequestDetailComponent implements OnInit {
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  requestId: number | null = null;
  request: any = null;

  loading = false;

  /** `'approve'` / `'reject'` selama request aksi berjalan (untuk label tombol). */
  actionLoading: '' | 'approve' | 'reject' = '';

  errorMessage = '';
  successMessage = '';

  /** Catatan approver (opsional) → `approvalNote`. */
  note = '';

  ngOnInit(): void {
    const parsedId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(parsedId) || parsedId < 1) {
      this.errorMessage = 'Invalid leave request id.';
      return;
    }

    this.requestId = parsedId;
    this.load();
  }

  // --- data ---------------------------------------------------------------

  load(): void {
    if (this.requestId === null) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.leaveRequestService.getLeaveRequest(this.requestId).subscribe({
      next: (response) => {
        this.loading = false;
        this.request = response?.data || null;
      },
      error: (error) => {
        this.loading = false;
        this.request = null;
        this.errorMessage = error?.error?.message || 'Failed to load leave request.';
      },
    });
  }

  refresh(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.load();
  }

  /** Approve/Reject hanya untuk pengajuan pending (`status = 1`). */
  isPending(): boolean {
    return Number(this.request?.status) === 1;
  }

  // --- keputusan approver -------------------------------------------------

  approve(): void {
    if (!this.request || !this.isPending()) {
      return;
    }

    if (!confirm(`Approve leave request #${this.requestId} for ${this.displayName(this.request)}?`)) {
      return;
    }

    this.submitDecision('approve');
  }

  reject(): void {
    if (!this.request || !this.isPending()) {
      return;
    }

    if (!confirm(`Reject leave request #${this.requestId} for ${this.displayName(this.request)}?`)) {
      return;
    }

    this.submitDecision('reject');
  }

  private submitDecision(action: 'approve' | 'reject'): void {
    if (this.requestId === null) {
      return;
    }

    this.actionLoading = action;
    this.errorMessage = '';
    this.successMessage = '';

    const payload = { note: this.note.trim() };
    const request$ =
      action === 'approve'
        ? this.leaveRequestService.approveLeaveRequest(this.requestId, payload)
        : this.leaveRequestService.rejectLeaveRequest(this.requestId, payload);

    request$.subscribe({
      next: (response) => {
        this.actionLoading = '';
        this.request = response?.data || this.request;
        this.note = '';
        this.successMessage =
          action === 'approve' ? 'Leave request approved.' : 'Leave request rejected.';
      },
      error: (error) => {
        this.actionLoading = '';
        // Status bisa sudah diproses user lain → ambil data terbaru, lalu tampilkan pesan.
        this.load();
        this.errorMessage = error?.error?.message || `Failed to ${action} leave request.`;
      },
    });
  }

  back(): void {
    this.router.navigate(['/leave/request']);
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

  /** Link attachment hanya bila berupa URL absolut atau path absolut. */
  attachmentUrl(value: any): string {
    const text = String(value ?? '').trim();

    if (!text) {
      return '';
    }

    if (/^https?:\/\//i.test(text) || text.startsWith('/')) {
      return text;
    }

    return '';
  }
}
