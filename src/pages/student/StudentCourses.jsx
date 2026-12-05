import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../context/useAuth';
import { subjectForCourseCode, topicsOf } from '../../data/curriculum';
import { hasNotes } from '../../data/notes';
import { enrollApi } from '../../services/coursesApi';
import { CURRICULUM, SEMESTER_LABELS, YEAR_LABELS, courseLabel, termLabel } from '../../data/bsitCurriculum';
import { EmptyState } from '../../components/dashboard/DashWidgets';
import { PlusIcon } from '../../components/dashboard/DashIcons';

const unitsOf = (c) => (c.units === null || c.units === undefined ? 0 : Number(c.units));

/** The first topic of a class that has notes, or null when the class has none yet. */
const firstNoteOf = (course) => {
  const subject = subjectForCourseCode(course.subjectCode);
  return subject ? topicsOf(subject.id).find((t) => hasNotes(t.id))?.id ?? null : null;
};

/** The student's status in a class; older servers only sent `enrolled`. */
const statusOf = (x) => x.status ?? (x.enrolled ? 'enrolled' : 'none');

/** One class: subject, section, teacher, term and units, with the action that fits its status. */
function ClassCard({ course, status, busy, onRequest, onLeave }) {
  return (
    <li className={`kd-class-card ${status === 'enrolled' ? 'is-enrolled' : ''} ${status === 'pending' ? 'is-pending' : ''}`}>
      <div className="kd-class-main">
        <span className="kd-class-code">{course.subjectCode ?? 'Class'}</span>
        <strong>{course.title}</strong>
        <small className="kd-muted">
          {[course.section && `Section ${course.section}`, course.teacherName && `with ${course.teacherName}`].filter(Boolean).join(' · ')}
        </small>
        <small className="kd-muted">
          {[termLabel(course.yearLevel, course.semester), course.units !== null && course.units !== undefined ? `${Number(course.units)} units` : null]
            .filter(Boolean)
            .join(' · ')}
        </small>
        {status === 'declined' && <small className="kd-class-declined">Your teacher declined your last request.</small>}
      </div>
      {status === 'enrolled' && (
        <div className="kd-class-actions">
          <span className="kd-chip kd-chip-ok">Enrolled</span>
          {firstNoteOf(course) && (
            <Link to={`/dashboard/notes/${firstNoteOf(course)}`} className="kd-link-btn kd-small">
              Notes
            </Link>
          )}
          <button type="button" className="kd-link-btn kd-small" onClick={onLeave} disabled={busy}>
            Drop
          </button>
        </div>
      )}
      {status === 'pending' && (
        <div className="kd-class-actions">
          <span className="kd-chip kd-chip-wait">Waiting for approval</span>
          <button type="button" className="kd-link-btn kd-small" onClick={onLeave} disabled={busy}>
            Cancel request
          </button>
        </div>
      )}
      {(status === 'none' || status === 'declined') && (
        <button type="button" className="kd-btn kd-btn-dark kd-btn-sm" onClick={onRequest} disabled={busy}>
          {busy ? 'Enrolling…' : (<><PlusIcon size={15} /> {status === 'declined' ? 'Enroll again' : 'Enroll'}</>)}
        </button>
      )}
    </li>
  );
}

/**
 * Student: joining classes. Browse the classes teachers have opened (by year and semester of the
 * curriculum) and ask to join; the teacher approves each request before the student is enrolled.
 * Pending requests can be cancelled, and enrolled classes dropped.
 */
