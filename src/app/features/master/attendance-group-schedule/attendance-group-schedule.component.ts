import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AttendanceMasterService } from '../../../core/services/attendance-master.service';

/**
 * Master data `attendance_group_schedule` — jadwal kerja per group.
 * `workDays` dikirim sebagai string ISO weekday (`1,2,3,4,5`) sesuai kontrak backend.
 */
@Component({
  selector: 'app-attendance-group-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-group-schedule.component.html',
  styleUrl: './attendance-group-schedule.component.css',
})
export class AttendanceGroupScheduleComponent implements OnInit {
  private readonly masterService = inject(AttendanceMasterService);

  readonly weekDays = [
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' },
    { value: 7, label: 'Sun' },
  ];

  rows: any[] = [];
  groups: any[] = [];

  loading = false;
  saving = false;
  errorMessage = '';

  formOpen = false;
  editingId: number | null = null;

  filter = {
    groupId: '',
    status: '',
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
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.masterService
      .listGroupSchedules({
        groupId: this.filter.groupId,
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
          this.errorMessage = error?.error?.message || 'Failed to load group schedules.';
        },
      });
  }

  resetFilter(): void {
    this.filter = { groupId: '', status: '', keyword: '' };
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
      name: row.name || '',
      workDays: String(row.workDays || '')
        .split(',')
        .map((part) => Number(part.trim()))
        .filter((day) => Number.isInteger(day) && day >= 1 && day <= 7),
      startTime: this.toTimeInput(row.startTime),
      endTime: this.toTimeInput(row.endTime),
      graceUntilTime: this.toTimeInput(row.graceUntilTime),
      latestEndTime: this.toTimeInput(row.latestEndTime),
      requiredMinutes: Number(row.requiredMinutes ?? 540),
      breakMinutes: Number(row.breakMinutes ?? 60),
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

  toggleWorkDay(day: number): void {
    const index = this.formModel.workDays.indexOf(day);

    if (index >= 0) {
      this.formModel.workDays.splice(index, 1);
    } else {
      this.formModel.workDays.push(day);
      this.formModel.workDays.sort((a, b) => a - b);
    }
  }

  isWorkDaySelected(day: number): boolean {
    return this.formModel.workDays.includes(day);
  }

  save(form: NgForm): void {
    if (form.invalid || this.saving) {
      return;
    }

    if (!this.formModel.workDays.length) {
      this.errorMessage = 'Select at least one work day.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    const payload = {
      groupId: Number(this.formModel.groupId),
      name: String(this.formModel.name || '').trim(),
      workDays: this.formModel.workDays.join(','),
      startTime: this.formModel.startTime,
      endTime: this.formModel.endTime,
      graceUntilTime: this.formModel.graceUntilTime,
      latestEndTime: this.formModel.latestEndTime,
      requiredMinutes: Number(this.formModel.requiredMinutes),
      breakMinutes: Number(this.formModel.breakMinutes),
      validFrom: this.formModel.validFrom || null,
      validTo: this.formModel.validTo || null,
      status: Number(this.formModel.status),
    };

    const request = this.editingId
      ? this.masterService.updateGroupSchedule(this.editingId, payload)
      : this.masterService.createGroupSchedule(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.formOpen = false;
        this.editingId = null;
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error?.error?.message || 'Failed to save group schedule.';
      },
    });
  }

  remove(row: any): void {
    if (!confirm(`Delete schedule "${row.name || row.groupCode}"?`)) {
      return;
    }

    this.masterService.deleteGroupSchedule(row.id).subscribe({
      next: () => this.load(),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete group schedule.';
      },
    });
  }

  back(): void {
    history.back();
  }

  isActive(value: any): boolean {
    return Number(value) === 1;
  }

  workDaysLabel(value: any): string {
    const days = String(value || '')
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((day) => Number.isInteger(day) && day >= 1 && day <= 7);

    if (!days.length) {
      return '-';
    }

    return days
      .sort((a, b) => a - b)
      .map((day) => this.weekDays.find((item) => item.value === day)?.label || String(day))
      .join(', ');
  }

  timeLabel(value: any): string {
    return value ? String(value).slice(0, 5) : '-';
  }

  trackById(_: number, row: any): any {
    return row?.id;
  }

  private toTimeInput(value: any): string {
    return value ? String(value).slice(0, 5) : '';
  }

  private emptyForm() {
    return {
      groupId: null as number | null,
      name: '',
      workDays: [1, 2, 3, 4, 5] as number[],
      startTime: '08:30',
      endTime: '17:30',
      graceUntilTime: '09:00',
      latestEndTime: '18:00',
      requiredMinutes: 540,
      breakMinutes: 60,
      validFrom: '',
      validTo: '',
      status: 1,
    };
  }

}
