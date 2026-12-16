import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_group` — list + create/edit (modal) + soft delete.
 * Form create/edit memakai **modal ng-bootstrap** (`<ng-template #groupModal let-modal>` +
 * `NgbModal.open`), bukan form inline di atas tabel.
 *
 * Tombol `Detail` tetap membuka `/master/attendance-group/:id` untuk pengelolaan
 * user group (tambah/hapus user) — di halaman itu edit group juga lewat modal.
 */
@Component({
  selector: 'app-attendance-group',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-group.component.html',
  styleUrl: './attendance-group.component.css',
})
export class AttendanceGroupComponent implements OnInit {
  @ViewChild('groupModal') groupModal!: TemplateRef<any>;

  private readonly masterService = inject(AttendanceMasterService);
  private readonly modalService = inject(NgbModal);
  private readonly router = inject(Router);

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
    this.editingId = null;
    this.formModel = this.emptyForm();
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  openEdit(row: any): void {
    this.editingId = Number(row.id);
    this.formModel = {
      code: row.code || '',
      name: row.name || '',
      note: row.note || '',
      status: Number(row.status) === 0 ? 0 : 1,
    };
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  /** Buka modal form create/edit; `backdrop: 'static'` + `keyboard: false` agar tidak tertutup klik luar. */
  private openModal(): void {
    this.modalRef = this.modalService.open(this.groupModal, {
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

  /** Buka halaman detail group (edit group + tambah/hapus user group). */
  openDetail(row: any): void {
    this.router.navigate(['/master/attendance-group', row.id]);
  }

  save(form: NgForm): void {
    if (form.invalid || this.saving) {
      return;
    }

    this.saving = true;
    this.modalErrorMessage = '';

    const isEdit = this.editingId !== null;
    const payload = {
      code: String(this.formModel.code || '').trim(),
      name: String(this.formModel.name || '').trim(),
      note: String(this.formModel.note || '').trim(),
      status: Number(this.formModel.status),
    };

    const request = this.editingId
      ? this.masterService.updateGroup(this.editingId, payload)
      : this.masterService.createGroup(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.modalRef?.close();
        this.successMessage = isEdit ? 'Attendance group updated.' : 'Attendance group created.';
        this.load();
      },
      error: (error) => {
        // Error simpan (mis. code duplikat) tampil di dalam modal, bukan di halaman.
        this.saving = false;
        this.modalErrorMessage = error?.error?.message || 'Failed to save attendance group.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete attendance group "${row.code} - ${row.name}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.deleteGroup(row.id).subscribe({
      next: () => {
        this.successMessage = 'Attendance group deleted.';
        this.load();
      },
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
