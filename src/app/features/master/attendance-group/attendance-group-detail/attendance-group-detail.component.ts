import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AttendanceMasterService } from '../../../../core/services/attendance-master.service';

/**
 * Detail `attendance_group`: edit group (code/name/status/note) + pengelolaan user group.
 *
 * Relasi memakai `user.attendanceGroupId = attendance_group.id` (bukan
 * `attendance_group_member`): tambah user = set `attendanceGroupId`,
 * remove user = `attendanceGroupId = 0`. Satu user hanya boleh di satu group,
 * jadi menambah user yang sudah punya group lain berarti memindahkannya.
 *
 * Form edit group memakai **modal ng-bootstrap** (`<ng-template #groupEditModal let-modal>` +
 * `NgbModal.open`), bukan form inline di halaman.
 */
@Component({
  selector: 'app-attendance-group-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-group-detail.component.html',
  styleUrl: './attendance-group-detail.component.css',
})
export class AttendanceGroupDetailComponent implements OnInit {
  @ViewChild('groupEditModal') groupEditModal!: TemplateRef<any>;

  private readonly masterService = inject(AttendanceMasterService);
  private readonly modalService = inject(NgbModal);
  private readonly route = inject(ActivatedRoute);

  groupId: number | null = null;
  group: any = null;
  members: any[] = [];
  candidates: any[] = [];

  /** `user.id` bertipe varchar (`USR-...`) → seleksi disimpan sebagai string. */
  selectedUserIds: string[] = [];

  /** Seleksi checkbox di tabel "User In This Group" (untuk remove massal). */
  selectedMemberIds: string[] = [];

  loadingGroup = false;
  loadingMembers = false;
  loadingCandidates = false;
  saving = false;
  savingGroup = false;
  removingMembers = false;

  errorMessage = '';
  successMessage = '';
  modalErrorMessage = '';

  memberKeyword = '';
  candidateKeyword = '';

  /** Form edit group (modal) + state modal. */
  modalRef: NgbModalRef | null = null;
  formModel = this.emptyForm();

  ngOnInit(): void {
    const parsedId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(parsedId) || parsedId < 1) {
      this.errorMessage = 'Invalid attendance group id.';
      return;
    }

