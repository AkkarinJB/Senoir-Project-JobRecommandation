import { Component, inject, signal } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { CandidateMatchService } from '../../../../core/services/candidate-match.service';
import { CandidateProfileService } from '../../../../core/services/candidate-profile.service';
import { CandidateDetail } from '../../../../core/models/candidate-match.model';
import { ListPageBase } from '../../../../shared/base/list-page-base';

@Component({
  selector: 'app-candidate-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './candidate-detail.component.html'
})
export class CandidateDetailComponent extends ListPageBase {
  private candidateMatchService = inject(CandidateMatchService);
  private candidateProfileService = inject(CandidateProfileService);
  private location = inject(Location);

  candidate = signal<CandidateDetail | null>(null);

  constructor() {
    super();
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    this.candidateMatchService.getCandidate(id).subscribe({
      next: (candidate) => {
        this.candidate.set(candidate);
        this.isLoading.set(false);
      },
      error: (err) => this.setError(err, 'โหลดข้อมูลผู้สมัครไม่สำเร็จ')
    });
  }

  fileUrl(path: string | null): string | null {
    return this.candidateProfileService.resolveFileUrl(path);
  }

  back(): void {
    this.location.back();
  }
}
