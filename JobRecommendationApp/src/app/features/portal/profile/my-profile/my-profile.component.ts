import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidateProfileService } from '../../../../core/services/candidate-profile.service';
import {
  CandidateDocument,
  CandidateProfile,
  CandidateProfilePayload,
  DocumentType,
  WorkExperience,
  WorkExperiencePayload
} from '../../../../core/models/candidate-profile.model';
import { Skill } from '../../../../core/models/skill.model';
import { SkillChipSelectComponent } from '../../../../shared/skill-chip-select/skill-chip-select.component';
import { FormPageBase } from '../../../../shared/base/form-page-base';
import { extractErrorMessage } from '../../../../core/utils/http-error.util';
import { UDON_THANI_DISTRICTS } from '../../../../core/models/districts.model';
import { EDUCATION_LEVELS } from '../../../../core/models/educations.model';



@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, SkillChipSelectComponent],
  templateUrl: './my-profile.component.html'
})
export class MyProfileComponent extends FormPageBase {
  private candidateProfileService = inject(CandidateProfileService);

  readonly districts = UDON_THANI_DISTRICTS;
  readonly educationLevels = EDUCATION_LEVELS;
  readonly documentTypes: readonly DocumentType[] = ['Resume', 'CV', 'Portfolio'];

  hasProfile = signal(false);
  isEditing = signal(false);
  savedProfile = signal<CandidateProfile | null>(null);
  legacyLocation = signal<string | null>(null);
  selectedSkills: Skill[] = [];

  isUploadingAvatar = signal(false);
  isUploadingDoc = signal(false);
  selectedDocumentType: DocumentType = 'Resume';
  mediaError = signal<string | null>(null);

  isExpFormOpen = signal(false);
  editingExpId = signal<number | null>(null);
  isSavingExp = signal(false);
  expError = signal<string | null>(null);
  expForm: WorkExperiencePayload = this.emptyExpForm();

  form: CandidateProfilePayload = {
    fullName: '',
    phone: '',
    dateOfBirth: null,
    educationLevel: '',
    bio: '',
    skillIds: [],
    expectedSalary: 0,
    experienceYears: 0,
    preferredLocation: '',
    isSearchable: false
  };

  constructor() {
    super();
    this.loadProfile();
  }

  private loadProfile(): void {
    this.isLoading.set(true);
    this.candidateProfileService.getMyProfile().subscribe({
      next: (profile) => {
        this.hasProfile.set(true);
        this.isEditing.set(false);
        this.savedProfile.set(profile);
        this.syncFormFromProfile(profile);
        this.isLoading.set(false);
      },
      error: () => {
        this.hasProfile.set(false);
        this.isEditing.set(true);
        this.isLoading.set(false);
      }
    });
  }

  private syncFormFromProfile(profile: CandidateProfile): void {
    const location = profile.preferredLocation?.trim() ?? '';
    this.legacyLocation.set(location && !this.districts.includes(location) ? location : null);
    this.selectedSkills = [...profile.skills];
    this.form = {
      fullName: profile.fullName,
      phone: profile.phone ?? '',
      dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.substring(0, 10) : null,
      educationLevel: profile.educationLevel ?? '',
      bio: profile.bio ?? '',
      skillIds: profile.skills.map((s) => s.id),
      expectedSalary: profile.expectedSalary,
      experienceYears: profile.experienceYears,
      preferredLocation: location,
      isSearchable: profile.isSearchable
    };
  }

  private emptyExpForm(): WorkExperiencePayload {
    return {
      companyName: '',
      position: '',
      startDate: '',
      endDate: null,
      isCurrentJob: false,
      description: ''
    };
  }

  fileUrl(relativePath: string | null | undefined): string | null {
    return this.candidateProfileService.resolveFileUrl(relativePath);
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }


  startEditing(): void {
    this.clearMessages();
    const profile = this.savedProfile();
    if (profile) {
      this.syncFormFromProfile(profile);
    }
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.clearMessages();
    const profile = this.savedProfile();
    if (profile) {
      this.syncFormFromProfile(profile);
    }
    this.isEditing.set(false);
  }

