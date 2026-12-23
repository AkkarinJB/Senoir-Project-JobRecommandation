import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SavedJobService } from '../../../core/services/saved-job.service';
import { SavedJob } from '../../../core/models/saved-job.model';
import { ListPageBase } from '../../../shared/base/list-page-base';
import { extractErrorMessage } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-saved-jobs',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './saved-jobs.component.html'
})
export class SavedJobsComponent extends ListPageBase {

  private savedJobService = inject(SavedJobService);
  
  savedJobs = signal<SavedJob[]>([]);
  removingId = signal<number | null>(null);

  constructor() {
    super();
    this.loadSavedJobs();
  }


  //#region LoadSavedJobs
  private loadSavedJobs() {
    this.isLoading.set(true);
    this.savedJobService.getSavedJobs().subscribe({
      next: (jobs) => {
        this.savedJobs.set(jobs);
        this.isLoading.set(false);
      },
      error: (err) => this.setError(err, 
        'โหลดรายการงานที่บันทึกไว้ไม่สำเร็จ กรุณาลองใหม่'
      )
    });
  }
  //#endregion


  //#region UnSave
  unsave(jobId: number) {
    this.removingId.set(jobId);
    this.savedJobService.unsaveJob(jobId).subscribe({
      next: () => {
        this.savedJobs.update((list) => list.filter((j) => j.jobId !== jobId));
        this.removingId.set(null);
      },
      error: (err) => {
        this.removingId.set(null);
        alert(extractErrorMessage(err, 
          'ลบรายการไม่สำเร็จ กรุณาลองใหม่'
        ));
      }
    });
  }
  //#endregion
}