export default function StudentCourses() {
  const { authRequest, isPreview } = useAuth();
  const api = useMemo(() => enrollApi(authRequest), [authRequest]);

  const [items, setItems] = useState(null); // [{ course, status }]
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null); // { type: 'ok' | 'error', text }
  const [year, setYear] = useState('all');
  const [semester, setSemester] = useState('all');
  const [query, setQuery] = useState('');

  const fetchItems = useCallback(
    () =>
      api
        .list()
        .then((list) => setItems(Array.isArray(list) ? list.map((x) => ({ course: x.course, status: statusOf(x) })) : []))
        .catch((err) => setLoadError(err.message)),
    [api]
  );

  useEffect(() => {
    if (!isPreview) fetchItems();
  }, [fetchItems, isPreview]);

  const retry = () => {
    setLoadError('');
    setItems(null);
    fetchItems();
  };

  const setStatus = (courseId, status, countDelta = 0) =>
    setItems((list) =>
      list.map((x) =>
        x.course.id === courseId ? { course: { ...x.course, studentCount: x.course.studentCount + countDelta }, status } : x
      )
    );

  const requestToJoin = async (course) => {
    setBusyId(course.id);
    setMessage(null);
    try {
      await api.requestToJoin(course.id);
      setStatus(course.id, 'pending');
      const who = course.teacherName ? course.teacherName : 'your teacher';
      setMessage({ type: 'ok', text: `Request sent. You will be enrolled in ${courseLabel(course)} once ${who} approves it.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const leave = async (course, status) => {
    const enrolled = status === 'enrolled';
    if (enrolled && !window.confirm(`Drop ${courseLabel(course)}? Your quiz results stay saved.`)) return;
    setBusyId(course.id);
    setMessage(null);
    try {
      await api.leave(course.id);
      // A class closed to requests disappears once left; an open one goes back to the available list.
      if (course.selfEnroll) setStatus(course.id, 'none', enrolled ? -1 : 0);
      else setItems((list) => list.filter((x) => x.course.id !== course.id));
      setMessage({ type: 'ok', text: enrolled ? `You dropped ${courseLabel(course)}.` : `Request to join ${courseLabel(course)} cancelled.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const head = (
    <header className="kd-page-head">
      <div>
        <p className="kd-eyebrow">Enrollment</p>
        <h1>My courses</h1>
        <p>
          Ask to join the classes you are taking this term ({CURRICULUM.program}, curriculum {CURRICULUM.schoolYear}). Your
          teacher approves each request; once you are enrolled, they see your results.
        </p>
      </div>
    </header>
  );

  if (isPreview) {
    return (
      <section className="kd-stage kd-page">
        {head}
        <article className="kd-card">
          <EmptyState icon="offline" title="Enrollment needs the backend">
            Preview mode has no server to enroll you in classes. Log in with a real student account.
          </EmptyState>
        </article>
      </section>
    );
  }

  const list = items ?? [];
  const enrolled = list.filter((x) => x.status === 'enrolled').map((x) => x.course);
  const pending = list.filter((x) => x.status === 'pending').map((x) => x.course);
  const totalUnits = enrolled.reduce((sum, c) => sum + unitsOf(c), 0);
  const q = query.trim().toLowerCase();
  const available = list
    .filter((x) => x.status === 'none' || x.status === 'declined')
    .filter((x) => year === 'all' || String(x.course.yearLevel) === year)
    .filter((x) => semester === 'all' || String(x.course.semester) === semester)
    .filter((x) => `${x.course.subjectCode ?? ''} ${x.course.title} ${x.course.section ?? ''} ${x.course.teacherName ?? ''}`.toLowerCase().includes(q));

  return (
    <section className="kd-stage kd-page">
      {head}

      {message && (
        <p className={`kd-enroll-msg is-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}

      {loadError ? (
        <article className="kd-card">
          <EmptyState icon="offline" title="Could not load classes" action={<button type="button" className="kd-btn kd-btn-dark" onClick={retry}>Try again</button>}>
            {loadError}
          </EmptyState>
        </article>
      ) : items === null ? (
        <article className="kd-card">
          <p className="kd-muted" aria-busy="true">Loading classes…</p>
        </article>
      ) : (
        <>
          <article className="kd-card">
            <header className="kd-card-head">
              <div>
                <h2>Enrolled</h2>
                <p>
                  {enrolled.length} class{enrolled.length === 1 ? '' : 'es'} · {totalUnits} unit{totalUnits === 1 ? '' : 's'}
                </p>
              </div>
            </header>
            {enrolled.length === 0 ? (
              <p className="kd-muted">
                {pending.length
                  ? 'You are not enrolled yet. Your requests below are waiting for your teacher.'
                  : 'You are not enrolled in any class yet. Ask to join yours from the list below.'}
              </p>
            ) : (
              <ul className="kd-class-list">
                {enrolled.map((c) => (
                  <ClassCard key={c.id} course={c} status="enrolled" busy={busyId === c.id} onLeave={() => leave(c, 'enrolled')} />
                ))}
              </ul>
            )}
          </article>

          {pending.length > 0 && (
            <article className="kd-card">
              <header className="kd-card-head">
                <div>
                  <h2>Waiting for approval</h2>
                  <p>Your teacher has not answered these requests yet. You are enrolled once they approve.</p>
                </div>
              </header>
              <ul className="kd-class-list">
                {pending.map((c) => (
                  <ClassCard key={c.id} course={c} status="pending" busy={busyId === c.id} onLeave={() => leave(c, 'pending')} />
                ))}
              </ul>
            </article>
          )}

          <article className="kd-card">
            <header className="kd-card-head">
              <div>
                <h2>Available classes</h2>
                <p>Classes your teachers have opened. Send a request; your teacher approves it.</p>
              </div>
            </header>
            <div className="kd-toolbar">
              <input
                className="kd-input kd-input-sm"
                type="search"
                placeholder="Search by code, subject, section or teacher"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search classes"
              />
              <select className="kd-select kd-select-sm" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year level">
                <option value="all">All years</option>
                {Object.entries(YEAR_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
              <select className="kd-select kd-select-sm" value={semester} onChange={(e) => setSemester(e.target.value)} aria-label="Semester">
                <option value="all">All semesters</option>
                {Object.entries(SEMESTER_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </div>
            {available.length === 0 ? (
              <p className="kd-muted">
                {list.some((x) => x.status === 'none' || x.status === 'declined')
                  ? 'No classes match your filters.'
                  : 'No open classes right now. Your teacher can also add you to their class directly.'}
              </p>
            ) : (
              <ul className="kd-class-list">
                {available.map((x) => (
                  <ClassCard
                    key={x.course.id}
                    course={x.course}
                    status={x.status}
                    busy={busyId === x.course.id}
                    onRequest={() => requestToJoin(x.course)}
                  />
                ))}
              </ul>
            )}
          </article>
        </>
      )}
    </section>
  );
}
