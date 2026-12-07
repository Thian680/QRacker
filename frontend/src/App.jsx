import { Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import SessionAlert from "./components/SessionAlert";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFoundPage from "./pages/NotFoundPage";
import AdminDashboard from "./pages/admin/Dashboard";
import PendingStudents from "./pages/admin/PendingStudents";
import Sessions from "./pages/admin/Sessions";
import SessionAttendance from "./pages/admin/SessionAttendance";
import StudentDashboard from "./pages/student/Dashboard";
import Scan from "./pages/student/Scan";
import History from "./pages/student/History";
import Profile from "./pages/Profile";

const admin = (page) => <ProtectedRoute role="admin">{page}</ProtectedRoute>;
const student = (page) => <ProtectedRoute role="student">{page}</ProtectedRoute>;

export default function App() {
  const { user } = useAuth();
  // The home page is a full-screen intro with its own look, so it has no top bar.
  const onHomePage = useLocation().pathname === "/";

  return (
    <div className="flex min-h-screen flex-col">
      {!onHomePage && <Navbar />}
      <main className="flex-1">
        {!onHomePage && user?.role === "student" && (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <SessionAlert />
          </div>
        )}
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/profile"
            element={<ProtectedRoute>{<Profile />}</ProtectedRoute>}
          />
          <Route path="/admin" element={admin(<AdminDashboard />)} />
          <Route path="/admin/pending" element={admin(<PendingStudents />)} />
          <Route path="/admin/sessions" element={admin(<Sessions />)} />
          <Route
            path="/admin/sessions/:id"
            element={admin(<SessionAttendance />)}
          />
          <Route path="/student" element={student(<StudentDashboard />)} />
          <Route path="/student/scan" element={student(<Scan />)} />
          <Route path="/student/history" element={student(<History />)} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
