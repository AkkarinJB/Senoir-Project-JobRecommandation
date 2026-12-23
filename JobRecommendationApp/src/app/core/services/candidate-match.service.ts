import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CandidateDetail, CandidateMatch } from '../models/candidate-match.model';

@Injectable({ providedIn: 'root' })
export class CandidateMatchService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/Recommendation`;

  matchByJob(jobId: number): Observable<CandidateMatch[]> {
    const params = new HttpParams().set('jobId', jobId);
    return this.http.get<CandidateMatch[]>(`${this.baseUrl}/match-candidates`, { params });
  }

  matchBySkills(skillIds: number[]): Observable<CandidateMatch[]> {
    let params = new HttpParams();
    for (const id of skillIds) params = params.append('skillIds', id);
    return this.http.get<CandidateMatch[]>(`${this.baseUrl}/match-candidates`, { params });
  }

  getCandidate(id: number): Observable<CandidateDetail> {
    return this.http.get<CandidateDetail>(`${this.baseUrl}/candidates/${id}`);
  }
}
