export type EmployerFileType = 'Image' | 'BusinessRegistration' | 'VatRegistration';

export interface EmployerFile {
  id: number;
  employerProfileId: number;
  fileType: EmployerFileType;
  fileName: string;
  fileUrl: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

export const EMPLOYER_DOCUMENT_LABELS: Record<string, string> = {
  BusinessRegistration: 'หนังสือรับรองนิติบุคคล',
  VatRegistration: 'ภ.พ.20'
};

export interface EmployerProfile {
  id: number;
  userId: number;
  companyName: string;
  companyDescription: string | null;
  address: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  businessType: string | null;
  industryType: string | null;
  logoUrl: string | null;
  files: EmployerFile[];
  isVerified: boolean;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface EmployerProfilePayload {
  companyName: string;
  companyDescription: string | null;
  address: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  businessType: string | null;
  industryType: string | null;
}
