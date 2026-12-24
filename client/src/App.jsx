import { lazy, Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";

const Layout = lazy(() => import('./pages/Layout'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ResumeBuilder = lazy(() => import('./pages/ResumeBuilder'));
const Preview = lazy(() => import('./pages/Preview'));
const Login = lazy(() => import('./pages/Login'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ProtectedRoute = lazy(() => import('./components/auth/ProtectedRoute'));
const GuestRoute = lazy(() => import('./components/auth/GuestRoute'));
const ATSReport = lazy(() => import('./pages/ATSReport'));
const JobMatches = lazy(() => import('./pages/JobMatches'));
const Practice = lazy(() => import('./pages/Practice'));
const CareerReport = lazy(() => import('./pages/CareerReport'));
const PublicResume = lazy(() => import('./pages/PublicResume'));
const Profile = lazy(() => import('./pages/Profile'));

function RouteLoading() {
  return <div className="grid min-h-48 place-items-center text-emerald-800" role="status" aria-live="polite"><span className="inline-flex items-center gap-2"><LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Loading page</span></div>;
}

function App() {
  return (
    <>
      <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<GuestRoute><Home /></GuestRoute>} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        <Route path="/reset-password" element={<GuestRoute><ResetPassword /></GuestRoute>} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="builder/:resumeId" element={<ResumeBuilder />} />
          <Route path="resume/:resumeId/ats" element={<ATSReport />} />
          <Route path="jobs" element={<JobMatches />} />
          <Route path="practice" element={<Practice />} />
          <Route path="report" element={<CareerReport />} />
        </Route>

        <Route path="/view/:resumeId" element={<Preview />} />
        <Route path="/share/:shareId" element={<PublicResume />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}

export default App;
