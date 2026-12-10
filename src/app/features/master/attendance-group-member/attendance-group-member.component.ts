import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_group_member` — list + form create/update + soft delete.
 * Dropdown group diambil dari `/attendance-group`, dropdown user dari `/user` (internal).
 */
@Component({
  selector: 'app-attendance-group-member',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-group-member.component.html',
  styleUrl: './attendance-group-member.component.css',
})
export class AttendanceGroupMemberComponent implements OnInit {
  private readonly masterService = inject(AttendanceMasterService);

  rows: any[] = [];
  groups: any[] = [];
  users: any[] = [];

  loading = false;
  saving = false;
  errorMessage = '';

  formOpen = false;
  editingId: number | null = null;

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
    this.formOpen = true;
    this.errorMessage = '';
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
        this.formOpen = false;
        this.editingId = null;
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to save group member.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Remove member "${row.userName || row.userId}" from group ${row.groupCode || row.groupId}?`)) {
      return;
    }

    this.masterService.deleteGroupMember(row.id).subscribe({
      next: () => this.load(),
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
