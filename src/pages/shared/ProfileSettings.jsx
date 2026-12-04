import { useEffect, useRef, useState } from 'react';
import useAuth from '../../context/useAuth';
import { EMAIL_PATTERN, STUDENT_ID_PATTERN } from '../../services/authApi';
import { COURSES } from '../../data/courses';
import { Avatar } from '../../components/dashboard/DashWidgets';
import { CheckIcon, LockIcon } from '../../components/dashboard/DashIcons';
import './ProfileSettings.css';

const ROLE_LABELS = { student: 'Student', teacher: 'Teacher', admin: 'Administrator' };

/** The photo is cropped to a centred square of this many pixels before it is uploaded. */
const PHOTO_SIZE = 256;
/** Largest file accepted before shrinking it. */
const MAX_FILE_BYTES = 8 * 1024 * 1024;

function validate(form, isStudent) {
  const errors = {};
  const name = form.fullName.trim();
  if (!name) errors.fullName = 'Please enter your full name.';
  else if (name.length < 2) errors.fullName = 'Full name looks too short.';

  const id = form.email.trim();
  if (!id) errors.email = 'Please enter your institutional email.';
  else if (!EMAIL_PATTERN.test(id) && !(isStudent && STUDENT_ID_PATTERN.test(id))) {
    errors.email = isStudent ? 'Enter a valid email or student ID.' : 'Enter a valid email address.';
  }

  if (isStudent && !form.program.trim()) errors.program = 'Please select your course.';
  return errors;
}

/** Decodes an image file and returns it as a square JPEG data URL, cropped from the centre. */
async function toPhotoDataUrl(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('That file could not be opened as an image.'));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = PHOTO_SIZE;
    canvas.height = PHOTO_SIZE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background, not black
    ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      PHOTO_SIZE,
      PHOTO_SIZE
    );
    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Profile settings: the profile photo plus name, email and (for students) course. */
