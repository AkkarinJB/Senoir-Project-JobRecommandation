import { Skill } from './skill.model';

export type DocumentType = 'Resume' | 'CV' | 'Portfolio';

export interface WorkExperience {
  id: number;
  candidateProfileId: number;
  companyName: string;
  position: string;
  startDate: string;
  endDate: string | null;
  isCurrentJob: boolean;
  description: string | null;
}

export interface WorkExperiencePayload {
  companyName: string;
  position: string;
  startDate: string;
  endDate: string | null;
  isCurrentJob: boolean;
  description: string | null;
}

export interface CandidateDocument {
  id: number;
  candidateProfileId: number;
  documentType: DocumentType;
  fileName: string;
  fileUrl: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

export interface CandidateProfile {
  id: number;
  userId: number;
  fullName: string;
  phone: string | null;
  dateOfBirth: string | null;
  educationLevel: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  skills: Skill[];
  workExperiences: WorkExperience[];
  documents: CandidateDocument[];
  expectedSalary: number;
  experienceYears: number;
  preferredLocation: string | null;
  isSearchable: boolean;
  updatedAt: string | null;
}

export interface CandidateProfilePayload {
  fullName: string;
  phone: string | null;
  dateOfBirth: string | null;
  educationLevel: string | null;
  bio: string | null;
  skillIds: number[];
  expectedSalary: number;
  experienceYears: number;
  preferredLocation: string | null;
  isSearchable: boolean;
}