    this.groupId = parsedId;
    this.loadGroup();
    this.loadMembers();
    this.loadCandidates();
  }

  // --- data ---------------------------------------------------------------

  loadGroup(): void {
    if (this.groupId === null) {
      return;
    }

    this.loadingGroup = true;

    this.masterService.getGroup(this.groupId).subscribe({
      next: (response) => {
        this.loadingGroup = false;
        this.group = response?.data || null;
      },
      error: (error) => {
        this.loadingGroup = false;
        this.errorMessage = error?.error?.message || 'Failed to load attendance group.';
      },
    });
  }

  loadMembers(): void {
    if (this.groupId === null) {
      return;
    }

    this.loadingMembers = true;

    this.masterService.listGroupUsers(this.groupId, { keyword: this.memberKeyword }).subscribe({
      next: (response) => {
        this.loadingMembers = false;
        this.members = Array.isArray(response?.data) ? response.data : [];

        // Buang pilihan yang tidak lagi tampil (sudah di-remove / tidak cocok keyword).
        const visibleIds = new Set(this.members.map((row) => String(row.id)));
        this.selectedMemberIds = this.selectedMemberIds.filter((id) => visibleIds.has(id));
      },
      error: (error) => {
        this.loadingMembers = false;
        this.members = [];
        this.selectedMemberIds = [];
        this.errorMessage = error?.error?.message || 'Failed to load user of this group.';
      },
    });
  }

  /**
   * Pilihan "Add User" diambil sekali (semua user internal yang belum ada di
   * group ini) lalu difilter di browser — supaya pilihan checkbox tetap utuh
   * saat admin mengetik pencarian.
   */
  loadCandidates(): void {
    if (this.groupId === null) {
      return;
    }

    this.loadingCandidates = true;

    this.masterService.listAssignableUsers(this.groupId).subscribe({
      next: (response) => {
        this.loadingCandidates = false;
        this.candidates = Array.isArray(response?.data) ? response.data : [];

        // Buang pilihan yang sudah tidak tersedia (mis. baru saja ditambahkan).
        const availableIds = new Set(this.candidates.map((user) => String(user.id)));
        this.selectedUserIds = this.selectedUserIds.filter((id) => availableIds.has(id));
      },
      error: (error) => {
        this.loadingCandidates = false;
        this.candidates = [];
        this.errorMessage = error?.error?.message || 'Failed to load available user.';
      },
    });
  }

  refresh(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.loadGroup();
    this.loadMembers();
    this.loadCandidates();
  }

  // --- form edit group (modal) --------------------------------------------

  openEditForm(): void {
    if (!this.group) {
      return;
    }

    this.formModel = {
      code: this.group.code || '',
      name: this.group.name || '',
      note: this.group.note || '',
      status: Number(this.group.status) === 0 ? 0 : 1,
    };
    this.modalErrorMessage = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.openGroupEditModal();
  }

  /** Buka modal edit; `backdrop: 'static'` + `keyboard: false` agar tidak tertutup klik luar. */
  private openGroupEditModal(): void {
    this.modalRef = this.modalService.open(this.groupEditModal, {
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
    this.savingGroup = false;
  }

  /** Simpan perubahan master group (`PUT /attendance-group/:id`). */
  saveGroup(form: NgForm): void {
    if (this.groupId === null || form.invalid || this.savingGroup) {
      return;
    }

    this.savingGroup = true;
    this.modalErrorMessage = '';

    const payload = {
      code: String(this.formModel.code || '').trim(),
      name: String(this.formModel.name || '').trim(),
      note: String(this.formModel.note || '').trim(),
      status: Number(this.formModel.status),
    };

    this.masterService.updateGroup(this.groupId, payload).subscribe({
      next: () => {
        this.savingGroup = false;
        this.modalRef?.close();
        this.successMessage = 'Attendance group updated.';
        this.loadGroup();
      },
      error: (error) => {
        // Error simpan (mis. code duplikat) tampil di dalam modal, bukan di halaman.
        this.savingGroup = false;
        this.modalErrorMessage = error?.error?.message || 'Failed to update attendance group.';
      },
    });
  }

  // --- panel "Add User" ---------------------------------------------------

  get filteredCandidates(): any[] {
    const keyword = this.candidateKeyword.trim().toLowerCase();

    if (!keyword) {
      return this.candidates;
    }

    return this.candidates.filter((user) =>
      [
        user.id,
        user.email,
        user.firstName,
        user.lastName,
        user.division,
        user.position,
        user.currentGroupCode,
        user.currentGroupName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    );
  }

  get allVisibleSelected(): boolean {
    const visible = this.filteredCandidates;
    return visible.length > 0 && visible.every((user) => this.isSelected(user.id));
  }

  get selectedCount(): number {
    return this.selectedUserIds.length;
  }

  isSelected(userId: any): boolean {
    return this.selectedUserIds.includes(String(userId));
  }

  toggleSelection(userId: any, checked: boolean): void {
    const id = String(userId);

    if (checked) {
      if (!this.selectedUserIds.includes(id)) {
        this.selectedUserIds = [...this.selectedUserIds, id];
      }

      return;
    }

    this.selectedUserIds = this.selectedUserIds.filter((selected) => selected !== id);
  }

  selectAllVisible(checked: boolean): void {
    const visibleIds = this.filteredCandidates.map((user) => String(user.id));

    if (checked) {
      const merged = new Set([...this.selectedUserIds, ...visibleIds]);
      this.selectedUserIds = Array.from(merged);
      return;
    }

    this.selectedUserIds = this.selectedUserIds.filter((id) => !visibleIds.includes(id));
  }

  clearSelection(): void {
    this.selectedUserIds = [];
  }

  addSelected(): void {
    if (this.groupId === null || this.saving || !this.selectedUserIds.length) {
      return;
    }

    const total = this.selectedUserIds.length;
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.masterService.assignGroupUsers(this.groupId, [...this.selectedUserIds]).subscribe({
      next: () => {
        this.saving = false;
        this.selectedUserIds = [];
        this.successMessage = `${total} user(s) added to this attendance group.`;
        this.loadGroup();
        this.loadMembers();
        this.loadCandidates();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to add user to attendance group.';
      },
    });
  }

  // --- tabel "User In This Group" (checkbox + remove massal) --------------

  get allVisibleMembersSelected(): boolean {
    return this.members.length > 0 && this.members.every((row) => this.isMemberSelected(row.id));
  }

  get selectedMemberCount(): number {
    return this.selectedMemberIds.length;
  }

  isMemberSelected(userId: any): boolean {
    return this.selectedMemberIds.includes(String(userId));
  }

  toggleMemberSelection(userId: any, checked: boolean): void {
    const id = String(userId);

    if (checked) {
      if (!this.selectedMemberIds.includes(id)) {
        this.selectedMemberIds = [...this.selectedMemberIds, id];
      }

      return;
    }

    this.selectedMemberIds = this.selectedMemberIds.filter((selected) => selected !== id);
  }

  /** `Select all shown` — berlaku untuk semua baris yang sedang tampil (hasil search server-side). */
  selectAllMembers(checked: boolean): void {
    const visibleIds = this.members.map((row) => String(row.id));

    if (checked) {
      const merged = new Set([...this.selectedMemberIds, ...visibleIds]);
      this.selectedMemberIds = Array.from(merged);
      return;
    }

    this.selectedMemberIds = this.selectedMemberIds.filter((id) => !visibleIds.includes(id));
  }

  clearMemberSelection(): void {
    this.selectedMemberIds = [];
  }

  /**
   * Keluarkan user terpilih dari group (`DELETE /attendance-group/:id/users/:userId`
   * per user, dijalankan paralel dengan `forkJoin`). Kegagalan satu user tidak
   * membatalkan yang lain — jumlah gagal dilaporkan di alert.
   */
  removeSelectedMembers(): void {
    if (this.groupId === null || this.removingMembers || !this.selectedMemberIds.length) {
      return;
    }

    const groupId = this.groupId;
    const userIds = [...this.selectedMemberIds];

    if (!confirm(`Remove ${userIds.length} selected user(s) from this attendance group?`)) {
      return;
    }

    this.removingMembers = true;
    this.errorMessage = '';
    this.successMessage = '';

    const requests = userIds.map((userId) =>
      this.masterService.removeGroupUser(groupId, userId).pipe(
        map(() => true),
        catchError(() => of(false))
      )
    );

    forkJoin(requests).subscribe({
      next: (results) => {
        this.removingMembers = false;

        const removed = results.filter((ok) => ok).length;
        const failed = results.length - removed;

        this.selectedMemberIds = [];

        if (removed) {
          this.successMessage = `${removed} user(s) removed from this attendance group.`;
        }

        if (failed) {
          this.errorMessage = `${failed} user(s) could not be removed. Please refresh and try again.`;
        }

        this.loadGroup();
        this.loadMembers();
        this.loadCandidates();
      },
      error: () => {
        this.removingMembers = false;
        this.errorMessage = 'Failed to remove user from attendance group.';
      },
    });
  }

  // --- helper tampilan ----------------------------------------------------

  userLabel(row: any): string {
    const fullName = `${row?.firstName || ''} ${row?.lastName || ''}`.trim();
    return fullName || row?.email || row?.id || '-';
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  trackByUserId(_: number, row: any): any {
    return row?.id;
  }

  /** Aksi back WAJIB `history.back()` (aturan keras, lihat AGENT/agent-absen-admin.md). */
  back(): void {
    history.back();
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
