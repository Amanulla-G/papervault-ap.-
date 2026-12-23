import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAdmin, requireAuth } from './auth.ts';
import type { AuthenticatedRequest } from './auth.ts';
import { isSupabaseStorageConfigured, serverEnv } from './env.ts';
import {
  buildDownloadFilename,
  generatePaperCode,
  generateSafeApprovedPath,
  generateSafePendingPath,
  generateSubmissionReference,
  isValidHttpUrl,
  mapStorageError,
  sanitizeDisplayFilename,
  validatePdfUpload,
} from './pdfSecurity.ts';
import { getSupabaseAdmin } from './supabase.ts';

export const apiRouter = express.Router();

// Memory storage with hard cap matching serverEnv.maxPdfBytes (default 15 MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: serverEnv.maxPdfBytes,
    files: 1,
    fields: 20,
  },
});

const CATEGORY_VALUES = [
  'school',
  'intermediate',
  'degree',
  'engineering',
  'diploma',
  'postgraduate',
] as const;

const EXAM_TYPE_VALUES = [
  'Regular',
  'Supplementary',
  'Public Exam',
  'Pre-Public',
  'Summative',
  'Half-Yearly',
  'Annual',
] as const;

const DOC_KIND_VALUES = [
  'Previous-Year Paper',
  'Model Paper',
  'Question Bank',
] as const;

const submissionMetaSchema = z.object({
  studentName: z.string().trim().max(120).optional(),
  email: z.string().trim().email().max(160),
  categoryId: z.enum(CATEGORY_VALUES),
  boardOrUniversity: z.string().trim().min(2).max(160),
  course: z.string().trim().min(2).max(80),
  branch: z.string().trim().min(2).max(80),
  semester: z.string().trim().min(2).max(60),
  subject: z.string().trim().min(2).max(160),
  subjectCode: z.string().trim().min(2).max(40),
  year: z.coerce.number().int().min(1990).max(new Date().getFullYear() + 1),
  regulation: z.string().trim().min(2).max(40),
  examType: z.enum(EXAM_TYPE_VALUES),
  sourceUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isValidHttpUrl, 'Source URL must begin with http:// or https://'),
  permissionConfirmed: z.enum(['true', '1']).or(z.literal(true)),
});

const sha256Schema = z.object({
  sha256: z.string().trim().regex(/^[0-9a-f]{64}$/i, 'Invalid SHA-256 hex digest.'),
});

const adminDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  documentKind: z.enum(DOC_KIND_VALUES),
  reviewNote: z.string().trim().max(1000).default(''),
  publishingPermission: z.boolean().default(false),
  isDownloadAuthorized: z.boolean().default(false),
  checklist: z.object({
    apRelevance: z.boolean(),
    boardVerified: z.boolean(),
    subjectVerified: z.boolean(),
    yearTypeVerified: z.boolean(),
    pagesReadable: z.boolean(),
    duplicateChecked: z.boolean(),
    sourcePermission: z.boolean(),
    documentClassified: z.boolean(),
  }),
});

const uuidSchema = z.string().uuid();

function handleMulterUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single('pdf')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const limitMb = Math.round(serverEnv.maxPdfBytes / (1024 * 1024));
        res.status(413).json({ error: `PDF exceeds the maximum allowed size of ${limitMb} MB.` });
        return;
      }
      res.status(400).json({ error: 'Invalid upload request. Upload a single PDF file only.' });
      return;
    }
    res.status(400).json({ error: 'Could not process the uploaded file.' });
  });
}

// ---------------------------------------------------------------------------
// 1. Public Storage Capability Check (no secrets, URLs, or credentials leaked)
// ---------------------------------------------------------------------------
apiRouter.get('/storage/status', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    configured: isSupabaseStorageConfigured(),
    buckets: {
      pending: serverEnv.pendingBucket,
      approved: serverEnv.approvedBucket,
    },
    maxFileSizeBytes: serverEnv.maxPdfBytes,
    signedUrlTtlSeconds: serverEnv.signedUrlTtlSeconds,
    approvedUrlTtlSeconds: serverEnv.approvedUrlTtlSeconds,
  });
});

