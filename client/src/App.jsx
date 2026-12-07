import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Layout from "./pages/Layout";
import Dashboard from "./pages/Dashboard";
import ResumeBuilder from "./pages/ResumeBuilder";
import Preview from "./pages/Preview";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ATSReport from "./pages/ATSReport";
import JobMatches from "./pages/JobMatches";
import Practice from "./pages/Practice";
import CareerReport from "./pages/CareerReport";
import PublicResume from "./pages/PublicResume";
import Profile from "./pages/Profile";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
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
    </>
  );
}

export default App;
