import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_reason` — alasan telat / pulang cepat / koreksi.
 * Kolom `category` sudah dihapus dari tabel, jadi daftar tidak lagi dikelompokkan.
 */
@Component({
  selector: 'app-attendance-reason',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-reason.component.html',
  styleUrl: './attendance-reason.component.css',
})
export class AttendanceReasonComponent implements OnInit {
  private readonly masterService = inject(AttendanceMasterService);

  rows: any[] = [];
  loading = false;
  saving = false;
  errorMessage = '';

  formOpen = false;
  editingId: number | null = null;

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
      .listReasons({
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
          this.errorMessage = error?.error?.message || 'Failed to load attendance reasons.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { status: '', keyword: '' };
    this.load();
  }

  openCreate(): void {
    this.editingId = null;
    this.formModel = this.emptyForm();
    this.formOpen = true;
    this.errorMessage = '';
  }

  openEdit(row: any): void {
    this.editingId = Number(row.id);
    this.formModel = {
      name: row.name || '',
      requireNote: Number(row.requireNote) === 1 ? 1 : 0,
      sortOrder: Number(row.sortOrder ?? 0),
      status: Number(row.status) === 0 ? 0 : 1,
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
    if (form.invalid || this.saving) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    const payload = {
      name: String(this.formModel.name || '').trim(),
      requireNote: Number(this.formModel.requireNote),
      sortOrder: Number(this.formModel.sortOrder),
      status: Number(this.formModel.status),
    };

    const request = this.editingId
      ? this.masterService.updateReason(this.editingId, payload)
      : this.masterService.createReason(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.formOpen = false;
        this.editingId = null;
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to save attendance reason.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete reason "${row.name}"?`)) {
      return;
    }

    this.masterService.deleteReason(row.id).subscribe({
      next: () => this.load(),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete attendance reason.';
      },
    });
  }

  back(): void {
    history.back();
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  requiresNote(value: any): boolean {
    return Number(value) === 1;
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyForm() {
    return {
      name: '',
      requireNote: 0,
      sortOrder: 0,
      status: 1,
    };
  }
}