  onSkillsChange(skills: Skill[]) {
    this.selectedSkills = skills;
    this.form.skillIds = skills.map((s) => s.id);
  }

  submit() {
    this.clearMessages();

    if (!this.form.fullName.trim()) {
      this.errorMessage.set('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (this.form.skillIds.length === 0) {
      this.errorMessage.set('กรุณาเพิ่มทักษะอย่างน้อย 1 รายการ (พิมพ์แล้วกด Enter หรือเลือกจากรายการ)');
      return;
    }

    this.isSubmitting.set(true);

    const payload: CandidateProfilePayload = {
      ...this.form,
      fullName: this.form.fullName.trim(),
      phone: this.form.phone?.trim() || null,
      dateOfBirth: this.form.dateOfBirth || null,
      educationLevel: this.form.educationLevel?.trim() || null,
      bio: this.form.bio?.trim() || null,
      preferredLocation: this.form.preferredLocation || null
    };

    const wasExisting = this.hasProfile();
    const request = wasExisting
      ? this.candidateProfileService.updateProfile(payload)
      : this.candidateProfileService.createProfile(payload);

    request.subscribe({
      next: () => {
        const current = this.savedProfile();
        const updatedProfile: CandidateProfile = {
          id: current?.id ?? 0,
          userId: current?.userId ?? 0,
          fullName: payload.fullName,
          phone: payload.phone,
          dateOfBirth: payload.dateOfBirth,
          educationLevel: payload.educationLevel,
          bio: payload.bio,
          profileImageUrl: current?.profileImageUrl ?? null,
          skills: [...this.selectedSkills],
          workExperiences: current?.workExperiences ?? [],
          documents: current?.documents ?? [],
          expectedSalary: payload.expectedSalary,
          experienceYears: payload.experienceYears,
          preferredLocation: payload.preferredLocation,
          isSearchable: payload.isSearchable,
          updatedAt: new Date().toISOString()
        };

        this.savedProfile.set(updatedProfile);
        this.syncFormFromProfile(updatedProfile);
        this.hasProfile.set(true);
        this.isEditing.set(false);
        this.isSubmitting.set(false);
        this.setSuccess(wasExisting ? 'บันทึกการแก้ไขโปรไฟล์สำเร็จ' : 'สร้างโปรไฟล์สำเร็จ');
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.setError(err, 'บันทึกไม่สำเร็จ กรุณาลองใหม่');
      }
    });
  }

  deleteProfile() {
    if (!confirm('ยืนยันการลบโปรไฟล์? ข้อมูลประสบการณ์ทำงาน รูปภาพ และเอกสารแนบทั้งหมดจะถูกลบไปด้วย')) return;

    this.candidateProfileService.deleteProfile().subscribe({
      next: () => {
        this.hasProfile.set(false);
        this.savedProfile.set(null);
        this.legacyLocation.set(null);
        this.isEditing.set(true);
        this.isExpFormOpen.set(false);
        this.selectedSkills = [];
        this.form = {
          fullName: '',
          phone: '',
          dateOfBirth: null,
          educationLevel: '',
          bio: '',
          skillIds: [],
          expectedSalary: 0,
          experienceYears: 0,
          preferredLocation: '',
          isSearchable: false
        };
        this.setSuccess('ลบโปรไฟล์สำเร็จ');
      },
      error: (err) => this.setError(err, 'ลบโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่')
    });
  }


  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.mediaError.set(null);
    this.isUploadingAvatar.set(true);

    this.candidateProfileService.uploadAvatar(file).subscribe({
      next: (res) => {
        this.savedProfile.update((p) => (p ? { ...p, profileImageUrl: res.profileImageUrl } : p));
        this.isUploadingAvatar.set(false);
      },
      error: (err) => {
        this.mediaError.set(extractErrorMessage(err, 'อัปโหลดรูปโปรไฟล์ไม่สำเร็จ'));
        this.isUploadingAvatar.set(false);
      }
    });
  }

  removeAvatar(): void {
    if (!confirm('ยืนยันการลบรูปโปรไฟล์?')) return;
    this.mediaError.set(null);

    this.candidateProfileService.deleteAvatar().subscribe({
      next: () => {
        this.savedProfile.update((p) => (p ? { ...p, profileImageUrl: null } : p));
      },
      error: (err) => this.mediaError.set(extractErrorMessage(err, 'ลบรูปโปรไฟล์ไม่สำเร็จ'))
    });
  }


