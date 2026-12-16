import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidateProfileService } from '../../../../core/services/candidate-profile.service';
import { CandidateProfile, CandidateProfilePayload } from '../../../../core/models/candidate-profile.model';
import { Skill } from '../../../../core/models/skill.model';
import { SkillChipSelectComponent } from '../../../../shared/skill-chip-select/skill-chip-select.component';
import { FormPageBase } from '../../../../shared/base/form-page-base';
import { UDON_THANI_DISTRICTS } from '../../../../core/models/districts.model';

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, SkillChipSelectComponent],
  templateUrl: './my-profile.component.html'
})
export class MyProfileComponent extends FormPageBase {
  private candidateProfileService = inject(CandidateProfileService);
  readonly districts = UDON_THANI_DISTRICTS;

  hasProfile = signal(false);
  isEditing = signal(false);
  savedProfile = signal<CandidateProfile | null>(null);
  legacyLocation = signal<string | null>(null);
  selectedSkills: Skill[] = [];

  form: CandidateProfilePayload = {
    fullName: '',
    skillIds: [],
    expectedSalary: 0,
    experienceYears: 0,
    preferredLocation: ''
  };

  constructor() {
    super();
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
      skillIds: profile.skills.map((s) => s.id),
      expectedSalary: profile.expectedSalary,
      experienceYears: profile.experienceYears,
      preferredLocation: location
    };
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

    const wasExisting = this.hasProfile();
    const request = wasExisting
      ? this.candidateProfileService.updateProfile(this.form)
      : this.candidateProfileService.createProfile(this.form);

    request.subscribe({
      next: () => {
        const updatedProfile: CandidateProfile = {
          id: this.savedProfile()?.id ?? 0,
          userId: this.savedProfile()?.userId ?? 0,
          fullName: this.form.fullName.trim(),
          skills: [...this.selectedSkills],
          expectedSalary: this.form.expectedSalary,
          experienceYears: this.form.experienceYears,
          preferredLocation: this.form.preferredLocation || null,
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
    if (!confirm('ยืนยันการลบโปรไฟล์? ข้อมูลนี้จะถูกใช้ในระบบแนะนำงานหายไปด้วย')) return;

    this.candidateProfileService.deleteProfile().subscribe({
      next: () => {
        this.hasProfile.set(false);
        this.savedProfile.set(null);
        this.legacyLocation.set(null);
        this.isEditing.set(true);
        this.selectedSkills = [];
        this.form = { fullName: '', skillIds: [], expectedSalary: 0, experienceYears: 0, preferredLocation: '' };
        this.setSuccess('ลบโปรไฟล์สำเร็จ');
      },
      error: (err) => this.setError(err, 'ลบโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่')
    });
  }
}
