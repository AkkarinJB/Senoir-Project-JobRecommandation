import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { EmployerProfileService } from '../../../core/services/employer-profile.service';
import { CandidateProfileService } from '../../../core/services/candidate-profile.service';
import { AlertService } from '../../../core/services/alert.service';
import {
  EMPLOYER_DOCUMENT_LABELS,
  EmployerFile,
  EmployerFileType,
  EmployerProfile,
  EmployerProfilePayload
} from '../../../core/models/employer-profile.model';
import { BUSINESS_TYPES, INDUSTRY_TYPES } from '../../../core/models/business-types.model';
import { saveBlob } from '../../../core/utils/save-blob.util';
import { extractErrorMessage } from '../../../core/utils/http-error.util';
import { FormPageBase } from '../../../shared/base/form-page-base';

@Component({
  selector: 'app-employer-company-profile',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './employer-company-profile.component.html'
})
export class EmployerCompanyProfileComponent extends FormPageBase {
  private employerProfileService = inject(EmployerProfileService);
  // ใช้ตัวแปลง path รูปเป็น URL เต็มตัวเดียวกับฝั่งผู้หางาน
  private fileUrls = inject(CandidateProfileService);
  private alert = inject(AlertService);

  readonly businessTypes = BUSINESS_TYPES;
  readonly industryTypes = INDUSTRY_TYPES;
  readonly documentTypes: { type: EmployerFileType; label: string }[] = [
    { type: 'BusinessRegistration', label: EMPLOYER_DOCUMENT_LABELS['BusinessRegistration'] },
    { type: 'VatRegistration', label: EMPLOYER_DOCUMENT_LABELS['VatRegistration'] }
  ];

  hasProfile = signal(false);
  isVerified = signal(false);
  logoUrl = signal<string | null>(null);
  files = signal<EmployerFile[]>([]);
  isUploading = signal(false);
  mediaError = signal<string | null>(null);

  form: EmployerProfilePayload = this.emptyForm();

  constructor() {
    super();
    this.load();
  }

  private load(): void {
    this.isLoading.set(true);
    this.employerProfileService.getMyProfile().subscribe({
      next: (profile) => {
        this.apply(profile);
        this.isLoading.set(false);
      },
      // 404 = ยังไม่เคยสร้างข้อมูลบริษัท ไม่ใช่ error จริง แสดงฟอร์มเปล่าให้กรอกใหม่
      error: (err) => {
        if (err.status !== 404) this.setError(err, 'โหลดข้อมูลบริษัทไม่สำเร็จ กรุณารีเฟรชหน้า');
        this.isLoading.set(false);
      }
    });
  }

  private apply(profile: EmployerProfile): void {
    this.hasProfile.set(true);
    this.isVerified.set(profile.isVerified);
    this.logoUrl.set(profile.logoUrl);
    this.files.set(profile.files ?? []);
    this.form = {
      companyName: profile.companyName,
      companyDescription: profile.companyDescription ?? '',
      address: profile.address ?? '',
      website: profile.website ?? '',
      phone: profile.phone ?? '',
      email: profile.email ?? '',
      businessType: profile.businessType ?? '',
      industryType: profile.industryType ?? ''
    };
  }

  private emptyForm(): EmployerProfilePayload {
    return {
      companyName: '',
      companyDescription: '',
      address: '',
      website: '',
      phone: '',
      email: '',
      businessType: '',
      industryType: ''
    };
  }

  submit() {
    this.clearMessages();
    if (!this.form.companyName.trim()) {
      this.errorMessage.set('กรุณากรอกชื่อบริษัท');
      return;
    }
    const email = this.form.email?.trim() || null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorMessage.set('รูปแบบอีเมลไม่ถูกต้อง');
      return;
    }

    this.isSubmitting.set(true);
    // อีเมลว่างต้องส่งเป็น null เพื่อไม่ให้ไม่ผ่านการตรวจรูปแบบฝั่ง API
    const payload: EmployerProfilePayload = { ...this.form, companyName: this.form.companyName.trim(), email };
    const request: Observable<unknown> = this.hasProfile()
      ? this.employerProfileService.updateProfile(payload)
      : this.employerProfileService.createProfile(payload);

