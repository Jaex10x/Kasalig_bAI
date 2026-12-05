import { useMemo } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import { GAP_TYPES, SEVERITIES, competenciesOf, topicById } from '../../data/curriculum';
import { courseTopicGroups } from '../../lib/courseScope';
import { courseLabel } from '../../data/bsitCurriculum';
import { hasNotes, noteSlug, notesFor } from '../../data/notes';
import { useStudentProgress } from '../../hooks/dashboardHooks';
import { EmptyState } from '../../components/dashboard/DashWidgets';
import { ArrowIcon, BackIcon, ChatIcon } from '../../components/dashboard/DashIcons';
import { NoteSections } from '../../components/dashboard/NoteBlocks';
import NotFound from '../shared/NotFound';

/* ---------------------------------------------------------------------------
 * Course notes: tutorial-style study notes for every topic of the student's
 * enrolled courses. A sidebar lists the courses and their topics (topics with
 * an open gap are flagged); the article explains the topic with examples, code,
 * common mistakes and a quick self-check, then links to practice, the tutor and
 * further reading.
 * ------------------------------------------------------------------------- */

export default function CourseNotes() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { myCourses, gaps, classData } = useStudentProgress();

  // Enrolled courses, each with the topics that have notes, in syllabus order. A course without
  // built-in content shows "coming soon".
  const groups = useMemo(
    () => courseTopicGroups(myCourses ?? []).map((g) => ({ ...g, topics: g.topics.filter((t) => hasNotes(t.id)) })),
    [myCourses]
  );

  const allTopics = groups.flatMap((g) => g.topics);
  const gapOf = (id) => gaps.find((g) => g.topic.id === id)?.status?.gap ?? null;

  if (classData.loading && !myCourses?.length) {
    return (
      <section className="kd-stage kd-page">
        <p className="kd-muted" aria-busy="true">Loading notes…</p>
      </section>
    );
  }

  if (!allTopics.length) {
    return (
      <section className="kd-stage kd-page">
        <EmptyState
          icon="book"
          title={myCourses?.length ? 'No notes for your classes yet' : 'Enroll in a class to see its notes'}
          action={<Link to="/dashboard/my-courses" className="kd-btn kd-btn-dark">Go to My courses</Link>}
        >
          {myCourses?.length
            ? 'Notes are ready for CSIT121, CSIT221 and CSIT226. Notes for your other classes are on the way.'
            : 'Notes follow the syllabus of each class you are enrolled in.'}
        </EmptyState>
      </section>
    );
  }

  // No topic picked: open the first topic with an open gap, otherwise the first topic.
  if (!topicId) {
    const start = allTopics.find((t) => gapOf(t.id)) ?? allTopics[0];
    return <Navigate to={`/dashboard/notes/${start.id}`} replace />;
  }

  if (!hasNotes(topicId)) {
    return (
      <NotFound
        inDashboard
        title="Notes not found"
        message="There are no notes at this address. Pick a topic from your course notes instead."
        backTo="/dashboard/notes"
        backLabel="Open course notes"
      />
    );
  }

  const topic = topicById(topicId);
  const note = notesFor(topicId);
  const group = groups.find((g) => g.topics.some((t) => t.id === topicId));
  const siblings = group?.topics ?? [topic];
  const index = siblings.findIndex((t) => t.id === topicId);
  const prev = siblings[index - 1];
  const next = siblings[index + 1];
  const competency = competenciesOf(topicId)[0];
  const gap = gapOf(topicId);

  return (
    <section className="kd-stage kd-page">
      <header className="kd-page-head">
        <div>
          <p className="kd-eyebrow">Notes</p>
          <h1>Course notes</h1>
          <p>Study notes for every topic in your classes, following the course syllabus.</p>
        </div>
      </header>

      <div className="kd-notes-page">
        <aside className="kd-notes-side" aria-label="Topics">
          <label className="kd-notes-jump">
            <span className="kd-sr-only">Jump to a topic</span>
            <select className="kd-select" value={topicId} onChange={(e) => navigate(`/dashboard/notes/${e.target.value}`)}>
              {groups.map((g) =>
                g.topics.length ? (
                  <optgroup key={g.course.id} label={g.course.subjectCode ?? g.course.title}>
                    {g.topics.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </optgroup>
                ) : null
              )}
            </select>
          </label>
          <nav className="kd-notes-nav">
            {groups.map((g) => (
              <div key={g.course.id} className="kd-notes-group">
                <p className="kd-notes-course">{courseLabel(g.course)}</p>
                {g.topics.length ? (
                  <ol>
                    {g.topics.map((t, i) => (
                      <li key={t.id}>
                        <NavLink to={`/dashboard/notes/${t.id}`}>
                          <span className="kd-notes-num">{i + 1}</span>
                          <span>{t.name}</span>
                          {gapOf(t.id) && <span className="kd-gap-flag" title="You have a gap in this topic">●</span>}
                        </NavLink>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="kd-muted kd-small">Notes coming soon.</p>
                )}
              </div>
            ))}
          </nav>
        </aside>

        <article className="kd-card kd-note" aria-labelledby="kd-note-title">
          <p className="kd-note-crumbs">
            Notes › {group ? group.course.subjectCode ?? group.course.title : ''} › {topic.name}
          </p>
          <h2 id="kd-note-title" className="kd-note-title">{topic.name}</h2>
          {competency && (
            <p className="kd-note-outcome">
              <b>{competency.code}</b> {competency.text}
            </p>
          )}
          {gap && (
            <p className="kd-note-gap">
              You have an open gap here: {GAP_TYPES[gap.type]?.label ?? gap.type} ({SEVERITIES[gap.severity]?.label ?? gap.severity}).
              Read these notes, then practice.
            </p>
          )}

          <p className="kd-note-lead">{note.intro}</p>

          <nav className="kd-note-toc" aria-label="On this page">
            <p>On this page</p>
            <ol>
              {note.sections.map((s) => (
                <li key={s.heading}>
                  <a href={`#${noteSlug(s.heading)}`}>{s.heading}</a>
                </li>
              ))}
              <li><a href="#mistakes">Common mistakes</a></li>
              <li><a href="#check">Check yourself</a></li>
            </ol>
          </nav>

          <NoteSections note={note} />

          <div className="kd-note-actions">
            {gap && (
              <Link to={`/dashboard/guide/${topicId}?attempt=${gap.attemptId}`} className="kd-btn kd-btn-accent">
                My study guide
              </Link>
            )}
            <Link to={`/dashboard/practice/${topicId}`} className="kd-btn kd-btn-dark">
              Practice this topic
            </Link>
            <Link to="/dashboard/tutor" state={{ topicId }} className="kd-btn kd-btn-soft">
              <ChatIcon size={17} /> Ask Kasalig
            </Link>
          </div>

          {note.furtherReading?.length > 0 && (
            <section className="kd-note-section kd-note-more">
              <h3 className="kd-note-h">Further reading</h3>
              <ul>
                {note.furtherReading.map((r) => (
                  <li key={r.url}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>{' '}
                    <span className="kd-muted kd-small">(GeeksforGeeks, opens in a new tab)</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav className="kd-note-pager" aria-label="Previous and next topic">
            {prev ? (
              <Link to={`/dashboard/notes/${prev.id}`} className="kd-note-page is-prev">
                <small><BackIcon size={14} /> Previous</small>
                <span>{prev.name}</span>
              </Link>
            ) : <span />}
            {next ? (
              <Link to={`/dashboard/notes/${next.id}`} className="kd-note-page is-next">
                <small>Next <ArrowIcon size={14} /></small>
                <span>{next.name}</span>
              </Link>
            ) : <span />}
          </nav>
        </article>
      </div>
    </section>
  );
}

