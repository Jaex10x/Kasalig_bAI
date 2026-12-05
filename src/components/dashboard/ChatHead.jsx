import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Capybara from '../capybara/Capybara';
import { TutorPanel } from '../../pages/student/TutorChat';
import { XIcon } from './DashIcons';

/**
 * Kasalig chat head: a fixed button in the bottom-right corner that opens a chat window
 * with the tutor over the current page, like a messaging widget. The conversation is kept
 * while the student moves between pages (the window is only hidden when closed), and
 * "Open full page" moves to the tutor page.
 *
 * The wrapper ignores the pointer so the page under it stays clickable; only the
 * window, the bubble and the head take clicks.
 */
export default function ChatHead() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false); // the window mounts on first open, then stays
  const faceRef = useRef(null);

  const show = () => {
    setStarted(true);
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
    faceRef.current?.focus();
  };

  // Esc closes the window.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      faceRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const actions = (
    <div className="kd-chatbox-actions">
      <button
        type="button"
        className="kd-chatbox-icon"
        aria-label="Open full page"
        title="Open full page"
        onClick={() => {
          setOpen(false);
          navigate('/dashboard/tutor');
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
        </svg>
      </button>
      <button type="button" className="kd-chatbox-icon" aria-label="Close chat" title="Close" onClick={hide}>
        <XIcon size={18} />
      </button>
    </div>
  );

  return (
    <div className={`kd-chathead kd-no-print ${open ? 'is-open' : ''}`}>
      {started && (
        <div className="kd-chatbox" role="dialog" aria-label="Chat with Kasalig" hidden={!open}>
          <TutorPanel variant="widget" headerActions={actions} active={open} />
        </div>
      )}

      <div className="kd-chathead-row">
        {!open && !started && (
          <button type="button" className="kd-chathead-bubble" onClick={show}>
            Stuck on a topic? Ask me!
          </button>
        )}
        <button
          ref={faceRef}
          type="button"
          className={`kd-chathead-face ${open ? 'is-open' : ''}`}
          aria-label={open ? 'Close chat with Kasalig' : 'Chat with Kasalig'}
          aria-expanded={open}
          title={open ? 'Close chat' : 'Chat with Kasalig'}
          onClick={open ? hide : show}
        >
          {open ? (
            <span className="kd-chathead-close" aria-hidden="true">
              <XIcon size={24} />
            </span>
          ) : (
            <span className="kd-chathead-crop">
              <Capybara mood="happy" />
            </span>
          )}
          {!open && <span className="kd-chathead-online" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
