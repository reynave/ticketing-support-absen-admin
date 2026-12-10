import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';

/**
 * Detail user internal (`user.userTypeId = 1`).
 *
 * Sumber data:
 * - `GET /user/:id` → profil user (+ `clientName`)
 * - `GET /master/user-auth-level` → nama auth level (detail user hanya mengirim id;
 *   tanpa filter status supaya level lama/inactive tetap tampil)
 * - `GET /user/:id/attendance` → riwayat absensi (maks 60 baris terakhir)
 * - `GET /attendance-group-member?userId=:id` → group attendance yang diikuti
 */
@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.css',
})
export class UserDetailComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly route = inject(ActivatedRoute);

  userId = '';
  user: any = null;
  authLevels: any[] = [];
  attendanceRows: any[] = [];
  groupRows: any[] = [];

  loading = false;
  loadingAttendance = false;
  loadingGroups = false;
  errorMessage = '';
  errorAttendance = '';
  errorGroups = '';

  ngOnInit(): void {
    // Pakai paramMap (bukan snapshot) supaya tetap reaktif bila pindah detail user
    // tanpa komponen di-destroy.
    this.route.paramMap.subscribe((params) => {
      const id = String(params.get('id') || '').trim();
      this.userId = id;

      if (!id) {
        this.user = null;
        this.errorMessage = 'User ID is missing from the URL.';
        return;
      }

      this.load();
    });
  }

  load(): void {
    this.loadAuthLevels();
    this.loadUser();
    this.loadAttendance();
    this.loadGroups();
  }

  loadUser(): void {
    this.loading = true;
    this.errorMessage = '';

    this.userService.getUser(this.userId).subscribe({
      next: (response) => {
        this.loading = false;
        this.user = response?.data || null;
      },
      error: (error) => {
        this.loading = false;
        this.user = null;
        this.errorMessage = error?.error?.message || 'Failed to load user detail.';
      },
    });
  }

  loadAuthLevels(): void {
    // Tanpa filter status: nama auth level lama (mis. status tidak aktif) tetap tampil.
    this.userService.listAuthLevels().subscribe({
      next: (response) => {
        this.authLevels = Array.isArray(response?.data) ? response.data : [];
      },
      error: () => {
        this.authLevels = [];
      },
    });
  }

  loadAttendance(): void {
    this.loadingAttendance = true;
    this.errorAttendance = '';

    this.userService.getUserAttendance(this.userId).subscribe({
      next: (response) => {
        this.loadingAttendance = false;
        this.attendanceRows = Array.isArray(response?.data) ? response.data : [];
      },
      error: (error) => {
        this.loadingAttendance = false;
        this.attendanceRows = [];
        this.errorAttendance = error?.error?.message || 'Failed to load attendance history.';
      },
    });
  }

  loadGroups(): void {
    this.loadingGroups = true;
    this.errorGroups = '';

    this.userService.getUserGroups(this.userId).subscribe({
      next: (response) => {
        this.loadingGroups = false;
        this.groupRows = Array.isArray(response?.data) ? response.data : [];
      },
      error: (error) => {
        this.loadingGroups = false;
        this.groupRows = [];
        this.errorGroups = error?.error?.message || 'Failed to load user attendance groups.';
      },
    });
  }


  fullName(row: any = this.user): string {
    const name = `${row?.firstName || ''} ${row?.lastName || ''}`.trim();
    return name || '-';
  }

  initials(row: any = this.user): string {
    const parts = this.fullName(row)
      .split(/\s+/)
      .filter((part: string) => !!part);

    if (!parts.length) {
      return '?';
    }

    return parts
      .slice(0, 2)
      .map((part: string) => part.charAt(0).toUpperCase())
      .join('');
  }

  /** Nama auth level dari id (detail user hanya mengirim `userAuthLevelId`). */
  authLevelName(): string {
    const id = Number(this.user?.userAuthLevelId);

    if (!id) {
      return '-';
    }

    const found = this.authLevels.find((level) => Number(level.id) === id);
    return found?.name || `Level #${id}`;
  }

  userTypeLabel(value: any): string {
    const id = Number(value);

    if (id === 1) {
      return 'Internal';
    }

    if (id === 2) {
      return 'External';
    }

    return '-';
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  /** `YYYY-MM-DD HH:mm:ss` (format MySQL) → `DD-MM-YYYY HH:mm`. */
  formatDateTime(value: any): string {
    const text = String(value || '').replace('T', ' ').trim();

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

  /** `YYYY-MM-DD` → `DD-MM-YYYY`. */
  formatDate(value: any): string {
    const text = String(value || '').slice(0, 10).trim();

    if (!text) {
      return '-';
    }

    const [year, month, day] = text.split('-');

    if (!year || !month || !day) {
      return text;
    }

    return `${day}-${month}-${year}`;
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  back(): void {
    history.back();
  }
}
