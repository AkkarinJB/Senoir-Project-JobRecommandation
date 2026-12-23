export interface CandidateMatch {
  candidateProfileId: number;
  fullName: string;
  profileImageUrl: string | null;
  educationLevel: string | null;
  experienceYears: number;
  expectedSalary: number;
  preferredLocation: string | null;
  matchPercentage: number;
  requiredSkillCount: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface CandidateDetail {
  candidateProfileId: number;
  fullName: string;
  profileImageUrl: string | null;
  educationLevel: string | null;
  bio: string | null;
  experienceYears: number;
  expectedSalary: number;
  preferredLocation: string | null;
  skills: string[];
  workExperiences: {
    companyName: string;
    position: string;
    startDate: string;
    endDate: string | null;
    isCurrentJob: boolean;
    description: string | null;
  }[];
  contact: {
    email: string | null;
    phone: string | null;
    documents: { documentType: string; fileName: string; fileUrl: string }[];
  } | null;
}
