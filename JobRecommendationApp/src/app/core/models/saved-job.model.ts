export interface SavedJob {
  savedJobId: number;
  jobId: number;
  title: string;
  companyName: string;
  location: string;
  offeredSalary: number;
  isActive: boolean;
  requiredSkills: string[];
  savedAt: string;
}