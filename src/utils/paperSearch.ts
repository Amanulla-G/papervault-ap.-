import { ExamType, FilterState, PaperRecord } from '../types/paper';

export const EMPTY_FILTERS: FilterState = {
  query: '',
  subjectCode: '',
  categoryId: 'all',
  board: 'all',
  course: 'all',
  branch: 'all',
  semester: 'all',
  regulation: 'all',
  subject: 'all',
  year: 'all',
  examType: 'all',
  sortBy: 'newest',
};

export function inferExamType(session: string): ExamType {
  const lower = session.toLowerCase();
  if (lower.includes('supp')) return 'Supplementary';
  if (lower.includes('pre-public')) return 'Pre-Public';
  if (lower.includes('public')) return 'Public Exam';
  if (lower.includes('summative')) return 'Summative';
  if (lower.includes('half')) return 'Half-Yearly';
  if (lower.includes('annual')) return 'Annual';
  return 'Regular';
}

function getSearchHaystack(paper: PaperRecord): string {
  return [
    paper.title,
    paper.subject,
    paper.code,
    paper.boardOrUniversity,
    paper.course,
    paper.branch,
    paper.semester,
    paper.regulation,
    String(paper.year),
    paper.examType,
    paper.examSession,
    paper.language,
    paper.verificationStatus,
  ]
    .join(' ')
    .toLowerCase();
}

export function searchAndFilterPapers(
  records: PaperRecord[],
  filters: FilterState
): PaperRecord[] {
  const queryTokens = filters.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const codeQuery = filters.subjectCode.trim().toLowerCase();

  const matches = records.filter((paper) => {
    if (filters.categoryId !== 'all' && paper.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.board !== 'all' && paper.boardOrUniversity !== filters.board) {
      return false;
    }
    if (filters.course !== 'all' && paper.course !== filters.course) {
      return false;
    }
    if (filters.branch !== 'all' && paper.branch !== filters.branch) {
      return false;
    }
    if (filters.semester !== 'all' && paper.semester !== filters.semester) {
      return false;
    }
    if (filters.regulation !== 'all' && paper.regulation !== filters.regulation) {
      return false;
    }
    if (filters.subject !== 'all' && paper.subject !== filters.subject) {
      return false;
    }
    if (filters.year !== 'all' && String(paper.year) !== filters.year) {
      return false;
    }
    if (filters.examType !== 'all' && paper.examType !== filters.examType) {
      return false;
    }
    if (codeQuery && !paper.code.toLowerCase().includes(codeQuery)) {
      return false;
    }
    if (queryTokens.length > 0) {
      const haystack = getSearchHaystack(paper);
      if (!queryTokens.every((token) => haystack.includes(token))) {
        return false;
      }
    }
    return true;
  });

  return [...matches].sort((a, b) => {
    switch (filters.sortBy) {
      case 'oldest':
        return a.year - b.year || a.title.localeCompare(b.title);
      case 'title':
        return a.title.localeCompare(b.title);
      case 'subject':
        return a.subject.localeCompare(b.subject) || b.year - a.year;
      case 'board':
        return a.boardOrUniversity.localeCompare(b.boardOrUniversity) || b.year - a.year;
      case 'newest':
      default:
        return b.year - a.year || a.title.localeCompare(b.title);
    }
  });
}

export function getRelatedPapers(
  allPapers: PaperRecord[],
  current: PaperRecord,
  limit = 3
): PaperRecord[] {
  return allPapers
    .filter((candidate) => candidate.id !== current.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.categoryId === current.categoryId) score += 4;
      if (candidate.boardOrUniversity === current.boardOrUniversity) score += 3;
      if (candidate.course === current.course) score += 2;
      if (candidate.branch === current.branch && current.branch !== 'General') score += 2;
      if (candidate.subject === current.subject) score += 3;
      if (candidate.regulation === current.regulation) score += 1;
      return { candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.candidate.year - a.candidate.year)
    .slice(0, limit)
    .map((item) => item.candidate);
}

export interface ActiveFilterEntry {
  key: keyof FilterState;
  label: string;
  value: string;
  clearValue: string;
}

export function getActiveFilterEntries(
  filters: FilterState,
  options?: { omitCategory?: boolean }
): ActiveFilterEntry[] {
  const entries: ActiveFilterEntry[] = [];

  if (filters.query.trim()) {
    entries.push({ key: 'query', label: 'Search', value: filters.query.trim(), clearValue: '' });
  }
  if (filters.subjectCode.trim()) {
    entries.push({
      key: 'subjectCode',
      label: 'Code',
      value: filters.subjectCode.trim(),
      clearValue: '',
    });
  }
  if (!options?.omitCategory && filters.categoryId !== 'all') {
    entries.push({
      key: 'categoryId',
      label: 'Level',
      value: filters.categoryId,
      clearValue: 'all',
    });
  }
  if (filters.board !== 'all') {
    entries.push({ key: 'board', label: 'Board', value: filters.board, clearValue: 'all' });
  }
  if (filters.course !== 'all') {
    entries.push({ key: 'course', label: 'Course', value: filters.course, clearValue: 'all' });
  }
  if (filters.branch !== 'all') {
    entries.push({ key: 'branch', label: 'Branch', value: filters.branch, clearValue: 'all' });
  }
  if (filters.semester !== 'all') {
    entries.push({ key: 'semester', label: 'Semester', value: filters.semester, clearValue: 'all' });
  }
  if (filters.regulation !== 'all') {
    entries.push({
      key: 'regulation',
      label: 'Regulation',
      value: filters.regulation,
      clearValue: 'all',
    });
  }
  if (filters.subject !== 'all') {
    entries.push({ key: 'subject', label: 'Subject', value: filters.subject, clearValue: 'all' });
  }
  if (filters.year !== 'all') {
    entries.push({ key: 'year', label: 'Year', value: filters.year, clearValue: 'all' });
  }
  if (filters.examType !== 'all') {
    entries.push({ key: 'examType', label: 'Exam Type', value: filters.examType, clearValue: 'all' });
  }

  return entries;
}

export interface RecoveryHint {
  entry: ActiveFilterEntry;
  matchCount: number;
}

export function getRecoveryHints(
  records: PaperRecord[],
  filters: FilterState,
  options?: { omitCategory?: boolean }
): RecoveryHint[] {
  const entries = getActiveFilterEntries(filters, options);
  const hints: RecoveryHint[] = [];

  for (const entry of entries) {
    const relaxed = { ...filters, [entry.key]: entry.clearValue };
    const count = searchAndFilterPapers(records, relaxed).length;
    if (count > 0) {
      hints.push({ entry, matchCount: count });
    }
  }

  return hints.sort((a, b) => b.matchCount - a.matchCount).slice(0, 3);
}
