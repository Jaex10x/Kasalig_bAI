import { useState } from 'react';
import { AUTH_ENDPOINTS, EMAIL_PATTERN, STUDENT_ID_PATTERN, postJson } from '../../services/authApi';
import { AuthLayout, FormAlert, NavLink, PasswordField, TextField } from './AuthShared';
import PokeableCapybara from '../capybara/PokeableCapybara';
import { pointAtForm } from './pointAtForm';

const ROLE_CONFIG = {
  student: {
    badge: 'Student Portal',
    // No visible heading under the badge; screen readers still hear it.
    title: 'Student sign in',
    hideTitle: true,
    greeting: 'Hi there! Ready to learn today?',
    idLabel: 'Institutional email / Student ID',
    idPlaceholder: 'Email address / ID number',
    endpoint: AUTH_ENDPOINTS.studentLogin,
    footerLinks: [
      { label: 'About', page: 'landing', href: '#about' },
      { label: 'Teacher login', page: 'teacher-login' },
    ],
    validateId: (id) => {
      if (!id) return 'Please enter your institutional email or student ID.';
      if (!EMAIL_PATTERN.test(id) && !STUDENT_ID_PATTERN.test(id)) {
        return 'Enter a valid email or student ID.';
      }
      return undefined;
    },
  },
  teacher: {
    badge: 'Teacher Portal',
    title: 'Teacher sign in',
    hideTitle: true,
    greeting: 'Welcome, teacher! Ready for class?',
    endpoint: AUTH_ENDPOINTS.teacherLogin,
    idLabel: 'Institutional email',
    idPlaceholder: 'teacher@cit.edu',
    footerLinks: [
      { label: 'About', page: 'landing', href: '#about' },
      { label: 'Student login', page: 'student-login' },
    ],
    validateId: (id) => {
      if (!id) return 'Please enter your institutional email.';
      if (!EMAIL_PATTERN.test(id)) return 'Enter a valid email address.';
      return undefined;
    },
  },
  admin: {
    badge: 'Admin Portal',
    title: 'Administrator sign in',
    greeting: 'Hello, admin! Let\'s check on the school.',
    endpoint: AUTH_ENDPOINTS.adminLogin,
    idLabel: 'Administrator email',
    idPlaceholder: 'admin@cit.edu',
    footerLinks: [
      { label: 'Teacher login', page: 'teacher-login' },
      { label: 'Student login', page: 'student-login' },
    ],
    validateId: (id) => {
      if (!id) return 'Please enter your administrator email.';
      if (!EMAIL_PATTERN.test(id)) return 'Enter a valid email address.';
      return undefined;
    },
  },
};

const INITIAL_FORM = { email: '', password: '' };

function validate(form, config) {
  const errors = {};
  const idError = config.validateId(form.email.trim());
  if (idError) errors.email = idError;
  if (!form.password) errors.password = 'Please enter your password.';
  return errors;
}

/** Picks the capybara's mood + speech bubble from the current form state. */
function getCompanionState({ submitting, success, passwordFocused, authFailed, serverError, errors, greeting }) {
  if (submitting) return { mood: 'thinking', message: 'Signing you in…' };
  if (success) return { mood: 'happy', message: 'Welcome back!' };
  // Checked before passwordFocused: after pressing Enter the cursor is still in the
  // password box, but we want the pout to show until the user starts typing again.
  if (authFailed) return { mood: 'pout', message: 'That email or password is incorrect. Please try again.' };
  if (passwordFocused) return { mood: 'eyes-closed', message: "I won't look while you type your password." };
  if (serverError) return { mood: 'sad', message: "We can't reach the server right now. Please try again shortly." };
  if (errors.password) return { mood: 'sad', message: "Don't forget your password!" };
  return { mood: 'idle', message: greeting };
}

/**
 * Login page for students and teachers.
 *
 * Props:
 *  - role: 'student' (default) | 'teacher'
 *  - onSubmit({ email, password, role }): returns (or resolves to) { ok, user?, error? }.
 *    The app passes AuthProvider's login, which calls the backend.
 *  - onLogin(user, role): called after a successful login.
 *  - onNavigate(page): used for sign-up, forgot-password and footer links.
 *  - flash: optional { type: 'success' | 'error', message } shown above the form.
 */
