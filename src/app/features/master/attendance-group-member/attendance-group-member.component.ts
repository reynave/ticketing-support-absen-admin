import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_group_member` — list + form create/update + soft delete.
 * Dropdown group diambil dari `/attendance-group`, dropdown user dari `/user` (internal).
 * Form create/edit memakai **modal ng-bootstrap** (`<ng-template #memberModal let-modal>` +
 * `NgbModal.open`), bukan form inline di atas tabel.
 */
@Component({
  selector: 'app-attendance-group-member',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-group-member.component.html',
  styleUrl: './attendance-group-member.component.css',
})
export class AttendanceGroupMemberComponent implements OnInit {
  @ViewChild('memberModal') memberModal!: TemplateRef<any>;

  private readonly masterService = inject(AttendanceMasterService);
  private readonly modalService = inject(NgbModal);

  rows: any[] = [];
  groups: any[] = [];
  users: any[] = [];

  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  modalErrorMessage = '';

  editingId: number | null = null;
  modalRef: NgbModalRef | null = null;

  filter = {
    groupId: '',
    userId: '',
    activeOnly: false,
    keyword: '',
  };

  formModel = this.emptyForm();

  ngOnInit(): void {
    this.loadLookups();
    this.load();
  }

  loadLookups(): void {
    this.masterService.listGroups({ status: 1 }).subscribe({
      next: (response) => {
        this.groups = Array.isArray(response?.data) ? response.data : [];
      },
      error: () => {
        this.groups = [];
      },
    });

    this.masterService.listInternalUsers().subscribe({
      next: (response) => {
        this.users = Array.isArray(response?.data) ? response.data : [];
      },
      error: () => {
        this.users = [];
      },
    });
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.masterService
      .listGroupMembers({
        groupId: this.filter.groupId,
        userId: this.filter.userId,
        activeOnly: this.filter.activeOnly ? 1 : '',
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
          this.errorMessage = error?.error?.message || 'Failed to load group members.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { groupId: '', userId: '', activeOnly: false, keyword: '' };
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
      groupId: row.groupId === null || row.groupId === undefined ? null : Number(row.groupId),
      userId: row.userId || '',
      approverUserId: row.approverUserId || '',
      validFrom: row.validFrom ? String(row.validFrom).slice(0, 10) : '',
      validTo: row.validTo ? String(row.validTo).slice(0, 10) : '',
      status: Number(row.status) === 0 ? 0 : 1,
    };
    this.modalErrorMessage = '';
    this.successMessage = '';
    this.openModal();
  }

  /** Buka modal form create/edit; `backdrop: 'static'` + `keyboard: false` agar tidak tertutup klik luar. */
  private openModal(): void {
    this.modalRef = this.modalService.open(this.memberModal, {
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
      groupId: Number(this.formModel.groupId),
      userId: this.formModel.userId,
      approverUserId: this.formModel.approverUserId || '',
      validFrom: this.formModel.validFrom || null,
      validTo: this.formModel.validTo || null,
      status: Number(this.formModel.status),
    };

    const request = this.editingId
      ? this.masterService.updateGroupMember(this.editingId, payload)
      : this.masterService.createGroupMember(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.modalRef?.close();
        this.successMessage = isEdit ? 'Group member updated.' : 'Group member created.';
        this.load();
      },
      error: (error) => {
        // Error simpan (mis. user sudah terdaftar di group) tampil di dalam modal, bukan di halaman.
        this.saving = false;
        this.modalErrorMessage = error?.error?.message || 'Failed to save group member.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Remove member "${row.userName || row.userId}" from group ${row.groupCode || row.groupId}?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.deleteGroupMember(row.id).subscribe({
      next: () => {
        this.successMessage = 'Group member deleted.';
        this.load();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete group member.';
      },
    });
  }

  back(): void {
    history.back();
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  userLabel(user: any): string {
    const name = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
    return name ? `${name} (${user.id})` : String(user?.id || '');
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private emptyForm() {
    return {
      groupId: null as number | null,
      userId: '',
      approverUserId: '',
      validFrom: '',
      validTo: '',
      status: 1,
    };
  }
}
