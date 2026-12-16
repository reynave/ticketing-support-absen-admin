import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_reason` — alasan telat / pulang cepat / koreksi.
 * Kolom `category` sudah dihapus dari tabel, jadi daftar tidak lagi dikelompokkan.
 *
 * Form create/edit memakai **modal ng-bootstrap** (`<ng-template #reasonModal let-modal>` +
 * `NgbModal.open`), bukan form inline di atas tabel.
 */
@Component({
  selector: 'app-attendance-reason',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-reason.component.html',
  styleUrl: './attendance-reason.component.css',
})
export class AttendanceReasonComponent implements OnInit {
  @ViewChild('reasonModal') reasonModal!: TemplateRef<any>;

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
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  openEdit(row: any): void {
    this.editingId = Number(row.id);
    this.formModel = {
      name: row.name || '',
      requireNote: Number(row.requireNote) === 1 ? 1 : 0,
      sortOrder: Number(row.sortOrder ?? 0),
      status: Number(row.status) === 0 ? 0 : 1,
    };
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  /** Buka modal form create/edit; `backdrop: 'static'` + `keyboard: false` agar tidak tertutup klik luar. */
  private openModal(): void {
    this.modalRef = this.modalService.open(this.reasonModal, {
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
        this.modalRef?.close();
        this.successMessage = isEdit ? 'Attendance reason updated.' : 'Attendance reason created.';
        this.load();
      },
      error: (error) => {
        // Error simpan tampil di dalam modal, bukan di halaman.
        this.saving = false;
        this.modalErrorMessage = error?.error?.message || 'Failed to save attendance reason.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete reason "${row.name}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.deleteReason(row.id).subscribe({
      next: () => {
        this.successMessage = 'Attendance reason deleted.';
        this.load();
      },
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
