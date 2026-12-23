import { Component, inject, signal } from '@angular/core';
import { AdminService } from '../../../core/services/admin.service';
import {
  EMPLOYER_DOCUMENT_LABELS,
  EmployerFile,
  EmployerProfile
} from '../../../core/models/employer-profile.model';
import { saveBlob } from '../../../core/utils/save-blob.util';
import { ListPageBase } from '../../../shared/base/list-page-base';

@Component({
  selector: 'app-admin-employers',
  standalone: true,
  templateUrl: './admin-employers.component.html'
})
export class AdminEmployersComponent extends ListPageBase {
  private adminService = inject(AdminService);

  employers = signal<EmployerProfile[]>([]);
  readonly documentLabels = EMPLOYER_DOCUMENT_LABELS;

  documents(employer: EmployerProfile): EmployerFile[] {
    return (employer.files ?? []).filter((f) => f.fileType !== 'Image');
  }

  download(doc: EmployerFile) {
    this.adminService.downloadEmployerDocument(doc.id).subscribe({
      next: (blob) => saveBlob(blob, doc.fileName),
      error: () => alert('ดาวน์โหลดเอกสารไม่สำเร็จ')
    });
  }

  constructor() {
    super();
    this.load();
  }

  private load() {
    this.adminService.getPendingEmployers().subscribe({
      next: (employers) => {
        this.employers.set(employers);
        this.isLoading.set(false);
      },
      error: (err) => this.setError(err, 'โหลดรายชื่อผู้ประกอบการไม่สำเร็จ กรุณาลองใหม่')
    });
  }

  verify(id: number) {
    this.adminService.verifyEmployer(id).subscribe({
      next: () => this.employers.update((list) => list.filter((e) => e.id !== id)),
      error: () => alert('ยืนยันตัวตนไม่สำเร็จ กรุณาลองใหม่')
    });
  }

  reject(id: number) {
    if (!confirm('ยืนยันการปฏิเสธการยืนยันตัวตนบริษัทนี้?')) return;

    this.adminService.rejectEmployer(id).subscribe({
      next: () => this.employers.update((list) => list.filter((e) => e.id !== id)),
      error: () => alert('ดำเนินการไม่สำเร็จ กรุณาลองใหม่')
    });
  }
}