// ---------------------------------------------------------------------------
// 2. Pre-upload SHA-256 Duplicate Check (authenticated students & admins)
// ---------------------------------------------------------------------------
apiRouter.post('/submissions/check-duplicate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
    return;
  }

  const parsed = sha256Schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid SHA-256 hash.' });
    return;
  }

  const sha256 = parsed.data.sha256.toLowerCase();

  try {
    const { data: existingPaper } = await admin
      .from('question_papers')
      .select('paper_code, verification_status')
      .eq('file_sha256', sha256)
      .maybeSingle();

    if (existingPaper) {
      res.json({
        duplicate: true,
        duplicateType: 'approved_paper',
        existingReference: existingPaper.paper_code,
      });
      return;
    }

    const { data: existingSub } = await admin
      .from('paper_submissions')
      .select('reference_id, status')
      .eq('file_sha256', sha256)
      .in('status', ['PENDING', 'APPROVED'])
      .maybeSingle();

    if (existingSub) {
      res.json({
        duplicate: true,
        duplicateType: 'active_submission',
        existingReference: existingSub.reference_id,
      });
      return;
    }

    res.json({ duplicate: false });
  } catch {
    res.status(500).json({ error: 'Could not verify duplicate status right now.' });
  }
});

// ---------------------------------------------------------------------------
// 3. Authenticated Student PDF Upload -> Private `papervault-pending` Bucket
// ---------------------------------------------------------------------------
apiRouter.post(
  '/submissions/upload',
  requireAuth,
  handleMulterUpload,
  async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin();
    const user = req.authUser;
    if (!admin || !user) {
      res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please attach a PDF file under the "pdf" field.' });
      return;
    }

    const metaParsed = submissionMetaSchema.safeParse(req.body);
    if (!metaParsed.success) {
      res.status(400).json({
        error: 'Validation failed.',
        details: metaParsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    const pdfCheck = validatePdfUpload({
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      buffer: file.buffer,
    });

    if (!pdfCheck.ok || !pdfCheck.sha256) {
      res.status(400).json({ error: pdfCheck.error ?? 'Invalid PDF file.' });
      return;
    }

    const meta = metaParsed.data;
    const sha256 = pdfCheck.sha256;
    const pendingPath = generateSafePendingPath(user.id, meta.year, sha256);
    const referenceId = generateSubmissionReference(meta.year);

    try {
      // Server-authoritative SHA-256 duplicate detection before uploading bytes
      const { data: existingPaper } = await admin
        .from('question_papers')
        .select('paper_code')
        .eq('file_sha256', sha256)
        .maybeSingle();

      if (existingPaper) {
        res.status(409).json({
          error: 'This exact PDF file is already published in PAPERVAULT.',
          duplicateType: 'approved_paper',
          existingReference: existingPaper.paper_code,
          sha256,
        });
        return;
      }

      const { data: existingSub } = await admin
        .from('paper_submissions')
        .select('reference_id, status')
        .eq('file_sha256', sha256)
        .in('status', ['PENDING', 'APPROVED'])
        .maybeSingle();

      if (existingSub) {
        res.status(409).json({
          error: 'This exact PDF file has already been submitted and is pending or approved.',
          duplicateType: 'active_submission',
          existingReference: existingSub.reference_id,
          sha256,
        });
        return;
      }

      // Upload strictly to the private pending bucket with a safe unique filename
      const { error: uploadError } = await admin.storage
        .from(serverEnv.pendingBucket)
        .upload(pendingPath, file.buffer, {
          contentType: 'application/pdf',
          cacheControl: '0',
          upsert: false,
        });

      if (uploadError) {
        const mapped = mapStorageError(uploadError);
        res.status(mapped.status).json({ error: mapped.message });
        return;
      }

      const { data: inserted, error: dbError } = await admin
        .from('paper_submissions')
        .insert({
          reference_id: referenceId,
          submitter_id: user.id,
          student_name: meta.studentName || null,
          contact_email: meta.email,
          category_id: meta.categoryId,
          board_name: meta.boardOrUniversity,
          course_name: meta.course,
          branch_name: meta.branch,
          semester_label: meta.semester,
          subject_name: meta.subject,
          subject_code: meta.subjectCode.toUpperCase(),
          exam_year: meta.year,
          regulation: meta.regulation,
          exam_type: meta.examType,
          source_url: meta.sourceUrl,
          permission_confirmed: true,
          storage_bucket: serverEnv.pendingBucket,
          pending_storage_path: pendingPath,
          original_filename: sanitizeDisplayFilename(file.originalname),
          mime_type: 'application/pdf',
          file_size_bytes: file.size,
          file_sha256: sha256,
          status: 'PENDING', // Always PENDING; never auto-published
        })
        .select('id, reference_id, status, file_size_bytes, file_sha256, created_at')
        .single();

      if (dbError || !inserted) {
        // Roll back the uploaded file so orphan PDFs never remain in private storage
        await admin.storage.from(serverEnv.pendingBucket).remove([pendingPath]);
        const isUniqueConflict =
          dbError && 'code' in dbError && dbError.code === '23505';
        res.status(isUniqueConflict ? 409 : 500).json({
          error: isUniqueConflict
            ? 'Duplicate PDF detected while saving submission.'
            : 'Could not save submission metadata. The uploaded file was removed.',
        });
        return;
      }

      res.status(201).json({
        id: inserted.id,
        referenceId: inserted.reference_id,
        status: inserted.status,
        fileSizeBytes: inserted.file_size_bytes,
        sha256: inserted.file_sha256,
        duplicateDetected: false,
        submittedAt: inserted.created_at,
      });
    } catch {
      res.status(500).json({ error: 'Unexpected error while processing PDF submission.' });
    }
  }
);

// ---------------------------------------------------------------------------
// 4. Student Own Submissions (ONLY permitted metadata, NO private storage paths)
// ---------------------------------------------------------------------------
apiRouter.get('/submissions/mine', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const user = req.authUser;
  if (!admin || !user) {
    res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
    return;
  }

  try {
    const { data, error } = await admin
      .from('paper_submissions')
      .select(
        'id, reference_id, status, category_id, board_name, course_name, branch_name, semester_label, subject_name, subject_code, exam_year, regulation, exam_type, original_filename, file_size_bytes, file_sha256, review_note, created_at, reviewed_at'
      )
      .eq('submitter_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      res.status(500).json({ error: 'Could not load your submissions.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ submissions: data ?? [] });
  } catch {
    res.status(500).json({ error: 'Could not load your submissions.' });
  }
});

