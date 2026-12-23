import {
  AdSettings,
  CopyrightComplaint,
  DemoSubmission,
  PaperRecord,
  PaperReport,
  SubscriptionPlan,
} from '../types/paper';

export const VERIFICATION_CHECKLIST_ITEMS: { id: string; label: string }[] = [
  { id: 'ap-relevance', label: 'Confirm Andhra Pradesh educational relevance.' },
  { id: 'board-verify', label: 'Verify university or board.' },
  { id: 'subject-code', label: 'Check subject and subject code.' },
  { id: 'year-type', label: 'Check examination year and type.' },
  { id: 'pages-readability', label: 'Inspect document pages and readability.' },
  { id: 'duplicates', label: 'Check for duplicates.' },
  { id: 'source-permission', label: 'Confirm source and permission to publish.' },
  {
    id: 'paper-distinction',
    label: 'Distinguish previous-year papers from model papers and question banks.',
  },
];

export const INITIAL_DEMO_SUBMISSIONS: DemoSubmission[] = [
  {
    id: 'adm-sub-1',
    referenceId: 'PV-SUB-2026-DEMO01',
    status: 'PENDING',
    studentName: 'Sample Student (DEMO)',
    email: 'demo.student@example.com',
    categoryId: 'engineering',
    boardOrUniversity: 'JNTUK',
    course: 'BTech',
    branch: 'CSE',
    semester: 'Sem IV',
    subject: 'Operating Systems',
    subjectCode: 'DEMO-ENG-01',
    year: '2025',
    regulation: 'R23',
    examType: 'Regular',
    fileName: 'demo_jntuk_os_2025_sample.pdf',
    fileSizeBytes: 1_240_500,
    sourceUrl: 'https://example.edu/ap-demo/os-2025',
    permissionConfirmed: true,
    submittedAt: '12 Dec 2026, 10:15',
    documentKind: 'Previous-Year Paper',
  },
  {
    id: 'adm-sub-2',
    referenceId: 'PV-SUB-2026-DEMO02',
    status: 'PENDING',
    studentName: 'Sample Contributor (DEMO)',
    email: 'demo.contributor@example.com',
    categoryId: 'intermediate',
    boardOrUniversity: 'BIEAP',
    course: '2nd Year',
    branch: 'BiPC',
    semester: 'March Public',
    subject: 'Zoology II',
    subjectCode: 'DEMO-ZOO-202',
    year: '2025',
    regulation: 'BIEAP Standard',
    examType: 'Public Exam',
    fileName: 'demo_bieap_zoology2_2025.pdf',
    fileSizeBytes: 890_320,
    sourceUrl: 'https://example.edu/ap-demo/bieap-zoo',
    permissionConfirmed: true,
    submittedAt: '13 Dec 2026, 14:42',
    documentKind: 'Previous-Year Paper',
  },
  {
    id: 'adm-sub-3',
    referenceId: 'PV-SUB-2026-DEMO03',
    status: 'APPROVED',
    studentName: 'Archive Sample (DEMO)',
    email: 'demo.archive@example.com',
    categoryId: 'diploma',
    boardOrUniversity: 'SBTET AP',
    course: 'Diploma',
    branch: 'ECE',
    semester: 'Sem IV',
    subject: 'Microprocessors',
    subjectCode: 'DEMO-DIP-MP4',
    year: '2024',
    regulation: 'C-20',
    examType: 'Regular',
    fileName: 'demo_sbtet_mp_2024.pdf',
    fileSizeBytes: 745_100,
    sourceUrl: 'https://example.edu/ap-demo/sbtet-mp',
    permissionConfirmed: true,
    submittedAt: '08 Dec 2026, 09:20',
    reviewNote: 'DEMO approved example.',
    documentKind: 'Previous-Year Paper',
  },
  {
    id: 'adm-sub-4',
    referenceId: 'PV-SUB-2026-DEMO04',
    status: 'REJECTED',
    email: 'demo.reject@example.com',
    categoryId: 'degree',
    boardOrUniversity: 'Andhra University',
    course: 'BCom',
    branch: 'General',
    semester: 'Sem II',
    subject: 'Business Statistics',
    subjectCode: 'DEMO-DEG-BS2',
    year: '2023',
    regulation: 'CBCS',
    examType: 'Regular',
    fileName: 'demo_blurry_scan.pdf',
    fileSizeBytes: 2_180_000,
    sourceUrl: 'https://example.edu/ap-demo/stats',
    permissionConfirmed: true,
    submittedAt: '05 Dec 2026, 18:05',
    reviewNote: 'DEMO rejection example: Pages illegible; uploaded file resembled a model question bank.',
    documentKind: 'Model Paper',
  },
];

