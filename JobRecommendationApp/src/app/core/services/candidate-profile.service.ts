import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CandidateDocument,
  CandidateProfile,
  CandidateProfilePayload,
  DocumentType,
  WorkExperience,
  WorkExperiencePayload
} from '../models/candidate-profile.model';

@Injectable({ providedIn: 'root' })
export class CandidateProfileService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/CandidateProfile`;
  private fileHost = environment.apiUrl.replace(/\/api\/?$/, '');

  resolveFileUrl(relativePath: string | null | undefined): string | null {
    if (!relativePath) return null;
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      return relativePath;
    }
    return `${this.fileHost}${relativePath}`;
  }

  getMyProfile(): Observable<CandidateProfile> {
    return this.http.get<CandidateProfile>(`${this.baseUrl}/my-profile`);
  }

  createProfile(payload: CandidateProfilePayload): Observable<{ message: string; profileId: number }> {
    return this.http.post<{ message: string; profileId: number }>(this.baseUrl, payload);
  }

  updateProfile(payload: CandidateProfilePayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.baseUrl}/my-profile`, payload);
  }

  deleteProfile(): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/my-profile`);
  }

  addWorkExperience(payload: WorkExperiencePayload): Observable<WorkExperience> {
    return this.http.post<WorkExperience>(`${this.baseUrl}/work-experiences`, payload);
  }

  updateWorkExperience(id: number, payload: WorkExperiencePayload): Observable<WorkExperience> {
    return this.http.put<WorkExperience>(`${this.baseUrl}/work-experiences/${id}`, payload);
  }

  deleteWorkExperience(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/work-experiences/${id}`);
  }

  uploadAvatar(file: File): Observable<{ profileImageUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ profileImageUrl: string }>(`${this.baseUrl}/my-profile/avatar`, formData);
  }

  deleteAvatar(): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/my-profile/avatar`);
  }

  uploadDocument(file: File, documentType: DocumentType): Observable<CandidateDocument> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    return this.http.post<CandidateDocument>(`${this.baseUrl}/my-profile/documents`, formData);
  }

  deleteDocument(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/my-profile/documents/${id}`);
  }
}