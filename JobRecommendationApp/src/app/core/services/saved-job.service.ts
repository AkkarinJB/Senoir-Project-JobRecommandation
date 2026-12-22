import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SavedJob } from '../models/saved-job.model';

@Injectable({ providedIn: 'root' })
export class SavedJobService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/SavedJob`;

  getSavedJobs(): Observable<SavedJob[]> {
    return this.http.get<SavedJob[]>(this.baseUrl);
  }

  getSavedJobIds(): Observable<number[]> {
    return this.http.get<number[]>(`${this.baseUrl}/ids`);
  }

  saveJob(jobId: number): Observable<{ message: string; saved: boolean }> {
    return this.http.post<{ message: string; saved: boolean }>(`${this.baseUrl}/${jobId}`, {});
  }

  unsaveJob(jobId: number): Observable<{ message: string; saved: boolean }> {
    return this.http.delete<{ message: string; saved: boolean }>(`${this.baseUrl}/${jobId}`);
  }
}