  openAddExperience(): void {
    this.expError.set(null);
    this.editingExpId.set(null);
    this.expForm = this.emptyExpForm();
    this.isExpFormOpen.set(true);
  }

  openEditExperience(exp: WorkExperience): void {
    this.expError.set(null);
    this.editingExpId.set(exp.id);
    this.expForm = {
      companyName: exp.companyName,
      position: exp.position,
      startDate: exp.startDate.substring(0, 10),
      endDate: exp.endDate ? exp.endDate.substring(0, 10) : null,
      isCurrentJob: exp.isCurrentJob,
      description: exp.description ?? ''
    };
    this.isExpFormOpen.set(true);
  }

  closeExpForm(): void {
    this.isExpFormOpen.set(false);
    this.editingExpId.set(null);
    this.expError.set(null);
  }

  saveExperience(): void {
    this.expError.set(null);
    if (!this.expForm.companyName.trim() || !this.expForm.position.trim() || !this.expForm.startDate) {
      this.expError.set('กรุณากรอกชื่อบริษัท ตำแหน่ง และวันที่เริ่มงาน');
      return;
    }

    this.isSavingExp.set(true);
    const payload: WorkExperiencePayload = {
      companyName: this.expForm.companyName.trim(),
      position: this.expForm.position.trim(),
      startDate: this.expForm.startDate,
      endDate: this.expForm.isCurrentJob ? null : this.expForm.endDate || null,
      isCurrentJob: this.expForm.isCurrentJob,
      description: this.expForm.description?.trim() || null
    };

    const editId = this.editingExpId();
    const request = editId
      ? this.candidateProfileService.updateWorkExperience(editId, payload)
      : this.candidateProfileService.addWorkExperience(payload);

    request.subscribe({
      next: (saved) => {
        this.savedProfile.update((p) => {
          if (!p) return p;
          const list = editId
            ? p.workExperiences.map((w) => (w.id === editId ? saved : w))
            : [saved, ...p.workExperiences];
          return { ...p, workExperiences: list };
        });
        this.isSavingExp.set(false);
        this.closeExpForm();
      },
      error: (err) => {
        this.expError.set(extractErrorMessage(err, 'บันทึกประสบการณ์ทำงานไม่สำเร็จ'));
        this.isSavingExp.set(false);
      }
    });
  }

  removeExperience(id: number): void {
    if (!confirm('ยืนยันการลบข้อมูลประสบการณ์ทำงานนี้?')) return;

    this.candidateProfileService.deleteWorkExperience(id).subscribe({
      next: () => {
        this.savedProfile.update((p) =>
          p ? { ...p, workExperiences: p.workExperiences.filter((w) => w.id !== id) } : p
        );
      },
      error: (err) => alert(extractErrorMessage(err, 'ลบข้อมูลไม่สำเร็จ'))
    });
  }


  onDocumentSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.mediaError.set(null);
    this.isUploadingDoc.set(true);

    this.candidateProfileService.uploadDocument(file, this.selectedDocumentType).subscribe({
      next: (doc: CandidateDocument) => {
        this.savedProfile.update((p) => (p ? { ...p, documents: [doc, ...p.documents] } : p));
        this.isUploadingDoc.set(false);
      },
      error: (err) => {
        this.mediaError.set(extractErrorMessage(err, 'อัปโหลดเอกสารไม่สำเร็จ'));
        this.isUploadingDoc.set(false);
      }
    });
  }

  removeDocument(id: number): void {
    if (!confirm('ยืนยันการลบเอกสารแนบนี้?')) return;
    this.mediaError.set(null);

    this.candidateProfileService.deleteDocument(id).subscribe({
      next: () => {
        this.savedProfile.update((p) =>
          p ? { ...p, documents: p.documents.filter((d) => d.id !== id) } : p
        );
      },
      error: (err) => this.mediaError.set(extractErrorMessage(err, 'ลบเอกสารไม่สำเร็จ'))
    });
  }
}