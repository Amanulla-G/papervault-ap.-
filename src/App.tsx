import { useCallback, useMemo, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { BrowsePage } from './components/BrowsePage';
import { CategoriesPage } from './components/CategoriesPage';
import { CategoryBrowsePage } from './components/CategoryBrowsePage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { InfoPages } from './components/InfoPages';
import { LoginModal } from './components/LoginModal';
import { Navbar } from './components/Navbar';
import { PaperDetailsPage } from './components/PaperDetailsPage';
import { SavedPage } from './components/SavedPage';
import { SubmitPaperPage } from './components/SubmitPaperPage';
import {
  INITIAL_DEMO_REPORTS,
  INITIAL_DEMO_SUBMISSIONS,
} from './data/adminDemoData';
import { DEMO_PAPERS } from './data/demoCatalog';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  CategoryId,
  DemoSubmission,
  DemoUser,
  FilterState,
  PageRoute,
  PaperRecord,
  PaperReport,
  SubmissionReviewStatus,
} from './types/paper';
import { EMPTY_FILTERS } from './utils/paperSearch';

export default function App() {
  const [activeRoute, setActiveRoute] = useState<PageRoute>('home');
  const [activeCategoryId, setActiveCategoryId] = useState<CategoryId>('school');
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  const [savedIds, setSavedIds, clearSavedIds] = useLocalStorage<string[]>(
    'papervault_saved_ids_v1',
    []
  );
  const [recentSearches, setRecentSearches, clearRecentSearches] =
    useLocalStorage<string[]>('papervault_recent_searches_v1', []);
  const [paperReports, setPaperReports] = useLocalStorage<PaperReport[]>(
    'papervault_paper_reports_v1',
    INITIAL_DEMO_REPORTS
  );
  const [demoUser, setDemoUser] = useLocalStorage<DemoUser | null>(
    'papervault_demo_user_v1',
    null
  );

  // Temporary DEMO session submissions: NEVER permanently saved and NEVER auto-published to Browse
  const [demoSubmissions, setDemoSubmissions] = useState<DemoSubmission[]>(
    INITIAL_DEMO_SUBMISSIONS
  );

  const selectedPaper = useMemo(
    () => DEMO_PAPERS.find((p) => p.id === selectedPaperId) ?? null,
    [selectedPaperId]
  );

  const navigateTo = useCallback((route: PageRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenPaperDetails = useCallback(
    (paper: PaperRecord) => {
      setSelectedPaperId(paper.id);
      navigateTo('details');
    },
    [navigateTo]
  );

  const recordRecentSearch = useCallback(
    (term: string) => {
      const cleaned = term.trim();
      if (cleaned.length < 2) return;
      setRecentSearches((prev) =>
        [cleaned, ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 5)
      );
    },
    [setRecentSearches]
  );

  const handleToggleSave = useCallback(
    (paperId: string) => {
      setSavedIds((prev) =>
        prev.includes(paperId)
          ? prev.filter((id) => id !== paperId)
          : [paperId, ...prev]
      );
    },
    [setSavedIds]
  );

  const handleSearchFromHome = useCallback(
    (query: string) => {
      if (query) {
        recordRecentSearch(query);
      }
      setFilters({
        ...EMPTY_FILTERS,
        query,
      });
      navigateTo('browse');
    },
    [navigateTo, recordRecentSearch]
  );

  const handleOpenCategory = useCallback(
    (categoryId: CategoryId, preset?: { course?: string; branch?: string }) => {
      setActiveCategoryId(categoryId);
      setFilters({
        ...EMPTY_FILTERS,
        categoryId,
        course: preset?.course ?? 'all',
        branch: preset?.branch ?? 'all',
      });
      navigateTo('category');
    },
    [navigateTo]
  );

  const handleSelectBoard = useCallback(
    (boardName: string) => {
      setFilters({
        ...EMPTY_FILTERS,
        board: boardName,
      });
      navigateTo('browse');
    },
    [navigateTo]
  );

  const handleUpdateSubmissionStatus = useCallback(
    (
      id: string,
      status: SubmissionReviewStatus,
      reviewNote: string,
      documentKind: DemoSubmission['documentKind']
    ) => {
      setDemoSubmissions((prev) =>
        prev.map((sub) =>
          sub.id === id ? { ...sub, status, reviewNote, documentKind } : sub
        )
      );
    },
    []
  );

  const handleUpdateReportStatus = useCallback(
    (id: string, status: NonNullable<PaperReport['status']>) => {
      setPaperReports((prev) =>
        prev.map((rep) => (rep.id === id ? { ...rep, status } : rep))
      );
    },
    [setPaperReports]
  );

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0B1F3A]">
      <Navbar
        activeRoute={
          activeRoute === 'category' || activeRoute === 'details'
            ? 'browse'
            : activeRoute
        }
        savedCount={savedIds.length}
        demoUser={demoUser}
        onNavigate={navigateTo}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={() => setDemoUser(null)}
      />

      <main className="flex-1 pb-16 md:pb-0">
        {activeRoute === 'home' && (
          <HomePage
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onPreviewPaper={handleOpenPaperDetails}
            onSearchSubmit={handleSearchFromHome}
            onSelectCategory={(catId) => handleOpenCategory(catId)}
            onSelectBoard={handleSelectBoard}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'browse' && (
          <BrowsePage
            papers={DEMO_PAPERS}
            filters={filters}
            savedIds={savedIds}
            recentSearches={recentSearches}
            onChangeFilters={setFilters}
            onResetFilters={() => setFilters(EMPTY_FILTERS)}
            onRecordSearch={recordRecentSearch}
            onOpenCategoryPage={(catId) => handleOpenCategory(catId)}
            onToggleSave={handleToggleSave}
            onPreviewPaper={handleOpenPaperDetails}
            onApplyRecentSearch={(term) => {
              recordRecentSearch(term);
              setFilters({ ...filters, query: term });
            }}
            onClearRecentSearches={clearRecentSearches}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'categories' && (
          <CategoriesPage
            onSelectCategory={handleOpenCategory}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'category' && (
          <CategoryBrowsePage
            categoryId={activeCategoryId}
            allPapers={DEMO_PAPERS}
            filters={filters}
            savedIds={savedIds}
            onSwitchCategory={(catId) => handleOpenCategory(catId)}
            onChangeFilters={setFilters}
            onResetFilters={() =>
              setFilters({
                ...EMPTY_FILTERS,
                categoryId: activeCategoryId,
              })
            }
            onToggleSave={handleToggleSave}
            onPreviewPaper={handleOpenPaperDetails}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'details' && (
          <PaperDetailsPage
            paper={selectedPaper}
            allPapers={DEMO_PAPERS}
            savedIds={savedIds}
            reports={paperReports}
            onToggleSave={handleToggleSave}
            onOpenDetails={handleOpenPaperDetails}
            onSubmitReport={(report) =>
              setPaperReports((prev) => [{ ...report, status: 'Open' }, ...prev])
            }
            onSelectCategory={(catId) => handleOpenCategory(catId)}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'submit' && (
          <SubmitPaperPage
            submissions={demoSubmissions}
            onAddSubmission={(entry) => setDemoSubmissions((prev) => [entry, ...prev])}
            onRemoveSubmission={(id) =>
              setDemoSubmissions((prev) => prev.filter((item) => item.id !== id))
            }
          />
        )}

        {activeRoute === 'admin' && (
          <AdminDashboardPage
            submissions={demoSubmissions}
            reports={paperReports}
            onUpdateSubmissionStatus={handleUpdateSubmissionStatus}
            onUpdateReportStatus={handleUpdateReportStatus}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'saved' && (
          <SavedPage
            papers={DEMO_PAPERS}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onClearSaved={clearSavedIds}
            onPreviewPaper={handleOpenPaperDetails}
            onNavigate={navigateTo}
          />
        )}

        {activeRoute === 'about' && <AboutPage onNavigate={navigateTo} />}

        {(activeRoute === 'contact' ||
          activeRoute === 'privacy' ||
          activeRoute === 'terms' ||
          activeRoute === 'copyright' ||
          activeRoute === 'help') && (
          <InfoPages route={activeRoute} onNavigate={navigateTo} />
        )}
      </main>

      <Footer
        onNavigate={navigateTo}
        onSelectCategory={(catId) => handleOpenCategory(catId)}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLogin={(user) => setDemoUser(user)}
      />
    </div>
  );
}
