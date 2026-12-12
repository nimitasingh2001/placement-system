export type Role = 'Student' | 'Admin';

export type AuthResponse = {
  token: string;
  expiresAtUtc: string;
  role: Role;
  studentId: number | null;
};

export type Proficiency = 'Beginner' | 'Intermediate' | 'Advanced';
export type ApplicationStatus = 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected';

export type StudentSkill = { skillId: number; skillName: string; proficiency: Proficiency };

export type StudentProfile = {
  studentId: number;
  rollNo: string;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string;
  course: string;
  cgpa: number;
  graduationYear: number;
  isActive: boolean;
  hasAccount: boolean;
  skills: StudentSkill[];
};

export type Skill = { skillId: number; skillName: string; category: string | null; isActive: boolean };

export type RecommendedJob = {
  jobId: number;
  title: string;
  companyName: string;
  location: string;
  minCgpa: number;
  packageLpa: number;
  deadline: string;          // "2026-12-31"
  mandatorySkills: number;
  matchedSkills: number;
  matchPct: number;
  alreadyApplied: boolean;
};

export type JobSkill = { skillId: number; skillName: string; isMandatory: boolean };

export type JobDetail = {
  jobId: number;
  companyId: number;
  companyName: string;
  title: string;
  description: string;
  location: string;
  minCgpa: number;
  packageLpa: number;
  deadline: string;
  status: string;
  skills: JobSkill[];
};

export type SkillRef = { skillId: number; skillName: string };
export type SkillGap = { jobId: number; title: string; missingMandatorySkills: SkillRef[] };

export type MyApplication = {
  applicationId: number;
  appliedOn: string;
  status: ApplicationStatus;
  jobId: number;
  jobTitle: string;
  companyName: string;
  offeredPackageLpa: number | null;
};

export type Paged<T> = { items: T[]; page: number; pageSize: number; totalCount: number };

export type BatchStats = {
  graduationYear: number;
  totalStudents: number;
  placedCount: number;
  placementPct: number | null;
};

export type CompanyHiring = {
  companyId: number;
  companyName: string;
  hires: number;
  avgPackageLpa: number | null;
  maxPackageLpa: number | null;
};

export type StatusCount = { status: ApplicationStatus; count: number };

export type ApplicationRow = {
  applicationId: number;
  appliedOn: string;
  status: ApplicationStatus;
  studentId: number;
  rollNo: string;
  studentName: string;
  cgpa: number;
  jobId: number;
  jobTitle: string;
  companyId: number;
  companyName: string;
};

export type JobListItem = {
  jobId: number;
  title: string;
  companyId: number;
  companyName: string;
  location: string;
  minCgpa: number;
  packageLpa: number;
  deadline: string;
  status: string;
};

export type Company = {
  companyId: number;
  companyName: string;
  industry: string | null;
  location: string;
  website: string;
};

export type StudentListItem = {
  studentId: number;
  rollNo: string;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string;
  course: string;
  cgpa: number;
  graduationYear: number;
  isActive: boolean;
  hasAccount: boolean;
};