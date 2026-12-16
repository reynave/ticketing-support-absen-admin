import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { buildInfo } from '../../../environments/build-info';

/**
 * Shell halaman terproteksi: navbar atas + sidebar + <router-outlet>.
 * Menu dibagi dua grup: halaman operasional (absensi + leave request) dan master data.
 * Tidak ada access right — siapa pun yang berhasil login boleh membuka seluruh halaman.
 */
@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent {
  private readonly authService = inject(AuthService);

  ngBuildCode: string = buildInfo.buildCode; // auto-generated saat build
  mobileMenuOpen = false;

  readonly moduleMenus = [
    {
      path: '/attendance/dashboard',
      label: 'Attendance Dashboard',
      icon: 'stacked_bar_chart',
    },
    {
      path: '/attendance/list',
      label: 'Attendance List',
      icon: 'event_available',
    },
    {
      path: '/attendance/summary',
      label: 'Attendance Summary',
      icon: 'table_view',
    },
    {
      path: '/attendance/warning',
      label: 'Attendance Warning',
      icon: 'notification_important', // Material Symbols: ikon peringatan
    },
    {
      path: '/holiday',
      label: 'Holiday',
      icon: 'celebration', // Material Symbols: ikon hari libur / perayaan
    },
    {
      path: '/leave/request',
      label: 'Leave Request',
      icon: 'beach_access',
    },
  ];

  /**
   * Master data attendance & user internal — satu menu per tabel
   * (backend juga memisahkan controller per tabel).
   */
  readonly masterMenus = [
    {
      path: '/master/user',
      label: 'User Internal',
      icon: 'manage_accounts',
    },
    {
      path: '/master/attendance-group',
      label: 'Attendance Group',
      icon: 'groups',
    },
    {
      path: '/master/attendance-group-member',
      label: 'Group Member',
      icon: 'person_add',
    },
    {
      path: '/master/attendance-group-schedule',
      label: 'Group Schedule',
      icon: 'schedule',
    },
    {
      path: '/master/attendance-period',
      label: 'Attendance Period',
      icon: 'date_range',
    },
    {
      path: '/master/attendance-reason',
      label: 'Attendance Reason',
      icon: 'help_center',
    },
    {
      path: '/master/global-setting',
      label: 'Global Setting',
      icon: 'settings',
    },
  ];

  get userName(): string {
    return this.authService.currentUser?.name || 'Administrator';
  }

  get userEmail(): string {
    return this.authService.currentUser?.email || '-';
  }

  get userInitials(): string {
    return this.authService.initials(this.userName);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }

  logout(): void {
    this.authService.logout();
  }
}
