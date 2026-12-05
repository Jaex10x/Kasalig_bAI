import { useEffect, useRef, useState } from 'react';
import Capybara from '../capybara/Capybara';
import './LogoutDialog.css';

/* What the capybara says, depending on which button you're leaning towards. */
const FACES = {
  idle: { mood: 'idle', message: 'Leaving already?' },
  stay: { mood: 'happy', message: "Great, let's keep going." },
  leave: { mood: 'sad', message: 'Your progress is saved.' },
  bye: { mood: 'happy', message: 'See you soon.' },
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Branded "are you sure?" dialog for logging out, with the capybara reacting
 * to whichever button you hover.
 *
 * Render it only while it should be shown, so each opening starts fresh.
 *
 * Props:
 *  - onCancel: called once the dialog has finished closing
 *  - onConfirm: called after the capybara has said goodbye
 */
export default function LogoutDialog({ onCancel, onConfirm }) {
  const [lean, setLean] = useState(null); // 'stay' | 'leave' | null
  const [phase, setPhase] = useState('open'); // 'open' | 'closing' | 'leaving'
  const stayRef = useRef(null);
  const leaveRef = useRef(null);

  // Put focus on the safe choice, and give it back to the Log out link on close.
  useEffect(() => {
    const returnTo = document.activeElement;
    const id = requestAnimationFrame(() => stayRef.current?.focus());
    return () => {
      cancelAnimationFrame(id);
      returnTo?.focus?.();
    };
  }, []);

  const close = () => {
    if (phase !== 'open') return;
    setPhase('closing');
    // A timer, not animationend: if the animation never runs, the invisible
    // layer would otherwise stay mounted and block every click.
    setTimeout(onCancel, prefersReducedMotion() ? 0 : 180);
  };

  const confirm = () => {
    if (phase !== 'open') return;
    setPhase('leaving');
    setTimeout(onConfirm, prefersReducedMotion() ? 0 : 950);
  };

  // Escape closes; Tab stays between the two buttons.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        (document.activeElement === stayRef.current ? leaveRef : stayRef).current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const face = phase === 'leaving' ? FACES.bye : FACES[lean ?? 'idle'];

  // Keyboard focus moves the capybara too, but a plain click-focus doesn't.
  const leanOn = (which) => ({
    onMouseEnter: () => setLean(which),
    onMouseLeave: () => setLean(null),
    onFocus: (e) => e.currentTarget.matches(':focus-visible') && setLean(which),
    onBlur: () => setLean(null),
  });

  return (
    <div className={`kd-logout-layer is-${phase}`}>
      <button type="button" className="kd-logout-backdrop" aria-label="Stay signed in" tabIndex={-1} onClick={close} />

      <div className="kd-logout-card" role="alertdialog" aria-modal="true" aria-labelledby="kd-logout-title" aria-describedby="kd-logout-desc">
        <div className="kd-logout-capy">
          <Capybara mood={face.mood} message={face.message} />
        </div>

        <h2 id="kd-logout-title">Log out of Kasalig bAI?</h2>
        <p id="kd-logout-desc">Your progress is saved. You'll just need to sign in again next time.</p>

        <div className="kd-logout-actions">
          <button ref={stayRef} type="button" className="kd-logout-btn is-stay" onClick={close} disabled={phase !== 'open'} {...leanOn('stay')}>
            Stay
          </button>
          <button ref={leaveRef} type="button" className="kd-logout-btn is-leave" onClick={confirm} disabled={phase !== 'open'} {...leanOn('leave')}>
            {phase === 'leaving' ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </div>
    </div>
  );
}