export const INITIAL_DEMO_REPORTS: PaperReport[] = [
  {
    id: 'demo-rep-1',
    paperId: 'demo-eng-ece-2024',
    paperCode: 'DEMO-ENG-03',
    reason: 'Wrong course, branch, or regulation',
    details: 'DEMO sample report: verify whether this entry applies to R20 or R23 regulation.',
    reporterEmail: 'demo.reporter@example.com',
    createdAt: '11 Dec 2026',
    status: 'Open',
  },
];

export const INITIAL_COPYRIGHT_COMPLAINTS: CopyrightComplaint[] = [
  {
    id: 'cpy-1',
    referenceId: 'CPY-DEMO-01',
    paperCode: 'DEMO-UNV-01',
    claimantName: 'Sample Rights Holder (DEMO)',
    organization: 'Example Academic Press',
    reason: 'DEMO complaint workflow: verify source authorization before enabling document preview.',
    sourceReference: 'https://example.edu/rights-demo/notice-01',
    submittedAt: '10 Dec 2026',
    status: 'Under Review',
  },
  {
    id: 'cpy-2',
    referenceId: 'CPY-DEMO-02',
    paperCode: 'DEMO-DEG-02',
    claimantName: 'Department Coordinator (DEMO)',
    organization: 'Example University Office',
    reason: 'DEMO sample record requesting attribution clarification on source field.',
    sourceReference: 'https://example.edu/rights-demo/notice-02',
    submittedAt: '02 Dec 2026',
    status: 'Resolved',
  },
];

export const INITIAL_AD_SETTINGS: AdSettings = {
  globalAdsEnabled: false,
  browseBannerEnabled: false,
  detailsSidebarEnabled: false,
  homeSponsorEnabled: false,
  adFreeForSubscribers: true,
  maxAdsPerPage: 2,
};

export const INITIAL_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-free',
    name: 'Free Student Access',
    priceLabel: '₹0',
    billingCycle: 'Always free',
    featuresSummary: 'Search, filter, bookmark, and view authorized question papers.',
    isActive: true,
    demoSubscribers: 0,
  },
  {
    id: 'plan-monthly',
    name: 'Exam Prep Pass (DEMO)',
    priceLabel: '₹— (TBD)',
    billingCycle: 'Monthly',
    featuresSummary: 'Placeholder tier for ad-free study mode and saved collections.',
    isActive: false,
    demoSubscribers: 0,
  },
  {
    id: 'plan-annual',
    name: 'Campus Supporter (DEMO)',
    priceLabel: '₹— (TBD)',
    billingCycle: 'Annual',
    featuresSummary: 'Placeholder tier for institutions and annual student access.',
    isActive: false,
    demoSubscribers: 0,
  },
];

export interface DuplicateCheckResult {
  level: 'duplicate' | 'similar' | 'clear';
  label: string;
  matchedCodes: string[];
  detail: string;
}

export function detectDuplicateSubmission(
  submission: DemoSubmission,
  catalog: PaperRecord[],
  otherSubmissions: DemoSubmission[]
): DuplicateCheckResult {
  const normCode = submission.subjectCode.trim().toLowerCase();
  const normSubject = submission.subject.trim().toLowerCase();
  const normBoard = submission.boardOrUniversity.trim().toLowerCase();

  const exactCatalogMatches = catalog.filter(
    (paper) =>
      (paper.code.trim().toLowerCase() === normCode && normCode.length > 0) ||
      (paper.boardOrUniversity.trim().toLowerCase() === normBoard &&
        paper.subject.trim().toLowerCase() === normSubject &&
        String(paper.year) === submission.year &&
        paper.regulation.trim().toLowerCase() === submission.regulation.trim().toLowerCase())
  );

  const exactQueueMatches = otherSubmissions.filter(
    (other) =>
      other.id !== submission.id &&
      other.boardOrUniversity.trim().toLowerCase() === normBoard &&
      other.subjectCode.trim().toLowerCase() === normCode &&
      other.year === submission.year
  );

  if (exactCatalogMatches.length > 0 || exactQueueMatches.length > 0) {
    const codes = [
      ...exactCatalogMatches.map((p) => p.code),
      ...exactQueueMatches.map((s) => s.referenceId),
    ];
    return {
      level: 'duplicate',
      label: 'Potential Duplicate Detected',
      matchedCodes: codes,
      detail: `Matches existing record ${codes.join(', ')} on board, code/subject, year, and regulation.`,
    };
  }

  const similarMatches = catalog.filter(
    (paper) =>
      paper.boardOrUniversity.trim().toLowerCase() === normBoard &&
      paper.subject.trim().toLowerCase() === normSubject
  );

  if (similarMatches.length > 0) {
    const codes = similarMatches.map((p) => p.code);
    return {
      level: 'similar',
      label: 'Similar Subject Exists',
      matchedCodes: codes,
      detail: `Same board and subject exist under different year/regulation (${codes.join(', ')}).`,
    };
  }

  return {
    level: 'clear',
    label: 'No Duplicate Detected',
    matchedCodes: [],
    detail: 'No matching subject code or identical board/subject/year/regulation record found.',
  };
}