    request.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.hasProfile.set(true);
        this.isVerified.set(false);
        this.setSuccess('บันทึกข้อมูลบริษัทสำเร็จ');
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.setError(err, 'บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่');
      }
    });
  }

  async deleteProfile(): Promise<void> {
    const confirmed = await this.alert.confirm({
      title: 'ลบข้อมูลบริษัท?',
      text: 'โลโก้ รูปภาพ เอกสารรับรอง และสถานะยืนยันตัวตนจะถูกลบ (ประกาศงานยังอยู่)',
      confirmText: 'ลบ',
      icon: 'warning'
    });
    if (!confirmed) return;

    this.clearMessages();
    this.employerProfileService.deleteProfile().subscribe({
      next: () => {
        this.hasProfile.set(false);
        this.isVerified.set(false);
        this.logoUrl.set(null);
        this.files.set([]);
        this.form = this.emptyForm();
        this.setSuccess('ลบข้อมูลบริษัทสำเร็จ');
      },
      error: (err) => this.setError(err, 'ลบข้อมูลบริษัทไม่สำเร็จ')
    });
  }

  // ---- โลโก้ รูปภาพ และเอกสาร ----

  images(): EmployerFile[] {
    return this.files().filter((f) => f.fileType === 'Image');
  }

  documentsOf(type: EmployerFileType): EmployerFile[] {
    return this.files().filter((f) => f.fileType === type);
  }

  imageUrl(path: string | null): string | null {
    return this.fileUrls.resolveFileUrl(path);
  }

  private takeFile(event: Event): File | null {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    return file;
  }

  onLogoSelected(event: Event): void {
    const file = this.takeFile(event);
    if (!file) return;

    this.run(this.employerProfileService.uploadLogo(file), 'อัปโหลดโลโก้ไม่สำเร็จ', (res) =>
      this.logoUrl.set(res.logoUrl)
    );
  }

  async removeLogo(): Promise<void> {
    if (!(await this.alert.confirm({ title: 'ลบโลโก้?', confirmText: 'ลบ', icon: 'warning' }))) return;

    this.run(this.employerProfileService.deleteLogo(), 'ลบโลโก้ไม่สำเร็จ', () => this.logoUrl.set(null));
  }

  async onFileSelected(event: Event, type: EmployerFileType): Promise<void> {
    const file = this.takeFile(event);
    if (!file) return;

    if (type !== 'Image') {
      const confirmed = await this.alert.confirm({
        title: 'ยืนยันการอัปโหลดเอกสาร?',
        text: `${file.name} — สถานะจะกลับเป็น "รอการยืนยันตัวตน" จนกว่าผู้ดูแลระบบจะตรวจสอบ`,
        confirmText: 'อัปโหลด'
      });
      if (!confirmed) return;
    }

    this.run(this.employerProfileService.uploadFile(file, type), 'อัปโหลดไฟล์ไม่สำเร็จ', (record) => {
      this.files.update((list) => [record, ...list]);
      if (type !== 'Image') this.isVerified.set(false);
    });
  }

  async removeFile(record: EmployerFile): Promise<void> {
    const confirmed = await this.alert.confirm({
      title: 'ลบไฟล์นี้?',
      text: record.fileType === 'Image' ? record.fileName : `${record.fileName} — ต้องรอการยืนยันตัวตนใหม่`,
      confirmText: 'ลบ',
      icon: 'warning'
    });
    if (!confirmed) return;

    this.run(this.employerProfileService.deleteFile(record.id), 'ลบไฟล์ไม่สำเร็จ', () => {
      this.files.update((list) => list.filter((f) => f.id !== record.id));
      if (record.fileType !== 'Image') this.isVerified.set(false);
    });
  }

  download(record: EmployerFile): void {
    this.run(this.employerProfileService.downloadFile(record.id), 'ดาวน์โหลดไฟล์ไม่สำเร็จ', (blob) =>
      saveBlob(blob, record.fileName)
    );
  }

  private run<T>(request: Observable<T>, fallback: string, onSuccess: (value: T) => void): void {
    this.mediaError.set(null);
    this.isUploading.set(true);
    request.subscribe({
      next: (value) => {
        onSuccess(value);
        this.isUploading.set(false);
      },
      error: (err) => {
        this.mediaError.set(extractErrorMessage(err, fallback));
        this.isUploading.set(false);
      }
    });
  }
}
