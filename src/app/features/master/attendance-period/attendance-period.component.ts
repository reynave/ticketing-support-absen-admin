import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_period` — periode absensi (cutoff) + lock payroll.
 * Close/reopen dilakukan lewat `PUT { isClosed }` (bukan endpoint khusus).
 *
 * Form create/edit memakai **modal ng-bootstrap** (`<ng-template #periodModal let-modal>` +
 * `NgbModal.open`), bukan form inline di atas tabel.
 */
@Component({
  selector: 'app-attendance-period',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-period.component.html',
  styleUrl: './attendance-period.component.css',
})
export class AttendancePeriodComponent implements OnInit {
  @ViewChild('periodModal') periodModal!: TemplateRef<any>;

  private readonly masterService = inject(AttendanceMasterService);
  private readonly modalService = inject(NgbModal);

  rows: any[] = [];
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  modalErrorMessage = '';

  editingId: number | null = null;
  modalRef: NgbModalRef | null = null;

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
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  openEdit(row: any): void {
    this.editingId = Number(row.id);
    this.formModel = {
      periodCode: row.periodCode || '',
      startDate: row.startDate ? String(row.startDate).slice(0, 10) : '',
      endDate: row.endDate ? String(row.endDate).slice(0, 10) : '',
      isClosed: this.isClosed(row) ? 1 : 0,
    };
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  /** Buka modal form create/edit; `backdrop: 'static'` + `keyboard: false` agar tidak tertutup klik luar. */
  private openModal(): void {
    this.modalRef = this.modalService.open(this.periodModal, {
      centered: true,
      backdrop: 'static',
      keyboard: false,
      size: 'lg',
    });

    // `result` reject saat modal di-dismiss → tangani dua-duanya agar tidak jadi unhandled rejection.
    this.modalRef.result.then(
      () => this.resetModalState(),
      () => this.resetModalState()
    );
  }

  private resetModalState(): void {
    this.modalRef = null;
    this.editingId = null;
    this.saving = false;
  }

  save(form: NgForm): void {
    if (form.invalid || this.saving) {
      return;
    }

    this.saving = true;
    this.modalErrorMessage = '';

    const isEdit = this.editingId !== null;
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
        this.modalRef?.close();
        this.successMessage = isEdit ? 'Attendance period updated.' : 'Attendance period created.';
        this.load();
      },
      error: (error) => {
        // Error simpan (mis. rentang tanggal bentrok) tampil di dalam modal, bukan di halaman.
        this.saving = false;
        this.modalErrorMessage = error?.error?.message || 'Failed to save attendance period.';
      },
    });
  }

  toggleClosed(row: any): void {
    const nextValue = this.isClosed(row) ? 0 : 1;
    const action = nextValue ? 'close' : 'reopen';

    if (!confirm(`Are you sure you want to ${action} period ${row.periodCode}?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.updatePeriod(row.id, { isClosed: nextValue }).subscribe({
      next: () => {
        this.successMessage = nextValue ? 'Attendance period closed.' : 'Attendance period reopened.';
        this.load();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || `Failed to ${action} period.`;
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete period ${row.periodCode}?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.deletePeriod(row.id).subscribe({
      next: () => {
        this.successMessage = 'Attendance period deleted.';
        this.load();
      },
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
