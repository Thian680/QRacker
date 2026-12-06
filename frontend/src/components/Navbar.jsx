import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import Logo from "./Logo";

const LINKS = {
  admin: [
    { to: "/admin", label: "Dashboard", end: true },
    { to: "/admin/pending", label: "Students" },
    { to: "/admin/sessions", label: "Sessions" },
    { to: "/profile", label: "Profile" },
  ],
  student: [
    { to: "/student", label: "Dashboard", end: true },
    { to: "/student/scan", label: "Scan" },
    { to: "/student/history", label: "History" },
    { to: "/profile", label: "Profile" },
  ],
};

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-brand-tint text-brand-dark" : "text-ink hover:bg-paper"
  }`;

// Top bar. Guests see Log in / Register buttons. Logged-in users see their links:
// on a phone they wrap onto a second row, so no menu button is needed.
export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link to={user ? `/${user.role}` : "/"} aria-label="QRacker home">
          <Logo />
        </Link>

        {user && (
          <nav className="order-last flex w-full gap-1 md:order-none md:w-auto" aria-label="Main">
            {LINKS[user.role].map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden items-center gap-2 text-sm sm:flex">
                <Avatar name={user.full_name} src={user.avatar_url} size="h-8 w-8" text="text-xs" />
                <span className="max-w-[10rem] truncate font-medium">{user.full_name}</span>
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
