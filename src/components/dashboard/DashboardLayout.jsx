import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, matchPath, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../context/useAuth';
import { useStaffGate, useStudentGate, useSyncError } from '../../store/learningStore';
import { Avatar, EmptyState } from './DashWidgets';
import PageErrorBoundary from './PageErrorBoundary';
import ChatHead from './ChatHead';
import LogoutDialog from './LogoutDialog';
import {
  BarsIcon,
  BookIcon,
  BotIcon,
  ChartIcon,
  ChatIcon,
  DocIcon,
  HistoryIcon,
  HomeIcon,
  LibraryIcon,
  LogoutIcon,
  MapIcon,
  PathIcon,
  QuizIcon,
  UserIcon,
  UsersIcon,
  XIcon,
} from './DashIcons';
import { LogoMark, Wordmark } from '../brand/Brand';
import './Dashboard.css';

/* The navigation for each role, grouped by what people come to do. */
const NAV = {
  student: [
    {
      label: 'Learn',
      links: [
        { to: '/dashboard', label: 'Home', icon: HomeIcon, end: true },
        { to: '/dashboard/my-courses', label: 'My courses', icon: BookIcon },
        { to: '/dashboard/quiz', label: 'Quizzes', icon: QuizIcon },
        { to: '/dashboard/path', label: 'Learning path', icon: PathIcon },
        { to: '/dashboard/tutor', label: 'Ask Kasalig', icon: ChatIcon },
      ],
    },
    {
      label: 'Track',
      links: [
        { to: '/dashboard/results', label: 'Gap report', icon: ChartIcon },
        { to: '/dashboard/progress', label: 'Progress', icon: HistoryIcon },
      ],
    },
  ],
  // One list, no group headings. `also` keeps an item highlighted on the other tabs of its section.
  teacher: [
    {
      label: null,
      links: [
        { to: '/dashboard', label: 'Dashboard', icon: HomeIcon, end: true },
        { to: '/dashboard/courses', label: 'Courses', icon: BookIcon },
        { to: '/dashboard/students', label: 'Students', icon: UsersIcon },
        { to: '/dashboard/quizzes', label: 'Assessments', icon: DocIcon, also: ['/dashboard/resources'] },
        { to: '/dashboard/gaps', label: 'Gap Analytics', icon: BotIcon, also: ['/dashboard/curriculum'] },
        { to: '/dashboard/class-progress', label: 'Progress', icon: BarsIcon },
      ],
    },
  ],
  admin: [
    {
      label: 'School',
      links: [
        { to: '/dashboard', label: 'School analytics', icon: ChartIcon, end: true },
        { to: '/dashboard/teachers', label: 'Teachers', icon: UserIcon },
        { to: '/dashboard/classes', label: 'Classes', icon: UserIcon },
        { to: '/dashboard/subjects', label: 'Subjects', icon: LibraryIcon },
      ],
    },
    {
      label: 'Curriculum',
      links: [{ to: '/dashboard/curriculum', label: 'Curriculum map', icon: MapIcon }],
    },
  ],
};

const ROLE_LABELS = { student: 'Student', teacher: 'Teacher', admin: 'Administrator' };

/**
 * The app frame for signed-in pages: the page, and a grouped sidebar that stays a slim strip of
 * icons until the pointer rests on it (or keyboard focus enters it), then slides open over the
 * page (Dashboard.css). On phones it is a drawer opened from the top bar.
 */
