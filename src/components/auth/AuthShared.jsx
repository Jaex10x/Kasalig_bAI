// Shared UI building blocks for the account feature pages.
import { useState } from 'react';
import { LogoMark, Wordmark } from '../brand/Brand';
import { PASSWORD_RULES } from '../../services/authApi';
import './AuthForm.css';

const EyeIcon = ({ open }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {!open && <line x1="3" y1="3" x2="21" y2="21" />}
  </svg>
);

/**
 * Page shell: cream background, brand, portal badge, title, tagline and footer links.
 * footerLinks: [{ label, page, href }]
 * companion:   optional node (e.g. a mascot) rendered beside the card.
 */
export function AuthLayout({
  badge,
  badgeVariant = 'student',
  title,
  hideTitle = false,
  footerLinks = [],
  onNavigate,
  companion,
  children,
}) {
  // The brand sits above the card; the card starts with the portal badge.
  const card = (
    <div className="kb-auth-column">
      <div className="kb-auth-brand">
        <LogoMark size={42} />
        <Wordmark className="kb-auth-brand-name" />
      </div>
      <section className="kb-auth-card" aria-labelledby="kb-auth-title">
        <header className="kb-auth-header">
          <span className={`kb-auth-badge is-${badgeVariant}`}>{badge}</span>
          <h1 id="kb-auth-title" className={hideTitle ? 'kb-sr-only' : 'kb-auth-title'}>{title}</h1>
          <p className="kb-auth-tagline">Understand. Improve. Excel.</p>
        </header>

        {children}

        {footerLinks.length > 0 && (
          <footer className="kb-auth-footer">
            {footerLinks.map(({ label, page, href }) => (
              <NavLink key={label} page={page} href={href} onNavigate={onNavigate}>
                {label}
              </NavLink>
            ))}
          </footer>
        )}
      </section>
    </div>
  );

  return (
    <main className="kb-auth-page">
      {companion ? (
        <div className="kb-auth-stage">
          {companion}
          {card}
        </div>
      ) : (
        card
      )}
    </main>
  );
}

/** In-app link that calls onNavigate(page) instead of reloading. */
export function NavLink({ page, href, onNavigate, children }) {
  return (
    <a
      href={href ?? `#${page}`}
      className="kb-auth-link"
      onClick={(e) => {
        e.preventDefault();
        onNavigate?.(page);
      }}
    >
      {children}
    </a>
  );
}

export function FieldError({ id, message }) {
  return message ? (
    <p id={`${id}-error`} className="kb-auth-error">{message}</p>
  ) : null;
}

export function FormAlert({ type, children }) {
  if (!children) return null;
  return (
    <div
      className={`kb-auth-alert is-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}

/** Labeled text input wired for accessible inline errors. */
export function TextField({ id, label, error, className = '', ...inputProps }) {
  return (
    <div className="kb-auth-field">
      <label htmlFor={id} className="kb-auth-label">{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`kb-auth-input${error ? ' has-error' : ''} ${className}`.trim()}
        {...inputProps}
      />
      <FieldError id={id} message={error} />
    </div>
  );
}

const ChevronIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

/**
 * Labeled dropdown, styled like the text inputs and wired for inline errors.
 * options: list of strings; placeholder: the empty first choice shown until one is picked.
 */
export function SelectField({ id, label, error, options, placeholder = 'Select…', ...selectProps }) {
  const isEmpty = !selectProps.value;

  return (
    <div className="kb-auth-field">
      <label htmlFor={id} className="kb-auth-label">{label}</label>
      <div className="kb-auth-select">
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`kb-auth-input${error ? ' has-error' : ''}${isEmpty ? ' is-placeholder' : ''}`}
          {...selectProps}
        >
          <option value="" disabled>{placeholder}</option>
          {options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <span className="kb-auth-select-icon"><ChevronIcon /></span>
      </div>
      <FieldError id={id} message={error} />
    </div>
  );
}

/**
 * Live checklist of the new-password rules, ticked off as the user types.
 * id: used so the password input can point at it with aria-describedby.
 */
export function PasswordRules({ id, password }) {
  return (
    <ul id={id} className="kb-auth-rules" aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.id} className={met ? 'is-met' : undefined}>
            <span className="kb-auth-rule-mark" aria-hidden="true">{met ? '✓' : '•'}</span>
            {rule.label}
            <span className="kb-sr-only">{met ? ' (done)' : ' (still needed)'}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Password field with a show/hide toggle.
 * showRules: list the new-password rules under the field (use on sign-up, not login).
 */
export function PasswordField({ id, label = 'Password', error, disabled, showRules = false, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const describedBy = [error && `${id}-error`, showRules && `${id}-rules`].filter(Boolean).join(' ') || undefined;

  return (
    <div className="kb-auth-field">
      <label htmlFor={id} className="kb-auth-label">{label}</label>
      <div className="kb-auth-password">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`kb-auth-input${error ? ' has-error' : ''}`}
          {...inputProps}
        />
        <button
          type="button"
          className="kb-auth-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          disabled={disabled}
        >
          <EyeIcon open={visible} />
        </button>
      </div>
      {showRules && <PasswordRules id={`${id}-rules`} password={inputProps.value ?? ''} />}
      <FieldError id={id} message={error} />
    </div>
  );
}