export default function Login({ role = 'student', onSubmit, onLogin, onNavigate, flash }) {
  const config = ROLE_CONFIG[role] ?? ROLE_CONFIG.student;
  const idPrefix = `${role}-login`;

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [authFailed, setAuthFailed] = useState(false);
  const [success, setSuccess] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    setForm(next);
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(next, config)[name] }));
    }
    if (serverError) setServerError('');
    if (authFailed) setAuthFailed(false);
    if (success) setSuccess(false);
  };

  const handleFocus = (e) => {
    if (e.target.name === 'password') setPasswordFocused(true);
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    if (name === 'password') setPasswordFocused(false);
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(form, config)[name] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationErrors = validate(form, config);
    setErrors(validationErrors);
    setTouched({ email: true, password: true });
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setServerError('');
    setAuthFailed(false);
    setSuccess(false);

    const credentials = { email: form.email.trim(), password: form.password, role };

    try {
      let user;
      if (onSubmit) {
        // AuthProvider's login: { ok, user } | { ok: false, error }; throws if the server fails.
        const result = await onSubmit(credentials);
        if (!result?.ok) {
          setAuthFailed(true);
          setServerError(result?.error ?? 'Incorrect email or password.');
          setForm((prev) => ({ ...prev, password: '' }));
          return;
        }
        user = result.user;
      } else {
        // Fallback: call the backend directly.
        user = await postJson(config.endpoint, {
          email: credentials.email,
          password: credentials.password,
        });
      }
      setForm(INITIAL_FORM);
      setTouched({});
      setSuccess(true);
      onLogin?.(user, role);
    } catch (err) {
      const isAuthError = err.status === 401 || err.status === 403;
      setAuthFailed(isAuthError);
      // Never reveal which credential was wrong.
      setServerError(isAuthError ? 'Incorrect email or password.' : err.message);
      setForm((prev) => ({ ...prev, password: '' }));
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (name) => ({
    id: `${idPrefix}-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    onFocus: handleFocus,
    onBlur: handleBlur,
    disabled: submitting,
    error: errors[name],
  });

  const companion = getCompanionState({
    submitting,
    success,
    passwordFocused,
    authFailed,
    serverError,
    errors,
    greeting: config.greeting,
  });

  return (
    <AuthLayout
      badge={config.badge}
      badgeVariant={role === 'student' ? 'student' : 'teacher'}
      title={config.title}
      hideTitle={config.hideTitle}
      footerLinks={config.footerLinks}
      onNavigate={onNavigate}
      companion={
        <PokeableCapybara mood={companion.mood} message={companion.message} pointer={pointAtForm} />
      }
    >
      <form className="kb-auth-form" onSubmit={handleSubmit} noValidate>
        {flash && <FormAlert type={flash.type}>{flash.message}</FormAlert>}
        <FormAlert type="error">{serverError}</FormAlert>

        <TextField
          {...fieldProps('email')}
          label={config.idLabel}
          type="text"
          inputMode="email"
          autoComplete="username"
          placeholder={config.idPlaceholder}
        />
        <PasswordField
          {...fieldProps('password')}
          autoComplete="current-password"
          placeholder="Password"
        />

        <button type="submit" className="kb-auth-submit" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Login'}
        </button>

        {role === 'admin' ? (
          <p className="kb-auth-note">Administrator accounts are created by the school. Contact IT if you need access.</p>
        ) : role === 'teacher' ? (
          <p className="kb-auth-note">
            Teacher accounts are created by your school administrator. Ask them for your login
            details or a password reset.
          </p>
        ) : (
          <>
            <p className="kb-auth-switch">
              Forgot password?{' '}
              <NavLink page="forgot-password" onNavigate={onNavigate}>Click here</NavLink>
            </p>
            <p className="kb-auth-switch">
              New here?{' '}
              <NavLink page="register" onNavigate={onNavigate}>Sign up</NavLink>
            </p>
          </>
        )}
      </form>
    </AuthLayout>
  );
}

export const StudentLogin = (props) => <Login {...props} role="student" />;
export const TeacherLogin = (props) => <Login {...props} role="teacher" />;
export const AdminLogin = (props) => <Login {...props} role="admin" />;