export default function DashboardLayout() {
  const { user, logout, isPreview } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const groups = NAV[user.role] ?? NAV.student;
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  // The page name for the phone top bar.
  const current = groups
    .flatMap((g) => g.links)
    .find(
      (l) =>
        matchPath({ path: l.to, end: Boolean(l.end) }, location.pathname) ||
        (l.also ?? []).some((p) => matchPath({ path: p, end: false }, location.pathname))
    );

  // A one-off message handed over by the previous page (e.g. "Welcome back").
  const [flash, setFlash] = useState(location.state?.flash ?? null);
  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(null), 4000);
    return () => clearTimeout(timer);
  }, [flash]);

  // Escape closes the phone menu.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleLogout = () => {
    navigate('/login', {
      replace: true,
      state: { flash: { type: 'success', message: 'You have been logged out.' } },
    });
    logout();
  };

  const closeMenu = () => setMenuOpen(false);

  // The Kasalig chat head: students only, and not on the tutor page itself.
  const showChatHead = user.role === 'student' && !matchPath({ path: '/dashboard/tutor', end: false }, location.pathname);

  return (
    <div className="kd-app">
      {/* Phone top bar */}
      <header className="kd-topbar kd-no-print">
        <button type="button" className="kd-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} aria-controls="kd-sidebar">
          <span />
          <span />
          <span />
        </button>
        <strong className="kd-topbar-title">{current?.label ?? (location.pathname === '/dashboard/profile' ? 'Profile' : 'Kasalig bAI')}</strong>
        <Link to="/dashboard/profile" aria-label="Profile settings" className="kd-topbar-avatar">
          <Avatar name={user.fullName} size={34} src={user.avatar} />
        </Link>
      </header>

      <div className="kd-frame">
        {menuOpen && <button type="button" className="kd-scrim" aria-label="Close menu" onClick={closeMenu} />}

        <nav id="kd-sidebar" className={`kd-sidebar kd-no-print ${menuOpen ? 'is-open' : ''}`} aria-label="Dashboard">
          <div className="kd-brand">
            <Link to="/dashboard" className="kd-brand-link" onClick={closeMenu}>
              <LogoMark size={36} />
              <Wordmark />
            </Link>
            <button type="button" className="kd-drawer-close" onClick={closeMenu} aria-label="Close menu">
              <XIcon size={20} />
            </button>
          </div>

          <div className="kd-nav-groups">
            {groups.map((group) => (
              <div key={group.label ?? 'main'} className="kd-nav-group">
                {group.label && <p className="kd-nav-label">{group.label}</p>}
                <ul>
                  {group.links.map(({ to, label, icon: Icon, end, also = [] }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={end}
                        className={({ isActive }) =>
                          `kd-nav-link${isActive || also.some((p) => matchPath({ path: p, end: false }, location.pathname)) ? ' active' : ''}`
                        }
                        data-tip={label}
                        onClick={closeMenu}
                      >
                        <Icon size={20} />
                        <span>{label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="kd-account">
            <NavLink
              to="/dashboard/profile"
              className={({ isActive }) => `kd-account-card${isActive ? ' active' : ''}`}
              data-tip="Profile settings"
              onClick={closeMenu}
            >
              <Avatar name={user.fullName} size={38} src={user.avatar} />
              <span className="kd-account-text">
                <strong>{user.fullName}</strong>
                <small>{ROLE_LABELS[user.role]}{isPreview ? ' · preview' : ''}</small>
              </span>
            </NavLink>
            <button type="button" className="kd-nav-link kd-logout" onClick={() => setConfirmingLogout(true)} data-tip="Log out">
              <LogoutIcon size={20} />
              <span>Log out</span>
            </button>
          </div>
        </nav>

        <main className={`kd-main${showChatHead ? ' has-chathead' : ''}`}>
          {isPreview && (
            <p className="kd-preview-bar kd-no-print">
              Preview mode: signed in as a sample {ROLE_LABELS[user.role].toLowerCase()} without the backend. Only available in development.
            </p>
          )}
          {flash && (
            <p className={`kd-toast is-${flash.type ?? 'success'}`} role="status">
              {flash.message}
            </p>
          )}
          <SyncErrorToast />
          {/* The key remounts the gate if the role ever changes, so each role keeps its own fixed hooks. */}
          {user.role === 'student' ? <StudentGate key="student" /> : <StaffGate key="staff" />}
        </main>
      </div>

      {showChatHead && <ChatHead />}

      {confirmingLogout && <LogoutDialog onCancel={() => setConfirmingLogout(false)} onConfirm={handleLogout} />}
    </div>
  );
}

/* --- Loading the saved data before showing a page ----------------------------- */

function StudentGate() {
  return <Gate {...useStudentGate()} />;
}

function StaffGate() {
  return <Gate {...useStaffGate()} />;
}

/** Shows the page once its data has loaded from the server, with a retry if that failed. */
function Gate({ status, error, retry }) {
  const location = useLocation();
  if (status === 'ready') {
    return (
      <PageErrorBoundary resetKey={location.pathname}>
        <Outlet />
      </PageErrorBoundary>
    );
  }
  if (status === 'error') {
    return (
      <section className="kd-stage kd-page">
        <EmptyState
          icon="offline"
          title="Could not load your data"
          action={
            <button type="button" className="kd-btn kd-btn-dark" onClick={retry}>
              Try again
            </button>
          }
        >
          {error} Check that the Kasalig bAI server is running.
        </EmptyState>
      </section>
    );
  }
  return (
    <section className="kd-stage kd-page" aria-busy="true">
      <EmptyState icon="loading" title="Loading your data…" />
    </section>
  );
}

/** A save that failed: the page has already been put back to what the server has. */
function SyncErrorToast() {
  const { message, dismiss } = useSyncError();
  if (!message) return null;
  return (
    <p className="kd-toast is-error" role="alert">
      {message}{' '}
      <button type="button" className="kd-link-btn" onClick={dismiss}>
        Dismiss
      </button>
    </p>
  );
}

/** Lets only the listed roles see a page; everyone else goes back to their own home. */
export function RoleOnly({ roles, children }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? children : <Navigate to="/dashboard" replace />;
}
