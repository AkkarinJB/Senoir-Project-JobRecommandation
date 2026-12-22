import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subject } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { CandidateMatchService } from '../../../../core/services/candidate-match.service';
import { CandidateProfileService } from '../../../../core/services/candidate-profile.service';
import { JobService } from '../../../../core/services/job.service';
import { CandidateMatch } from '../../../../core/models/candidate-match.model';
import { JobPost } from '../../../../core/models/job.model';
import { Skill } from '../../../../core/models/skill.model';
import { UDON_THANI_DISTRICTS } from '../../../../core/models/districts.model';
import { SkillChipSelectComponent } from '../../../../shared/skill-chip-select/skill-chip-select.component';
import { ListPageBase } from '../../../../shared/base/list-page-base';

type SearchMode = 'job' | 'skills';

@Component({
  selector: 'app-candidate-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SkillChipSelectComponent],
  templateUrl: './candidate-list.component.html'
})
export class CandidateListComponent extends ListPageBase {
  private candidateMatchService = inject(CandidateMatchService);
  private candidateProfileService = inject(CandidateProfileService);
  private jobService = inject(JobService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly districts = UDON_THANI_DISTRICTS;

  mode: SearchMode = 'job';
  jobs = signal<JobPost[]>([]);
  selectedJobId: number | null = null;
  selectedSkills: Skill[] = [];

  candidates = signal<CandidateMatch[]>([]);
  hasSearched = signal(false);

  district = '';
  minExperience: number | null = null;
  maxSalary: number | null = null;

  // switchMap ยกเลิกคำขอเก่า เพื่อไม่ให้ผลลัพธ์เก่าทับผลลัพธ์ใหม่
  private search$ = new Subject<Observable<CandidateMatch[]> | null>();

  constructor() {
    super();
    this.isLoading.set(false);

    this.search$
      .pipe(
        switchMap((request) => {
          if (!request) return EMPTY;
          return request.pipe(
            catchError((err) => {
              this.setError(err, 'ค้นหาผู้สมัครไม่สำเร็จ กรุณาลองใหม่');
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        this.candidates.set(result);
        this.hasSearched.set(true);
        this.isLoading.set(false);
      });

    this.jobService.getMyJobs().subscribe({
      next: (jobs) => {
        this.jobs.set(jobs);
        this.restoreFromUrl(jobs);
      },
      error: (err) => this.setError(err, 'โหลดประกาศงานของคุณไม่สำเร็จ')
    });
  }

  // จำประกาศงานที่เลือกไว้ใน URL เพื่อให้กด "กลับ" จากหน้ารายละเอียดแล้วผลเดิมยังอยู่
  private restoreFromUrl(jobs: JobPost[]): void {
    const jobId = Number(this.route.snapshot.queryParamMap.get('jobId'));
    if (jobs.some((j) => j.id === jobId)) {
      this.selectedJobId = jobId;
      this.searchByJob();
    }
  }

  setMode(mode: SearchMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.reset();
    if (mode === 'job') this.searchByJob();
    else this.searchBySkills();
  }

  onJobChange(): void {
    this.router.navigate([], { queryParams: { jobId: this.selectedJobId }, replaceUrl: true });
    this.reset();
    this.searchByJob();
  }

  onSkillsChange(skills: Skill[]): void {
    this.selectedSkills = skills;
    this.reset();
    this.searchBySkills();
  }

  private searchByJob(): void {
    if (this.selectedJobId === null) return;
    this.run(this.candidateMatchService.matchByJob(this.selectedJobId));
  }

  private searchBySkills(): void {
    if (this.selectedSkills.length === 0) return;
    this.run(this.candidateMatchService.matchBySkills(this.selectedSkills.map((s) => s.id)));
  }

  private run(request: Observable<CandidateMatch[]>): void {
    this.isLoading.set(true);
    this.search$.next(request);
  }

  private reset(): void {
    this.search$.next(null);
    this.candidates.set([]);
    this.hasSearched.set(false);
    this.errorMessage.set(null);
    this.isLoading.set(false);
  }

  filtered(): CandidateMatch[] {
    return this.candidates().filter(
      (c) =>
        (!this.district || c.preferredLocation === this.district) &&
        (this.minExperience === null || c.experienceYears >= this.minExperience) &&
        (this.maxSalary === null || c.expectedSalary <= this.maxSalary)
    );
  }

  imageUrl(path: string | null): string | null {
    return this.candidateProfileService.resolveFileUrl(path);
  }
}
