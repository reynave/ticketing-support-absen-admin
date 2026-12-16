import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { AttendanceMasterService } from '../../core/services/attendance-master.service';

/**
 * Master data `holiday` — hari libur nasional, cuti bersama, libur perusahaan,
 * dan hari kerja khusus (masuk di akhir pekan).
 * Tabel `holiday` tidak punya kolom `presence` → Delete = hard delete;
 * `holidayDate` unik sehingga tanggal duplikat dibalas `409`.
 * Form create/edit memakai **modal ng-bootstrap** (`<ng-template #holidayModal>` +
 * `NgbModal.open`), bukan form inline di atas tabel.
 */
@Component({
  selector: 'app-holiday',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './holiday.component.html',
  styleUrl: './holiday.component.css',
})
export class HolidayComponent implements OnInit {
  @ViewChild('holidayModal') holidayModal!: TemplateRef<any>;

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
    year: '',
    dayType: '',
    status: '',
    keyword: '',
  };

  formModel = this.emptyForm();

  readonly dayTypeOptions = [
    { value: 1, label: 'National Holiday' },
    { value: 2, label: 'Collective Leave' },
    { value: 3, label: 'Company Holiday' },
    { value: 4, label: 'Special Working Day' },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.masterService
      .listHolidays({
        year: this.filter.year,
        dayType: this.filter.dayType,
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
          this.errorMessage = error?.error?.message || 'Failed to load holidays.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { year: '', dayType: '', status: '', keyword: '' };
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
      holidayDate: this.formatDate(row.holidayDate),
      name: row.name || '',
      dayType: Number(row.dayType) || 1,
      deductLeave: Number(row.deductLeave) === 1 ? 1 : 0,
      note: row.note || '',
      status: Number(row.status) === 0 ? 0 : 1,
    };
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  /** Buka modal form create/edit; `backdrop: 'static'` + `keyboard: false` agar tidak tertutup klik luar. */
  private openModal(): void {
    this.modalRef = this.modalService.open(this.holidayModal, {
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
      holidayDate: this.formModel.holidayDate,
      name: String(this.formModel.name || '').trim(),
      dayType: Number(this.formModel.dayType),
      deductLeave: Number(this.formModel.deductLeave),
      note: String(this.formModel.note || '').trim(),
      status: Number(this.formModel.status),
    };

    const request = this.editingId
      ? this.masterService.updateHoliday(this.editingId, payload)
      : this.masterService.createHoliday(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.modalRef?.close();
        this.successMessage = isEdit ? 'Holiday updated.' : 'Holiday created.';
        this.load();
      },
      error: (error) => {
        // Error simpan (mis. 409 tanggal duplikat) tampil di dalam modal, bukan di halaman.
        this.saving = false;
        this.modalErrorMessage = error?.error?.message || 'Failed to save holiday.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete holiday "${row.name}" on ${this.formatDate(row.holidayDate)}?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.deleteHoliday(row.id).subscribe({
      next: () => {
        this.successMessage = 'Holiday deleted.';
        this.load();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete holiday.';
      },
    });
  }

  back(): void {
    history.back();
  }

  dayTypeLabel(value: any): string {
    const option = this.dayTypeOptions.find((item) => item.value === Number(value));
    return option ? option.label : '-';
  }

  dayTypeBadgeClass(value: any): string {
    switch (Number(value)) {
      case 1:
        return 'text-bg-danger';
      case 2:
        return 'text-bg-warning';
      case 3:
        return 'text-bg-info';
      case 4:
        return 'text-bg-success';
      default:
        return 'text-bg-secondary';
    }
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  isDeductLeave(value: any): boolean {
    return Number(value) === 1;
  }

  formatDate(value: any): string {
    return value ? String(value).slice(0, 10) : '';
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyForm() {
    return {
      holidayDate: '',
      name: '',
      dayType: 1,
      deductLeave: 0,
      note: '',
      status: 1,
    };
  }
}
