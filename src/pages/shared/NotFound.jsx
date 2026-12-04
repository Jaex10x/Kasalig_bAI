import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { LogoMark, Wordmark } from '../../components/brand/Brand';
import Capybara from '../../components/capybara/Capybara';
import './NotFound.css';

/**
 * The 404 page: always a full page of its own with the sad capybara, never inside the
 * dashboard frame. `inDashboard` only changes where the buttons lead (the dashboard instead
 * of the landing page). When a dashboard page renders it (e.g. an unknown gap report id),
 * it covers the whole screen and the dashboard behind it is made inert, so neither the
 * sidebar nor the top bar can be seen, clicked or tabbed to.
 * `title`, `message`, `backTo` and `backLabel` let a page explain what was not found.
 */
export default function NotFound({
  inDashboard = false,
  title = 'Page not found',
  message = 'The page you are looking for does not exist or may have been moved.',
  backTo,
  backLabel,
}) {
  const { pathname } = useLocation();
  const home = inDashboard ? '/dashboard' : '/';
  const to = backTo ?? home;
  const label = backLabel ?? (inDashboard ? 'Back to dashboard' : 'Back to home');

  useEffect(() => {
    const previous = document.title;
    document.title = `404 · ${title} | Kasalig bAI`;
    return () => {
      document.title = previous;
    };
  }, [title]);

  // Hide the app behind the 404 from keyboard and screen readers, and stop it scrolling.
  useEffect(() => {
    const root = document.getElementById('root');
    const { overflow } = document.body.style;
    if (root) root.inert = true;
    document.body.style.overflow = 'hidden';
    return () => {
      if (root) root.inert = false;
      document.body.style.overflow = overflow;
    };
  }, []);

  const page = (
    <main className="nf-page">
      <Link to={home} className="nf-brand" aria-label="Kasalig bAI home">
        <LogoMark size={36} />
        <Wordmark />
      </Link>

      <div className="nf-card" role="alert">
        <div className="nf-capy">
          <Capybara mood="sad" message="Aww… I looked everywhere, but this page isn't here." />
        </div>
        <p className="nf-code" aria-hidden="true">
          4<span>0</span>4
        </p>
        <h1 className="nf-title">{title}</h1>
        <p className="nf-text">{message}</p>
        <p className="nf-path">
          <code>{pathname}</code>
        </p>
        <div className="nf-actions">
          <Link to={to} className="nf-btn nf-btn-dark">
            {label}
          </Link>
          {to !== home && (
            <Link to={home} className="nf-btn nf-btn-ghost">
              {inDashboard ? 'Dashboard home' : 'Home'}
            </Link>
          )}
        </div>
      </div>
    </main>
  );

  // Rendered outside #root, so it stays usable while #root is inert.
  return createPortal(page, document.body);
}
