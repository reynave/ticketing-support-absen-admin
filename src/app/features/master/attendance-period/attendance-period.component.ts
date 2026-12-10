import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_period` — periode absensi (cutoff) + lock payroll.
 * Close/reopen dilakukan lewat `PUT { isClosed }` (bukan endpoint khusus).
 */
@Component({
  selector: 'app-attendance-period',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-period.component.html',
  styleUrl: './attendance-period.component.css',
})
export class AttendancePeriodComponent implements OnInit {
  private readonly masterService = inject(AttendanceMasterService);

  rows: any[] = [];
  loading = false;
  saving = false;
  errorMessage = '';

  formOpen = false;
  editingId: number | null = null;

  filter = {
    isClosed: '',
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
      .listPeriods({
        isClosed: this.filter.isClosed,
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
          this.errorMessage = error?.error?.message || 'Failed to load attendance period.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { isClosed: '', keyword: '' };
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
      periodCode: row.periodCode || '',
      startDate: row.startDate ? String(row.startDate).slice(0, 10) : '',
      endDate: row.endDate ? String(row.endDate).slice(0, 10) : '',
      isClosed: this.isClosed(row) ? 1 : 0,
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
      periodCode: String(this.formModel.periodCode || '').trim() || null,
      startDate: this.formModel.startDate,
      endDate: this.formModel.endDate,
      isClosed: Number(this.formModel.isClosed),
    };

    const request = this.editingId
      ? this.masterService.updatePeriod(this.editingId, payload)
      : this.masterService.createPeriod(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.formOpen = false;
        this.editingId = null;
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to save attendance period.';
      },
    });
  }

  toggleClosed(row: any): void {
    const nextValue = this.isClosed(row) ? 0 : 1;
    const action = nextValue ? 'close' : 'reopen';

    if (!confirm(`Are you sure you want to ${action} period ${row.periodCode}?`)) {
      return;
    }

    this.masterService.updatePeriod(row.id, { isClosed: nextValue }).subscribe({
      next: () => this.load(),
      error: (error) => {
        this.errorMessage = error?.error?.message || `Failed to ${action} period.`;
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete period ${row.periodCode}?`)) {
      return;
    }

    this.masterService.deletePeriod(row.id).subscribe({
      next: () => this.load(),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete period.';
      },
    });
  }

  back(): void {
    history.back();
  }

  isClosed(row: any): boolean {
    return Number(row?.isClosed) === 1;
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyForm() {
    return {
      periodCode: '',
      startDate: '',
      endDate: '',
      isClosed: 0,
    };
  }
}
