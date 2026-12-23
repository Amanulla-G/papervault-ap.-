export type CategoryId =
  | 'school'
  | 'intermediate'
  | 'degree'
  | 'engineering'
  | 'diploma'
  | 'postgraduate';

export type PageRoute =
  | 'home'
  | 'browse'
  | 'categories'
  | 'category'
  | 'details'
  | 'submit'
  | 'saved'
  | 'admin'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'copyright'
  | 'help';

export type ExamType =
  | 'Regular'
  | 'Supplementary'
  | 'Public Exam'
  | 'Pre-Public'
  | 'Summative'
  | 'Half-Yearly'
  | 'Annual';

export type VerificationStatus = 'approved' | 'pending' | 'demo' | 'unavailable';

export type SubmissionReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type SortOption = 'newest' | 'oldest' | 'title' | 'subject' | 'board';

export interface AcademicCategory {
  id: CategoryId;
  title: string;
  shortLabel: string;
  audience: string;
  boards: string[];
  courses: string[];
  branches: string[];
  semesters: string[];
  regulations: string[];
  courseFilterLabel: string;
  branchFilterLabel: string;
  description: string;
  popularSubjects: string[];
  imageUrl?: string;
  imageAlt?: string;
}

export interface SampleQuestionSection {
  sectionTitle: string;
  instruction: string;
  samplePrompts: string[];
}

export interface PaperRecord {
  id: string;
  code: string;
  title: string;
  subject: string;
  categoryId: CategoryId;
  boardOrUniversity: string;
  course: string;
  branch: string;
  semester: string;
  regulation: string;
  levelLabel: string;
  year: number;
  examType: ExamType;
  examSession: string;
  duration: string;
  maxMarks: number;
  language: string;
  sourceInfo: string;
  verificationStatus: VerificationStatus;
  isDownloadAuthorized: boolean;
  hasAuthorizedFile: boolean;
  unavailableReason?: string;
  isDemo: true;
  isUserSubmitted?: boolean;
  summary: string;
  outlineSections: SampleQuestionSection[];
}

export interface FilterState {
  query: string;
  subjectCode: string;
  categoryId: CategoryId | 'all';
  board: string;
  course: string;
  branch: string;
  semester: string;
  regulation: string;
  subject: string;
  year: string;
  examType: string;
  sortBy: SortOption;
}

export interface DemoSubmission {
  id: string;
  referenceId: string;
  status: SubmissionReviewStatus;
  studentName?: string;
  email: string;
  categoryId: CategoryId;
  boardOrUniversity: string;
  course: string;
  branch: string;
  semester: string;
  subject: string;
  subjectCode: string;
  year: string;
  regulation: string;
  examType: ExamType;
  fileName: string;
  fileSizeBytes: number;
  sourceUrl: string;
  permissionConfirmed: true;
  submittedAt: string;
  reviewNote?: string;
  documentKind?: 'Previous-Year Paper' | 'Model Paper' | 'Question Bank';
  sha256?: string;
  storageBucket?: 'papervault-pending' | 'papervault-approved';
}

export interface StorageStatusResponse {
  configured: boolean;
  buckets: {
    pending: string;
    approved: string;
  };
  maxFileSizeBytes: number;
  signedUrlTtlSeconds: number;
  approvedUrlTtlSeconds: number;
}

export interface PaperReport {
  id: string;
  paperId: string;
  paperCode: string;
  reason: string;
  details: string;
  reporterEmail: string;
  createdAt: string;
  status?: 'Open' | 'Resolved' | 'Dismissed';
}

export interface CopyrightComplaint {
  id: string;
  referenceId: string;
  paperCode: string;
  claimantName: string;
  organization: string;
  reason: string;
  sourceReference: string;
  submittedAt: string;
  status: 'Open' | 'Under Review' | 'Takedown Logged' | 'Resolved';
}

export interface AdSettings {
  globalAdsEnabled: boolean;
  browseBannerEnabled: boolean;
  detailsSidebarEnabled: boolean;
  homeSponsorEnabled: boolean;
  adFreeForSubscribers: boolean;
  maxAdsPerPage: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  priceLabel: string;
  billingCycle: string;
  featuresSummary: string;
  isActive: boolean;
  demoSubscribers: number;
}

export interface DemoUser {
  name: string;
  email: string;
}
