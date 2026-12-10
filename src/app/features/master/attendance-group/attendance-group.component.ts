import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_group` — list + form create + soft delete.
 * Form ditampilkan inline (tanpa modal) karena project tidak memakai ng-bootstrap.
 *
 * Edit group **tidak** di sini: tombol `Detail` membuka
 * `/master/attendance-group/:id` yang berisi form edit + pengelolaan user group.
 */
@Component({
  selector: 'app-attendance-group',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-group.component.html',
  styleUrl: './attendance-group.component.css',
})
export class AttendanceGroupComponent implements OnInit {
  private readonly masterService = inject(AttendanceMasterService);
  private readonly router = inject(Router);

  rows: any[] = [];
  loading = false;
  saving = false;
  errorMessage = '';

  formOpen = false;

  filter = {
    status: '',
    keyword: '',
  };

  formModel = this.emptyForm();

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.masterService
      .listGroups({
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
          this.errorMessage = error?.error?.message || 'Failed to load attendance group.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { status: '', keyword: '' };
    this.load();
  }

  openCreate(): void {
    this.formModel = this.emptyForm();
    this.formOpen = true;
    this.errorMessage = '';
  }

  cancelForm(): void {
    this.formOpen = false;
    this.saving = false;
  }

  /** Buka halaman detail group (edit group + tambah/hapus user group). */
  openDetail(row: any): void {
    this.router.navigate(['/master/attendance-group', row.id]);
  }

  save(form: NgForm): void {
    if (form.invalid || this.saving) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    const payload = {
      code: String(this.formModel.code || '').trim(),
      name: String(this.formModel.name || '').trim(),
      note: String(this.formModel.note || '').trim(),
      status: Number(this.formModel.status),
    };

    this.masterService.createGroup(payload).subscribe({
      next: () => {
        this.saving = false;
        this.formOpen = false;
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to save attendance group.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete attendance group "${row.code} - ${row.name}"?`)) {
      return;
    }

    this.masterService.deleteGroup(row.id).subscribe({
      next: () => this.load(),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete attendance group.';
      },
    });
  }

  back(): void {
    history.back();
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyForm() {
    return {
      code: '',
      name: '',
      note: '',
      status: 1,
    };
  }
}
