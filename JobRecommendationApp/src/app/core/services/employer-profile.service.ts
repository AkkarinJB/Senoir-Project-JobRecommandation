import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EmployerFile, EmployerFileType, EmployerProfile, EmployerProfilePayload } from '../models/employer-profile.model';

@Injectable({ providedIn: 'root' })
export class EmployerProfileService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/EmployerProfile`;

  getMyProfile(): Observable<EmployerProfile> {
    return this.http.get<EmployerProfile>(`${this.baseUrl}/my-profile`);
  }

  createProfile(payload: EmployerProfilePayload): Observable<{ message: string; profileId: number }> {
    return this.http.post<{ message: string; profileId: number }>(this.baseUrl, payload);
  }

  updateProfile(payload: EmployerProfilePayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.baseUrl}/my-profile`, payload);
  }

  deleteProfile(): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/my-profile`);
  }

  uploadLogo(file: File): Observable<{ logoUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ logoUrl: string }>(`${this.baseUrl}/my-profile/logo`, formData);
  }

  deleteLogo(): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/my-profile/logo`);
  }

  uploadFile(file: File, fileType: EmployerFileType): Observable<EmployerFile> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', fileType);
    return this.http.post<EmployerFile>(`${this.baseUrl}/my-profile/files`, formData);
  }

  deleteFile(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/my-profile/files/${id}`);
  }

  // เอกสารรับรองต้องดาวน์โหลดผ่าน HttpClient เพื่อให้แนบ token ไปด้วย
  downloadFile(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/my-profile/files/${id}/download`, { responseType: 'blob' });
  }
}