// ---------------------------------------------------------------------------
// 5. Admin Submission Queue (DB-verified admin only)
// ---------------------------------------------------------------------------
apiRouter.get('/admin/submissions', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
    return;
  }

  try {
    const { data, error } = await admin
      .from('paper_submissions')
      .select(
        'id, reference_id, status, student_name, contact_email, category_id, board_name, course_name, branch_name, semester_label, subject_name, subject_code, exam_year, regulation, exam_type, document_kind, source_url, permission_confirmed, original_filename, file_size_bytes, file_sha256, duplicate_of_paper_id, duplicate_of_submission_id, review_note, created_at, reviewed_at'
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      res.status(500).json({ error: 'Could not load submission queue.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ submissions: data ?? [] });
  } catch {
    res.status(500).json({ error: 'Could not load submission queue.' });
  }
});

// ---------------------------------------------------------------------------
// 6. Admin Signed Review URL for Private `papervault-pending` PDF
// ---------------------------------------------------------------------------
apiRouter.get(
  '/admin/submissions/:id/review-url',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin();
    if (!admin) {
      res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
      return;
    }

    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      res.status(400).json({ error: 'Invalid submission identifier.' });
      return;
    }

    try {
      const { data: submission, error } = await admin
        .from('paper_submissions')
        .select('id, storage_bucket, pending_storage_path, reference_id')
        .eq('id', idCheck.data)
        .maybeSingle();

      if (error || !submission) {
        res.status(404).json({ error: 'Submission not found.' });
        return;
      }

      const { data: signed, error: signError } = await admin.storage
        .from(submission.storage_bucket)
        .createSignedUrl(submission.pending_storage_path, serverEnv.signedUrlTtlSeconds);

      if (signError || !signed?.signedUrl) {
        res.status(500).json({ error: 'Could not generate a review URL for this pending PDF.' });
        return;
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        referenceId: submission.reference_id,
        signedUrl: signed.signedUrl,
        expiresInSeconds: serverEnv.signedUrlTtlSeconds,
      });
    } catch {
      res.status(500).json({ error: 'Could not generate a review URL.' });
    }
  }
);

