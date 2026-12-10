import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';

/**
 * Daftar user internal (`user.userTypeId = 1`).
 * Read-only: aksi per baris hanya membuka halaman detail (`/master/user/:id`).
 * Filter mengikuti dukungan backend: `status` dan `keyword`
 * (keyword dicocokkan ke id / email / firstName / lastName / phone / mobile).
 */
@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.css',
})
export class UserListComponent implements OnInit {
  private readonly userService = inject(UserService);

  rows: any[] = [];
  loading = false;
  errorMessage = '';

  filter = {
    status: '',
    keyword: '',
  };

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.userService
      .listInternalUsers({
        status: this.filter.status,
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
          this.errorMessage = error?.error?.message || 'Failed to load user data.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { status: '', keyword: '' };
    this.load();
  }

  fullName(row: any): string {
    const name = `${row?.firstName || ''} ${row?.lastName || ''}`.trim();
    return name || '-';
  }

  /** Inisial untuk avatar sederhana (maks 2 huruf). */
  initials(row: any): string {
    const parts = this.fullName(row).split(/\s+/).filter((part) => !!part);

    if (!parts.length) {
      return '?';
    }

    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  back(): void {
    history.back();
  }
}
