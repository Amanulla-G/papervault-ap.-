import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Info,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACADEMIC_CATEGORIES,
  AP_BOARDS_OVERVIEW,
  EXAM_TYPE_OPTIONS,
  getCategoryById,
} from '../data/demoCatalog';
import { getAccessToken } from '../lib/supabaseClient';
import {
  CategoryId,
  DemoSubmission,
  ExamType,
  StorageStatusResponse,
} from '../types/paper';
import { computeFileSha256, formatSha256Short } from '../utils/fileHash';

interface SubmitPaperPageProps {
  submissions: DemoSubmission[];
  onAddSubmission: (submission: DemoSubmission) => void;
  onRemoveSubmission: (id: string) => void;
}

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
const CURRENT_YEAR = new Date().getFullYear();

type FormErrors = Partial<Record<string, string>>;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function generateReferenceId(): string {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  const tail = Date.now().toString(36).slice(-3).toUpperCase();
  return `PV-SUB-${CURRENT_YEAR}-${random}${tail}`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function SubmitPaperPage({
  submissions,
  onAddSubmission,
  onRemoveSubmission,
}: SubmitPaperPageProps) {
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('engineering');
  const [boardOrUniversity, setBoardOrUniversity] = useState('JNTUK');
  const [course, setCourse] = useState('BTech');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('Sem IV');
  const [subject, setSubject] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [year, setYear] = useState(String(Math.min(2025, CURRENT_YEAR)));
  const [regulation, setRegulation] = useState('R23');
  const [examType, setExamType] = useState<ExamType>('Regular');
  const [sourceUrl, setSourceUrl] = useState('');
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileSha256, setFileSha256] = useState('');
  const [isHashing, setIsHashing] = useState(false);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [errors, setErrors] = useState<FormErrors>({});
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [storageStatus, setStorageStatus] = useState<StorageStatusResponse | null>(null);
  const [latestSubmission, setLatestSubmission] = useState<DemoSubmission | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const timerRef = useRef<number | null>(null);

  const activeCategory = getCategoryById(categoryId);

  useEffect(() => {
    let active = true;
    fetch('/api/storage/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StorageStatusResponse | null) => {
        if (active && data && typeof data.configured === 'boolean') {
          setStorageStatus(data);
        }
      })
      .catch(() => {
        // Server status endpoint unavailable; stay in honest DEMO mode
      });

    return () => {
      active = false;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  const handleCategoryChange = (nextId: CategoryId) => {
    const nextCat = getCategoryById(nextId);
    setCategoryId(nextId);
    setBoardOrUniversity(nextCat.boards[0] ?? AP_BOARDS_OVERVIEW[0].name);
    setCourse(nextCat.courses[0] ?? '');
    setBranch(nextCat.branches[0] ?? '');
    setSemester(nextCat.semesters[0] ?? '');
    setRegulation(nextCat.regulations[0] ?? '');
    setErrors((prev) => ({ ...prev, categoryId: undefined }));
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError('');
    const isPdfMime = file.type === 'application/pdf';
    const isPdfExt = file.name.toLowerCase().endsWith('.pdf');

    if (!isPdfMime && !isPdfExt) {
      setSelectedFile(null);
      setFileSha256('');
      setFileError('Only PDF files (.pdf) are allowed. Please choose a valid PDF document.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setFileSha256('');
      setFileError('The selected PDF file is empty. Please choose another file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setSelectedFile(null);
      setFileSha256('');
      setFileError(
        `File exceeds the 15 MB limit (${formatBytes(file.size)} selected). Please upload a smaller PDF.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setFileError('');
    setSelectedFile(file);
    setFileSha256('');
    setIsHashing(true);
    setErrors((prev) => ({ ...prev, pdf: undefined }));

    try {
      const digest = await computeFileSha256(file);
      setFileSha256(digest);

      const sessionDup = submissions.find(
        (s) => s.sha256 === digest && (s.status === 'PENDING' || s.status === 'APPROVED')
      );
      if (sessionDup) {
        setFileError(
          `Duplicate PDF detected (SHA-256 matches ${sessionDup.referenceId}, status: ${sessionDup.status}).`
        );
      } else if (storageStatus?.configured) {
        const token = await getAccessToken();
        if (token) {
          const resp = await fetch('/api/submissions/check-duplicate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ sha256: digest }),
          });
          if (resp.ok) {
            const check = (await resp.json()) as {
              duplicate?: boolean;
              existingReference?: string;
            };
            if (check.duplicate) {
              setFileError(
                `Duplicate PDF already exists (${check.existingReference ?? 'matched SHA-256'}).`
              );
            }
          }
        }
      }
    } catch {
      setFileSha256('');
    } finally {
      setIsHashing(false);
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFileSha256('');
    setFileError('');
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateForm = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!categoryId) {
      nextErrors.categoryId = 'Select an education category.';
    }
    if (!boardOrUniversity.trim()) {
      nextErrors.boardOrUniversity = 'Select or enter a university or board.';
    }
    if (course.trim().length < 2) {
      nextErrors.course = 'Enter the course or class name.';
    }
    if (branch.trim().length < 2) {
      nextErrors.branch = 'Enter the branch, stream, or group.';
    }
    if (semester.trim().length < 2) {
      nextErrors.semester = 'Enter the semester, year, or term.';
    }
    if (subject.trim().length < 2) {
      nextErrors.subject = 'Enter the subject name.';
    }
    if (subjectCode.trim().length < 2) {
      nextErrors.subjectCode = 'Enter the subject code.';
    }
    const parsedYear = Number.parseInt(year, 10);
    if (!/^\d{4}$/.test(year.trim()) || parsedYear < 1990 || parsedYear > CURRENT_YEAR + 1) {
      nextErrors.year = `Enter a valid 4-digit examination year (1990–${CURRENT_YEAR + 1}).`;
    }
    if (regulation.trim().length < 2) {
      nextErrors.regulation = 'Enter the syllabus regulation.';
    }
    if (!examType) {
      nextErrors.examType = 'Select the examination type.';
    }
    if (!selectedFile) {
      nextErrors.pdf = fileError || 'Please select a valid PDF file (max 15 MB).';
    }
    if (!sourceUrl.trim() || !isValidHttpUrl(sourceUrl.trim())) {
      nextErrors.sourceUrl = 'Enter a valid source URL starting with http:// or https://.';
    }
    if (!permissionConfirmed) {
      nextErrors.permissionConfirmed =
        'You must confirm you have permission to share this document.';
    }

    return nextErrors;
  };

  const resetFormFields = () => {
    setSubject('');
    setSubjectCode('');
    setSourceUrl('');
    setPermissionConfirmed(false);
    clearSelectedFile();
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isUploading || isHashing) return;

    const validationErrors = validateForm();
    if (fileError) {
      validationErrors.pdf = fileError;
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setUploadError('');
    setLatestSubmission(null);
    setIsUploading(true);
    setUploadProgress(5);

    const fileSnapshot = selectedFile!;

    // When Supabase backend is configured and user has an active Supabase session,
    // upload directly through the authenticated Express API proxy to private `papervault-pending`.
    const accessToken = storageStatus?.configured ? await getAccessToken() : null;
    if (storageStatus?.configured && accessToken) {
      const formData = new FormData();
      if (studentName.trim()) formData.append('studentName', studentName.trim());
      formData.append('email', email.trim());
      formData.append('categoryId', categoryId);
      formData.append('boardOrUniversity', boardOrUniversity.trim());
      formData.append('course', course.trim());
      formData.append('branch', branch.trim());
      formData.append('semester', semester.trim());
      formData.append('subject', subject.trim());
      formData.append('subjectCode', subjectCode.trim().toUpperCase());
      formData.append('year', year.trim());
      formData.append('regulation', regulation.trim());
      formData.append('examType', examType);
      formData.append('sourceUrl', sourceUrl.trim());
      formData.append('permissionConfirmed', 'true');
      formData.append('pdf', fileSnapshot);

      await new Promise<void>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/submissions/upload');
        xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

        xhr.upload.onprogress = (progressEvent) => {
          if (progressEvent.lengthComputable) {
            const pct = Math.round((progressEvent.loaded / progressEvent.total) * 95);
            setUploadProgress(Math.max(8, pct));
          }
        };

        xhr.onload = () => {
          let payload: {
            id?: string;
            referenceId?: string;
            sha256?: string;
            fileSizeBytes?: number;
            error?: string;
          } = {};
          try {
            payload = JSON.parse(xhr.responseText);
          } catch {
            payload = {};
          }

          if (xhr.status >= 200 && xhr.status < 300 && payload.referenceId) {
            const liveEntry: DemoSubmission = {
              id: payload.id ?? `sub-${Date.now()}`,
              referenceId: payload.referenceId,
              status: 'PENDING',
              studentName: studentName.trim() || undefined,
              email: email.trim(),
              categoryId,
              boardOrUniversity: boardOrUniversity.trim(),
              course: course.trim(),
              branch: branch.trim(),
              semester: semester.trim(),
              subject: subject.trim(),
              subjectCode: subjectCode.trim().toUpperCase(),
              year: year.trim(),
              regulation: regulation.trim(),
              examType,
              fileName: fileSnapshot.name,
              fileSizeBytes: payload.fileSizeBytes ?? fileSnapshot.size,
              sourceUrl: sourceUrl.trim(),
              permissionConfirmed: true,
              submittedAt: new Date().toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              sha256: payload.sha256 ?? (fileSha256 || undefined),
              storageBucket: 'papervault-pending',
            };
            onAddSubmission(liveEntry);
            setLatestSubmission(liveEntry);
            setUploadProgress(100);
            setCopiedRef(false);
            resetFormFields();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setUploadError(
              payload.error ??
                (xhr.status === 413
                  ? 'PDF exceeds the 15 MB upload limit.'
                  : xhr.status === 507
                    ? 'Storage limit reached. Please try again later.'
                    : 'Upload could not be completed. Please try again.')
            );
          }
          setIsUploading(false);
          resolve();
        };

        xhr.onerror = () => {
          setUploadError('Network error while uploading PDF. Please check your connection and retry.');
          setIsUploading(false);
          resolve();
        };

        xhr.send(formData);
      });
      return;
    }

    // Honest DEMO fallback when Supabase backend/auth is not yet configured
    let current = 8;
    timerRef.current = window.setInterval(() => {
      current = Math.min(100, current + Math.floor(Math.random() * 18) + 14);
      setUploadProgress(current);

      if (current >= 100) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }

        const newEntry: DemoSubmission = {
          id: `sub-${Date.now()}`,
          referenceId: generateReferenceId(),
          status: 'PENDING',
          studentName: studentName.trim() || undefined,
          email: email.trim(),
          categoryId,
          boardOrUniversity: boardOrUniversity.trim(),
          course: course.trim(),
          branch: branch.trim(),
          semester: semester.trim(),
          subject: subject.trim(),
          subjectCode: subjectCode.trim().toUpperCase(),
          year: year.trim(),
          regulation: regulation.trim(),
          examType,
          fileName: fileSnapshot.name,
          fileSizeBytes: fileSnapshot.size,
          sourceUrl: sourceUrl.trim(),
          permissionConfirmed: true,
          submittedAt: new Date().toLocaleString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          sha256: fileSha256 || undefined,
          storageBucket: 'papervault-pending',
        };

        onAddSubmission(newEntry);
        setLatestSubmission(newEntry);
        setIsUploading(false);
        setUploadProgress(100);
        setCopiedRef(false);
        resetFormFields();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 180);
  };

  const handleCopyRef = async (referenceId: string) => {
    try {
      await navigator.clipboard.writeText(referenceId);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      setCopiedRef(false);
    }
  };

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <div className="bg-white py-8 md:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#0F766E]">
            Student Contribution · Admin Approval Required
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
            Submit a Question Paper
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Contribute a previous-year question paper for review. Every
            submission receives a unique reference ID with status{' '}
            <strong className="font-semibold text-[#0B1F3A]">PENDING</strong>{' '}
            and is never published automatically.
          </p>
        </div>

        {/* Honest DEMO persistence banner */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4 text-xs leading-relaxed text-slate-600 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
          <p>
            <strong className="font-semibold text-[#0B1F3A]">
              DEMO Frontend Preview:
            </strong>{' '}
            Backend storage and admin review are not connected yet. Files are
            validated locally and are <strong>not uploaded</strong> anywhere;
            submission records live only in this temporary browser session and
            are not permanently saved.
          </p>
        </div>

        {/* Confirmation Receipt Card */}
        {latestSubmission && (
          <section
            aria-live="polite"
            className="mt-6 rounded-2xl border border-[#0D9488]/35 bg-[#F0FDFA]/70 p-5 sm:p-7"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]" />
                <div>
                  <p className="text-xs font-semibold text-[#0F766E]">
                    DEMO Submission Logged · Status: PENDING
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[#0B1F3A] sm:text-xl">
                    Thank you for contributing {latestSubmission.subject}
                  </h2>
                  <p className="mt-1.5 max-w-xl text-sm text-slate-700">
                    Your entry has been assigned a temporary reference and marked{' '}
                    <strong className="font-semibold">PENDING</strong>. It will
                    not appear in Browse Papers because{' '}
                    <strong className="font-semibold">
                      admin approval is required
                    </strong>{' '}
                    before any paper can be published.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLatestSubmission(null)}
                aria-label="Dismiss confirmation"
                className="inline-flex min-h-[36px] min-w-[36px] self-end rounded-lg text-slate-500 hover:bg-white/60 sm:self-start items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[#0D9488]/20 pt-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Submission Reference</dt>
                <dd className="mt-1 flex items-center gap-2 font-mono font-semibold text-[#0B1F3A]">
                  <span>{latestSubmission.referenceId}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(latestSubmission.referenceId)}
                    aria-label="Copy submission reference"
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:text-[#0B1F3A]"
                  >
                    {copiedRef ? (
                      <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-amber-700">
                  <Clock className="h-4 w-4" />
                  PENDING (Admin Review)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Validated Local PDF</dt>
                <dd className="mt-1 truncate text-[#0B1F3A]">
                  {latestSubmission.fileName} ({formatBytes(latestSubmission.fileSizeBytes)})
                </dd>
              </div>
            </dl>
          </section>
        )}

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Complete 15-field Submission Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 lg:col-span-8"
            noValidate
          >
            {errorCount > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs text-red-800 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Please fix {errorCount}{' '}
                  {errorCount === 1 ? 'field' : 'fields'} highlighted below
                  before submitting.
                </p>
              </div>
            )}

            {/* Section 1: Contributor Info */}
            <fieldset className="space-y-4">
              <legend className="font-display text-sm font-semibold text-[#0B1F3A]">
                01. Contributor Details
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sub-name" className="block text-xs font-medium text-[#0B1F3A]">
                    Student Name <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="sub-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g., Sai Kiran"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
                  />
                </div>

                <div>
                  <label htmlFor="sub-email" className="block text-xs font-medium text-[#0B1F3A]">
                    Email Address *
                  </label>
                  <input
                    id="sub-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="student@example.com"
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      errors.email
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-700">{errors.email}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Section 2: Academic Details */}
            <fieldset className="space-y-4 border-t border-slate-100 pt-6">
              <legend className="font-display text-sm font-semibold text-[#0B1F3A]">
                02. Academic Classification
              </legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sub-category" className="block text-xs font-medium text-[#0B1F3A]">
                    Education Category *
                  </label>
                  <select
                    id="sub-category"
                    value={categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value as CategoryId)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
                  >
                    {ACADEMIC_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-board" className="block text-xs font-medium text-[#0B1F3A]">
                    University or Board *
                  </label>
                  <select
                    id="sub-board"
                    value={boardOrUniversity}
                    onChange={(e) => {
                      setBoardOrUniversity(e.target.value);
                      if (errors.boardOrUniversity) {
                        setErrors((p) => ({ ...p, boardOrUniversity: undefined }));
                      }
                    }}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
                  >
                    {AP_BOARDS_OVERVIEW.map((board) => (
                      <option key={board.name} value={board.name}>
                        {board.name}
                      </option>
                    ))}
                  </select>
                  {errors.boardOrUniversity && (
                    <p className="mt-1 text-xs text-red-700">{errors.boardOrUniversity}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="sub-course" className="block text-xs font-medium text-[#0B1F3A]">
                    Course *
                  </label>
                  <input
                    id="sub-course"
                    list="sub-course-list"
                    type="text"
                    value={course}
                    onChange={(e) => {
                      setCourse(e.target.value);
                      if (errors.course) setErrors((p) => ({ ...p, course: undefined }));
                    }}
                    placeholder={activeCategory.courses[0]}
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.course
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  <datalist id="sub-course-list">
                    {activeCategory.courses.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                  {errors.course && (
                    <p className="mt-1 text-xs text-red-700">{errors.course}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sub-branch" className="block text-xs font-medium text-[#0B1F3A]">
                    Branch *
                  </label>
                  <input
                    id="sub-branch"
                    list="sub-branch-list"
                    type="text"
                    value={branch}
                    onChange={(e) => {
                      setBranch(e.target.value);
                      if (errors.branch) setErrors((p) => ({ ...p, branch: undefined }));
                    }}
                    placeholder={activeCategory.branches[0]}
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.branch
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  <datalist id="sub-branch-list">
                    {activeCategory.branches.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                  {errors.branch && (
                    <p className="mt-1 text-xs text-red-700">{errors.branch}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sub-semester" className="block text-xs font-medium text-[#0B1F3A]">
                    Semester or Class *
                  </label>
                  <input
                    id="sub-semester"
                    list="sub-semester-list"
                    type="text"
                    value={semester}
                    onChange={(e) => {
                      setSemester(e.target.value);
                      if (errors.semester) setErrors((p) => ({ ...p, semester: undefined }));
                    }}
                    placeholder={activeCategory.semesters[0]}
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.semester
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  <datalist id="sub-semester-list">
                    {activeCategory.semesters.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                  {errors.semester && (
                    <p className="mt-1 text-xs text-red-700">{errors.semester}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Section 3: Paper Metadata */}
            <fieldset className="space-y-4 border-t border-slate-100 pt-6">
              <legend className="font-display text-sm font-semibold text-[#0B1F3A]">
                03. Examination Details
              </legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sub-subject" className="block text-xs font-medium text-[#0B1F3A]">
                    Subject Name *
                  </label>
                  <input
                    id="sub-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
                    }}
                    placeholder="e.g., Operating Systems"
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.subject
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  {errors.subject && (
                    <p className="mt-1 text-xs text-red-700">{errors.subject}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sub-code" className="block text-xs font-medium text-[#0B1F3A]">
                    Subject Code *
                  </label>
                  <input
                    id="sub-code"
                    type="text"
                    value={subjectCode}
                    onChange={(e) => {
                      setSubjectCode(e.target.value);
                      if (errors.subjectCode) setErrors((p) => ({ ...p, subjectCode: undefined }));
                    }}
                    placeholder="e.g., CS401 / R23-OS"
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 font-mono text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.subjectCode
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  {errors.subjectCode && (
                    <p className="mt-1 text-xs text-red-700">{errors.subjectCode}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="sub-year" className="block text-xs font-medium text-[#0B1F3A]">
                    Examination Year *
                  </label>
                  <input
                    id="sub-year"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value.replace(/[^\d]/g, ''));
                      if (errors.year) setErrors((p) => ({ ...p, year: undefined }));
                    }}
                    placeholder="2025"
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 font-mono tabular-nums text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.year
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  {errors.year && (
                    <p className="mt-1 text-xs text-red-700">{errors.year}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sub-regulation" className="block text-xs font-medium text-[#0B1F3A]">
                    Regulation *
                  </label>
                  <input
                    id="sub-regulation"
                    list="sub-reg-list"
                    type="text"
                    value={regulation}
                    onChange={(e) => {
                      setRegulation(e.target.value);
                      if (errors.regulation) setErrors((p) => ({ ...p, regulation: undefined }));
                    }}
                    placeholder={activeCategory.regulations[0]}
                    className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 ${
                      errors.regulation
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                    }`}
                  />
                  <datalist id="sub-reg-list">
                    {activeCategory.regulations.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                  {errors.regulation && (
                    <p className="mt-1 text-xs text-red-700">{errors.regulation}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sub-examtype" className="block text-xs font-medium text-[#0B1F3A]">
                    Examination Type *
                  </label>
                  <select
                    id="sub-examtype"
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as ExamType)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
                  >
                    {EXAM_TYPE_OPTIONS.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>

            {/* Section 4: PDF Upload, Source URL & Permission */}
            <fieldset className="space-y-4 border-t border-slate-100 pt-6">
              <legend className="font-display text-sm font-semibold text-[#0B1F3A]">
                04. Document & Source Verification
              </legend>

              <div>
                <label htmlFor="sub-pdf" className="block text-xs font-medium text-[#0B1F3A]">
                  PDF Upload * <span className="font-normal text-slate-400">(PDF only · max 15 MB)</span>
                </label>

                {!selectedFile ? (
                  <label
                    htmlFor="sub-pdf"
                    className={`mt-1.5 flex min-h-[88px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
                      errors.pdf || fileError
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-300 bg-[#F5F7FA]/60 hover:border-[#0D9488] hover:bg-[#F0FDFA]/40'
                    }`}
                  >
                    <Upload className="h-5 w-5 text-[#0F766E]" />
                    <span className="mt-2 text-sm font-medium text-[#0B1F3A]">
                      Tap to select a PDF file
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      Validated locally in DEMO mode · not uploaded to a server
                    </span>
                  </label>
                ) : (
                  <div className="mt-1.5 flex items-center justify-between gap-3 rounded-xl border border-[#0D9488]/35 bg-[#F0FDFA]/60 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText className="h-5 w-5 shrink-0 text-[#0F766E]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0B1F3A]">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs tabular-nums text-slate-600">
                          {formatBytes(selectedFile.size)} ·{' '}
                          {isHashing
                            ? 'Computing SHA-256…'
                            : fileSha256
                              ? `SHA-256: ${formatSha256Short(fileSha256)}`
                              : 'PDF validated locally'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      aria-label="Remove selected PDF"
                      className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  id="sub-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {(fileError || errors.pdf) && (
                  <p className="mt-1.5 text-xs font-medium text-red-700" role="alert">
                    {fileError || errors.pdf}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sub-source-url" className="block text-xs font-medium text-[#0B1F3A]">
                  Original Source URL *
                </label>
                <input
                  id="sub-source-url"
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => {
                    setSourceUrl(e.target.value);
                    if (errors.sourceUrl) setErrors((p) => ({ ...p, sourceUrl: undefined }));
                  }}
                  placeholder="https://example-university.edu/exams/..."
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.sourceUrl
                      ? 'border-red-400 focus:ring-red-200'
                      : 'border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                  }`}
                />
                {errors.sourceUrl && (
                  <p className="mt-1 text-xs text-red-700">{errors.sourceUrl}</p>
                )}
              </div>

              <div className="pt-1">
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  <input
                    type="checkbox"
                    checked={permissionConfirmed}
                    onChange={(e) => {
                      setPermissionConfirmed(e.target.checked);
                      if (errors.permissionConfirmed) {
                        setErrors((p) => ({ ...p, permissionConfirmed: undefined }));
                      }
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#0B1F3A] focus:ring-[#0D9488]"
                  />
                  <span>
                    I confirm that I have permission to share this question
                    paper for educational use and that it contains no personal
                    student information. *
                  </span>
                </label>
                {errors.permissionConfirmed && (
                  <p className="mt-1.5 text-xs font-medium text-red-700" role="alert">
                    {errors.permissionConfirmed}
                  </p>
                )}
              </div>
            </fieldset>

            {uploadError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs text-red-800 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{uploadError}</p>
              </div>
            )}

            {/* Upload Progress Bar */}
            {isUploading && (
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-xs font-medium text-[#0B1F3A]">
                  <span>
                    {storageStatus?.configured
                      ? 'Uploading PDF to private pending storage…'
                      : 'Validating & preparing DEMO submission…'}
                  </span>
                  <span className="font-mono tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-transform duration-150 ease-out origin-left"
                    style={{ transform: `scaleX(${uploadProgress / 100})` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {storageStatus?.configured
                    ? 'Validated server-side with magic-byte checks and SHA-256 duplicate detection.'
                    : 'Simulated local DEMO progress only. Connect Supabase to enable private storage uploads.'}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Status on submit: <strong className="font-semibold text-[#0B1F3A]">PENDING</strong> · Admin approval required
              </p>
              <button
                type="submit"
                disabled={isUploading}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#0B1F3A] px-6 text-sm font-medium text-white transition-colors hover:bg-[#132C4E] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap"
              >
                {isUploading ? 'Processing DEMO…' : 'Submit for Review'}
              </button>
            </div>
          </form>

          {/* Right Sidebar: Review Policy + Temporary DEMO Queue */}
          <aside className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-[#F5F7FA]/70 p-5 sm:p-6">
              <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                How Review Works
              </h2>
              <ol className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                <li>
                  <strong className="font-medium text-[#0B1F3A]">1. Pending status:</strong>{' '}
                  Every submission starts as <span className="font-mono text-xs text-amber-700">PENDING</span> with a unique reference ID.
                </li>
                <li>
                  <strong className="font-medium text-[#0B1F3A]">2. Admin approval:</strong>{' '}
                  Submissions are never published automatically. An administrator must verify accuracy and permissions first.
                </li>
                <li>
                  <strong className="font-medium text-[#0B1F3A]">3. DEMO limitation:</strong>{' '}
                  Until a backend server is connected, submissions are temporary and cleared if you reload or close this tab.
                </li>
              </ol>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              {(() => {
                const pendingOnly = submissions.filter((item) => item.status === 'PENDING');
                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                        Pending Queue (DEMO Session)
                      </h2>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {pendingOnly.length}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Temporary preview only · not permanently saved.
                    </p>

                    {pendingOnly.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500">
                        No pending submissions in this session yet.
                      </p>
                    ) : (
                      <ul className="mt-4 divide-y divide-slate-100">
                        {pendingOnly.map((item) => (
                          <li key={item.id} className="flex items-start justify-between gap-3 py-3.5">
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                <span>{item.status} · Admin approval required</span>
                              </p>
                              <p className="mt-1 text-sm font-medium text-[#0B1F3A]">
                                {item.subject}{' '}
                                <span className="font-mono text-xs text-slate-500">
                                  ({item.subjectCode})
                                </span>
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                Ref: {item.referenceId}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {item.boardOrUniversity} · {item.course} · {item.year} · {item.examType}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                                {item.fileName} ({formatBytes(item.fileSizeBytes)})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveSubmission(item.id)}
                              aria-label={`Remove ${item.referenceId}`}
                              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                );
              })()}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