export default function ProfileSettings() {
  const { user, updateUser, updateAvatar } = useAuth();
  const isStudent = user.role === 'student';
  const isAdmin = user.role === 'admin';
  // Keep a program saved before the dropdown existed selectable, even if it is not in the list.
  const courseOptions = !user.program || COURSES.includes(user.program) ? COURSES : [user.program, ...COURSES];

  const saved = { fullName: user.fullName ?? '', email: user.email ?? '', program: user.program ?? '' };
  const [form, setForm] = useState(saved);
  const [photo, setPhoto] = useState(user.avatar ?? null);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [photoError, setPhotoError] = useState('');
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message }
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const photoChanged = photo !== (user.avatar ?? null);
  const detailsChanged =
    !isAdmin &&
    (form.fullName !== saved.fullName || form.email !== saved.email || (isStudent && form.program !== saved.program));
  const dirty = photoChanged || detailsChanged;

  // The "Saved" note fades away on its own.
  useEffect(() => {
    if (status?.type !== 'success') return undefined;
    const timer = setTimeout(() => setStatus(null), 3200);
    return () => clearTimeout(timer);
  }, [status]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    setForm(next);
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validate(next, isStudent)[name] }));
    setStatus(null);
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(form, isStudent)[name] }));
  };

  const pickPhoto = async (file) => {
    if (!file) return;
    setPhotoError('');
    setStatus(null);
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file (JPG, PNG or WebP).');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setPhotoError('That image is over 8 MB. Please choose a smaller one.');
      return;
    }
    try {
      setPhoto(await toPhotoDataUrl(file));
    } catch (err) {
      setPhotoError(err.message);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (!saving) pickPhoto(e.dataTransfer.files?.[0]);
  };

  const discard = () => {
    setForm(saved);
    setPhoto(user.avatar ?? null);
    setErrors({});
    setTouched({});
    setPhotoError('');
    setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !dirty) return;

    if (detailsChanged) {
      const found = validate(form, isStudent);
      setErrors(found);
      setTouched({ fullName: true, email: true, program: true });
      if (Object.keys(found).length > 0) return;
    }

    setSaving(true);
    setStatus(null);
    try {
      if (photoChanged) {
        const result = await updateAvatar(photo);
        if (!result?.ok) throw new Error(result?.error ?? 'Could not save your photo.');
      }
      if (detailsChanged) {
        const result = await updateUser({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          ...(isStudent && { program: form.program.trim() }),
        });
        if (!result?.ok) throw new Error(result?.error ?? 'Could not save your details.');
        setForm({ fullName: result.user.fullName, email: result.user.email, program: result.user.program ?? '' });
      }
      setTouched({});
      setStatus({ type: 'success', message: 'Changes saved' });
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Something went wrong. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const field = (name) => ({
    id: `profile-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    onBlur: handleBlur,
    disabled: saving || isAdmin,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `profile-${name}-error` : undefined,
  });

  const fieldError = (name) =>
    errors[name] && (
      <small id={`profile-${name}-error`} className="kd-field-error">
        {errors[name]}
      </small>
    );

  return (
    <section className="kd-stage kd-page kp-page">
      <header className="kd-page-head">
        <div>
          <p className="kd-eyebrow">Account</p>
          <h1>Profile settings</h1>
          <p>Your photo and details across Kasalig bAI.</p>
        </div>
      </header>

      <form className="kp-layout" onSubmit={handleSubmit} noValidate>
        {/* Left: who you are, with the photo */}
        <aside className="kd-card kp-card kp-summary">
          <div
            className={`kp-photo${dragging ? ' is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <button
              type="button"
              className="kp-photo-btn"
              onClick={() => fileRef.current?.click()}
              disabled={saving}
              aria-label={photo ? 'Change profile photo' : 'Upload a profile photo'}
            >
              {/* key: a new photo pops in */}
              <span key={photo ?? 'initials'} className="kp-photo-img">
                <Avatar name={form.fullName || user.fullName} size={132} src={photo} />
              </span>
              <span className="kp-photo-overlay" aria-hidden="true">
                <CameraIcon />
              </span>
            </button>
          </div>

          <div className="kp-photo-text">
            <strong className="kp-name">{form.fullName.trim() || user.fullName}</strong>
            <span className="kp-email">{user.email}</span>
            <span className="kp-meta">
              <span className="kp-role">{ROLE_LABELS[user.role]}</span>
              {isStudent && user.program && <span className="kp-program">{user.program}</span>}
            </span>
          </div>

          <div className="kp-photo-tools">
            <div className="kp-photo-actions">
              <button type="button" className="kp-btn kp-btn-soft" onClick={() => fileRef.current?.click()} disabled={saving}>
                {photo ? 'Change photo' : 'Upload photo'}
              </button>
              {photo && (
                <button
                  type="button"
                  className="kp-btn kp-btn-text"
                  onClick={() => {
                    setPhoto(null);
                    setPhotoError('');
                    setStatus(null);
                  }}
                  disabled={saving}
                >
                  Remove
                </button>
              )}
            </div>
            {photoError ? (
              <small className="kd-field-error" role="alert">{photoError}</small>
            ) : (
              <small className="kp-hint">JPG, PNG or WebP. Cropped to a square.</small>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="kd-sr-only"
            tabIndex={-1}
            onChange={(e) => {
              pickPhoto(e.target.files?.[0]);
              e.target.value = ''; // picking the same file again still fires onChange
            }}
          />
        </aside>

        {/* Right: the editable details and the save bar */}
        <div className="kd-card kp-card kp-details">
          <div className="kp-section">
            <div className="kp-section-head">
              <h2>Personal details</h2>
              {isAdmin && (
                <span className="kp-locked">
                  <LockIcon size={14} /> Managed by the school
                </span>
              )}
            </div>

            <div className="kp-fields">
              <label className="kd-field" htmlFor="profile-fullName">
                <span>Full name</span>
                <input {...field('fullName')} className="kd-input" type="text" autoComplete="name" placeholder="Juan Dela Cruz" />
                {fieldError('fullName')}
              </label>

              <label className="kd-field" htmlFor="profile-email">
                <span>{isStudent ? 'Institutional email or student ID' : 'Institutional email'}</span>
                <input {...field('email')} className="kd-input" type="text" inputMode="email" autoComplete="username" placeholder="2024-01530@cit.edu" />
                {fieldError('email')}
              </label>

              {isStudent && (
                <label className="kd-field kd-field-wide" htmlFor="profile-program">
                  <span>Course</span>
                  <select {...field('program')} className="kd-select">
                    <option value="" disabled>
                      Select your course
                    </option>
                    {courseOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {fieldError('program')}
                </label>
              )}
            </div>
          </div>

          {/* Save bar */}
          <div className="kp-footer">
            <p className={`kp-status${status ? ` is-${status.type}` : ''}`} role="status" aria-live="polite">
              {status?.type === 'success' && <CheckIcon size={16} />}
              {status?.message ?? (dirty ? 'You have unsaved changes.' : '')}
            </p>
            <div className="kp-footer-actions">
              {dirty && (
                <button type="button" className="kp-btn kp-btn-ghost" onClick={discard} disabled={saving}>
                  Discard
                </button>
              )}
              <button type="submit" className="kp-btn kp-btn-dark" disabled={!dirty || saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

const CameraIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
    <circle cx="12" cy="13.5" r="3.5" />
  </svg>
);
