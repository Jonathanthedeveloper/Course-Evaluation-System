import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import AppLayout from "./components/layout/app";
import AuthLayout from "./components/layout/auth";
import { StudentDashboard } from "./pages";
import AnalyticsDashboard from "./pages/analytics-dashboard";
import HomePage from "./pages/home";
import LoginPage from "./pages/auth/login";
import RegisterPage from "./pages/auth/register";
import CourseAssignmentPage from "./pages/course-assignment";
import CourseForumPage from "./pages/course-forum";
import EvaluateCoursePage from "./pages/evaluate-course";
import EvaluateLearningStylesPage from "./pages/evaluate-learning-styles";
import ForumListPage from "./pages/forum-list";
import LecturerDashboardPage from "./pages/lecturer-dashboard";
import ManageCoursesPage from "./pages/manage-courses";
import ManageUsersPage from "./pages/manage-users";
import SystemSettingsPage from "./pages/system-settings";
import ConvexAuthProvider from "./providers/ConvexAuthProvider";
import SystemSettingsProvider, {
  SettingsBanner,
} from "./providers/SystemSettingsProvider";

function App() {
  return (
    <ConvexAuthProvider>
      <SystemSettingsProvider>
        <BrowserRouter>
          <SettingsBanner />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthLayout />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<StudentDashboard />} />
              <Route
                path="evaluate-learning-style"
                element={<EvaluateLearningStylesPage />}
              />
              <Route path="evaluate-course" element={<EvaluateCoursePage />} />
              <Route path="forum" element={<ForumListPage />} />
              <Route path="forum/:courseId" element={<CourseForumPage />} />
              <Route
                path="lecturer-dashboard"
                element={<LecturerDashboardPage />}
              />
              <Route path="manage-courses" element={<ManageCoursesPage />} />
              <Route path="manage-users" element={<ManageUsersPage />} />
              <Route
                path="course-assignment"
                element={<CourseAssignmentPage />}
              />
              <Route path="analytics" element={<AnalyticsDashboard />} />
              <Route path="settings" element={<SystemSettingsPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SystemSettingsProvider>
      <Toaster richColors />
    </ConvexAuthProvider>
  );
}

export default App;
