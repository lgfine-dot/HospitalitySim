import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import ScenarioPlayer from './pages/ScenarioPlayer';
import Results from './pages/Results';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Navigation from './components/Navigation';
import MobileNav from './components/MobileNav';
import { ToastProvider } from './components/Toast';

// Lazy-load heavy pages
const InstructorDashboard = lazy(() => import('./pages/InstructorDashboard'));
const CohortAnalytics = lazy(() => import('./pages/CohortAnalytics'));
const StudentProfile = lazy(() => import('./pages/StudentProfile'));
const ScenarioBuilder = lazy(() => import('./pages/ScenarioBuilder'));
const ScenarioLibrary = lazy(() => import('./pages/ScenarioLibrary'));
const HiringDashboard = lazy(() => import('./pages/HiringDashboard'));
const CreateInvitation = lazy(() => import('./pages/CreateInvitation'));
const CandidateAssessment = lazy(() => import('./pages/CandidateAssessment'));
const CandidateReport = lazy(() => import('./pages/CandidateReport'));
const CandidateComparison = lazy(() => import('./pages/CandidateComparison'));
const MyProfile = lazy(() => import('./pages/MyProfile'));
const PublicProfile = lazy(() => import('./pages/PublicProfile'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const BenchmarkAdmin = lazy(() => import('./pages/BenchmarkAdmin'));

function PageWrapper({ children }) {
  const location = useLocation();
  return (
    <div className="page-enter" key={location.pathname}>
      {children}
    </div>
  );
}

function LazyFallback() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-20">
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-4 w-72" />
        <div className="grid sm:grid-cols-3 gap-4 mt-8">
          <div className="skeleton h-32 rounded-xl" />
          <div className="skeleton h-32 rounded-xl" />
          <div className="skeleton h-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const hideNav = location.pathname.startsWith('/assess/') || location.pathname.startsWith('/profile/public/') || location.pathname.startsWith('/leaderboard/');

  return (
    <ToastProvider>
      <div className="min-h-screen bg-cream text-charcoal font-body">
        {!hideNav && <Navigation />}
        <div className={!hideNav ? 'pb-16 sm:pb-0' : ''}>
          <PageWrapper>
            <Suspense fallback={<LazyFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/scenario/:id" element={<ScenarioPlayer />} />
                <Route path="/results/:id" element={<Results />} />
                <Route path="/login" element={<Login />} />
                {/* Student */}
                <Route path="/profile" element={<MyProfile />} />
                <Route path="/profile/public/:shareToken" element={<PublicProfile />} />
                {/* Instructor */}
                <Route path="/instructor" element={<InstructorDashboard />} />
                <Route path="/instructor/cohort/:scenarioId" element={<CohortAnalytics />} />
                <Route path="/instructor/student/:userId" element={<StudentProfile />} />
                <Route path="/instructor/scenarios" element={<ScenarioLibrary />} />
                <Route path="/instructor/builder" element={<ScenarioBuilder />} />
                <Route path="/instructor/builder/:id" element={<ScenarioBuilder />} />
                {/* Hiring */}
                <Route path="/hiring" element={<HiringDashboard />} />
                <Route path="/hiring/new" element={<CreateInvitation />} />
                <Route path="/hiring/candidates/:sessionId" element={<CandidateReport />} />
                <Route path="/hiring/roles/:roleId/compare" element={<CandidateComparison />} />
                {/* Competition */}
                <Route path="/leaderboard/:scenarioId" element={<Leaderboard />} />
                {/* Admin */}
                <Route path="/admin/benchmark" element={<BenchmarkAdmin />} />
                {/* Public */}
                <Route path="/assess/:token" element={<CandidateAssessment />} />
                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </PageWrapper>
        </div>
        {!hideNav && <MobileNav />}
      </div>
    </ToastProvider>
  );
}