// ---------------------------------------------------------------------------
// 7. Admin Approve / Reject Decision (promotes PDF pending -> approved bucket)
// ---------------------------------------------------------------------------
apiRouter.post(
  '/admin/submissions/:id/decision',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin();
    const adminUser = req.authUser;
    if (!admin || !adminUser) {
      res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
      return;
    }

    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      res.status(400).json({ error: 'Invalid submission identifier.' });
      return;
    }

    const parsed = adminDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid verification decision payload.' });
      return;
    }

    const decision = parsed.data;

    try {
      const { data: submission, error: loadError } = await admin
        .from('paper_submissions')
        .select('*')
        .eq('id', idCheck.data)
        .maybeSingle();

      if (loadError || !submission) {
        res.status(404).json({ error: 'Submission not found.' });
        return;
      }

      if (submission.status !== 'PENDING') {
        res.status(409).json({ error: `Submission has already been marked ${submission.status}.` });
        return;
      }

      if (decision.decision === 'REJECT') {
        if (decision.reviewNote.length < 5) {
          res.status(400).json({ error: 'A rejection reason of at least 5 characters is required.' });
          return;
        }

        await admin.from('verification_records').insert({
          submission_id: submission.id,
          admin_id: adminUser.id,
          decision: 'REJECTED',
          document_kind: decision.documentKind,
          publishing_permission_granted: false,
          download_authorized: false,
          checklist: decision.checklist,
          review_note: decision.reviewNote,
        });

        await admin
          .from('paper_submissions')
          .update({
            status: 'REJECTED',
            document_kind: decision.documentKind,
            review_note: decision.reviewNote,
            reviewed_by: adminUser.id,
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', submission.id);

        res.json({ status: 'REJECTED', referenceId: submission.reference_id });
        return;
      }

      // APPROVE: enforce all 8 verification checklist confirmations AND publishing permission
      const allChecklistPassed = Object.values(decision.checklist).every(Boolean);
      if (!allChecklistPassed) {
        res.status(400).json({ error: 'All 8 verification checklist items must be confirmed before approval.' });
        return;
      }
      if (!decision.publishingPermission || submission.permission_confirmed !== true) {
        res.status(400).json({ error: 'Publishing permission must be verified before moving a PDF to approved storage.' });
        return;
      }

      // Re-check SHA-256 against published papers to guard race conditions
      const { data: dupPaper } = await admin
        .from('question_papers')
        .select('paper_code')
        .eq('file_sha256', submission.file_sha256)
        .maybeSingle();

      if (dupPaper) {
        res.status(409).json({
          error: `Cannot approve: exact SHA-256 duplicate of published paper ${dupPaper.paper_code}.`,
        });
        return;
      }

      // Download from private pending bucket and write to separate approved bucket
      const { data: pendingBlob, error: downloadError } = await admin.storage
        .from(submission.storage_bucket)
        .download(submission.pending_storage_path);

      if (downloadError || !pendingBlob) {
        res.status(502).json({ error: 'Could not read the pending PDF from private storage.' });
        return;
      }

      const approvedBuffer = Buffer.from(await pendingBlob.arrayBuffer());
      const approvedPath = generateSafeApprovedPath(
        submission.category_id,
        submission.exam_year,
        submission.file_sha256
      );

      const { error: copyError } = await admin.storage
        .from(serverEnv.approvedBucket)
        .upload(approvedPath, approvedBuffer, {
          contentType: 'application/pdf',
          cacheControl: '3600',
          upsert: false,
        });

      if (copyError) {
        const mapped = mapStorageError(copyError);
        res.status(mapped.status).json({ error: mapped.message });
        return;
      }

      const paperCode = generatePaperCode(
        submission.category_id,
        submission.subject_code,
        submission.exam_year
      );

      const { data: publishedPaper, error: insertPaperError } = await admin
        .from('question_papers')
        .insert({
          paper_code: paperCode,
          title: `${submission.subject_name} (${submission.exam_year})`,
          category_id: submission.category_id,
          board_name: submission.board_name,
          course_name: submission.course_name,
          branch_name: submission.branch_name,
          subject_name: submission.subject_name,
          subject_code: submission.subject_code,
          semester_label: submission.semester_label,
          regulation: submission.regulation,
          exam_year: submission.exam_year,
          exam_type: submission.exam_type,
          document_kind: decision.documentKind,
          source_url: submission.source_url,
          source_info: `Verified student contribution (${submission.reference_id})`,
          storage_bucket: serverEnv.approvedBucket,
          storage_path: approvedPath,
          file_sha256: submission.file_sha256,
          file_size_bytes: submission.file_size_bytes,
          verification_status: 'approved',
          publishing_permission: true,
          is_download_authorized: decision.isDownloadAuthorized,
          approved_by: adminUser.id,
          approved_at: new Date().toISOString(),
        })
        .select('id, paper_code')
        .single();

      if (insertPaperError || !publishedPaper) {
        // Roll back the approved bucket object so unindexed files are never exposed
        await admin.storage.from(serverEnv.approvedBucket).remove([approvedPath]);
        res.status(500).json({ error: 'Could not publish verified paper record. Storage promotion rolled back.' });
        return;
      }

      await admin.from('verification_records').insert({
        submission_id: submission.id,
        paper_id: publishedPaper.id,
        admin_id: adminUser.id,
        decision: 'APPROVED',
        document_kind: decision.documentKind,
        publishing_permission_granted: true,
        download_authorized: decision.isDownloadAuthorized,
        checklist: decision.checklist,
        review_note: decision.reviewNote || null,
      });

      await admin
        .from('paper_submissions')
        .update({
          status: 'APPROVED',
          published_paper_id: publishedPaper.id,
          document_kind: decision.documentKind,
          review_note: decision.reviewNote || null,
          reviewed_by: adminUser.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', submission.id);

      // Remove original file from private pending bucket once approved & indexed
      await admin.storage
        .from(submission.storage_bucket)
        .remove([submission.pending_storage_path]);

      res.json({
        status: 'APPROVED',
        referenceId: submission.reference_id,
        paperCode: publishedPaper.paper_code,
        paperId: publishedPaper.id,
      });
    } catch {
      res.status(500).json({ error: 'Unexpected error while finalizing verification decision.' });
    }
  }
);

// ---------------------------------------------------------------------------
// 8. Public Signed URL for APPROVED & PERMITTED Papers Only
// ---------------------------------------------------------------------------
apiRouter.get('/papers/:id/pdf-url', async (req: Request, res: Response) => {
  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(503).json({ configured: false, error: 'Supabase backend is not configured.' });
    return;
  }

  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid paper identifier.' });
    return;
  }

  const mode = req.query.mode === 'download' ? 'download' : 'preview';

  try {
    const { data: paper, error } = await admin
      .from('question_papers')
      .select(
        'id, paper_code, subject_code, exam_year, storage_bucket, storage_path, verification_status, publishing_permission, is_download_authorized'
      )
      .eq('id', idCheck.data)
      .maybeSingle();

    if (error || !paper) {
      res.status(404).json({ error: 'Approved question paper not found.' });
      return;
    }

    if (
      paper.verification_status !== 'approved' ||
      paper.publishing_permission !== true ||
      paper.storage_bucket !== serverEnv.approvedBucket
    ) {
      res.status(403).json({ error: 'This document is not approved or permitted for public access.' });
      return;
    }

    if (mode === 'download' && paper.is_download_authorized !== true) {
      res.status(403).json({ error: 'Downloading is not authorized for this document.' });
      return;
    }

    const { data: signed, error: signError } = await admin.storage
      .from(paper.storage_bucket)
      .createSignedUrl(
        paper.storage_path,
        serverEnv.approvedUrlTtlSeconds,
        mode === 'download'
          ? { download: buildDownloadFilename(paper.subject_code, paper.exam_year) }
          : undefined
      );

    if (signError || !signed?.signedUrl) {
      res.status(500).json({ error: 'Could not issue a signed PDF URL right now.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      paperCode: paper.paper_code,
      mode,
      signedUrl: signed.signedUrl,
      expiresInSeconds: serverEnv.approvedUrlTtlSeconds,
    });
  } catch {
    res.status(500).json({ error: 'Could not retrieve signed PDF access.' });
  }
});
