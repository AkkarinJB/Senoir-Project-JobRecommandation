import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { JobService } from '../../../../core/services/job.service';
import { JobApplicationService } from '../../../../core/services/job-application.service';
import { SavedJobService } from '../../../../core/services/saved-job.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { JobPost } from '../../../../core/models/job.model';
import { extractErrorMessage } from '../../../../core/utils/http-error.util';

@Component({
  selector: 'app-job-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './job-detail.component.html'
})
export class JobDetailComponent {

  private route = inject(ActivatedRoute);
  private jobService = inject(JobService);
  private jobApplicationService = inject(JobApplicationService);
  private savedJobService = inject(SavedJobService);

  authService = inject(AuthService);
  jobId = Number(this.route.snapshot.paramMap.get('id'));

  job = signal<JobPost | null>(null);
  isLoading = signal(true);
  loadError = signal<string | null>(null);

  isApplying = signal(false);
  applySuccess = signal(false);
  applyMessage = signal<string | null>(null);

  isSaved = signal(false);
  isTogglingSave = signal(false);
  saveMessage = signal<string | null>(null);

  constructor() {
    this.jobService.getJobById(this.jobId).subscribe({
      next: (job) => {
        this.job.set(job);
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set('ไม่พบประกาศงานนี้ หรือประกาศถูกลบไปแล้ว');
        this.isLoading.set(false);
      }
    });

    if (this.authService.role() === 'JobSeeker') {
      this.savedJobService.getSavedJobIds().subscribe({
        next: (ids) => this.isSaved.set(ids.includes(this.jobId)),
        error: () => {}
      });
    }
  }

  //#region Apply Jobs
  apply() {
    this.isApplying.set(true);
    this.applyMessage.set(null);

    this.jobApplicationService.apply(this.jobId).subscribe({
      next: () => {
        this.isApplying.set(false);
        this.applySuccess.set(true);
        this.applyMessage.set('ส่งใบสมัครสำเร็จ ผู้ประกอบการจะได้รับการแจ้งเตือน');
      },
      error: (err) => {
        this.isApplying.set(false);
        this.applyMessage.set(extractErrorMessage(err, 
          'สมัครงานไม่สำเร็จ กรุณาลองใหม่'
        ));
      }
    });
  }
  //#endregion

  //#region Save
  toggleSave() {
    this.isTogglingSave.set(true);
    this.saveMessage.set(null);

    const request = this.isSaved()
      ? this.savedJobService.unsaveJob(this.jobId)
      : this.savedJobService.saveJob(this.jobId);

    request.subscribe({
      next: (res) => {
        this.isSaved.set(res.saved);
        this.saveMessage.set(res.message);
        this.isTogglingSave.set(false);
      },
      error: (err) => {
        this.saveMessage.set(extractErrorMessage(err, 
          'ดำเนินการไม่สำเร็จ กรุณาลองใหม่'
        ));
        this.isTogglingSave.set(false);
      }
    });
  }
  //#endregion
}