import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DIFFICULTY_LABELS, LESSONS, SEVERITIES, TOPICS } from '../../data/curriculum';
import { courseLabel } from '../../data/bsitCurriculum';
import { hasNotes, notesFor } from '../../data/notes';
import { CHECK_PASS, CHECK_SIZE, MASTERY, PRACTICE_GOAL, gapSummary, gapTypeForScore, isOpenGap, severityFor } from '../../lib/engine';
import { courseTopicGroups } from '../../lib/courseScope';
import { formatDate, useStudentProgress } from '../../hooks/dashboardHooks';
import { EmptyState, GapTypeChip, LangToggle, SeverityChip } from '../../components/dashboard/DashWidgets';
import { ChangesPanel } from '../../components/dashboard/Recommendations';
import { CheckIcon } from '../../components/dashboard/DashIcons';

/* ---------------------------------------------------------------------------
 * The personalized learning path, drawn as a vertical trail: for each open gap
 * the student walks Where you start → Check prerequisites → Learn the idea →
 * Practice → Mastery check (which closes the gap). Gaps are ordered so
 * prerequisites come first.
 * ------------------------------------------------------------------------- */

/* --- One stop on the trail ------------------------------------------------ */

function Station({ emoji, title, status, done, current, action, children }) {
  return (
    <li className={`kd-way-stop ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}>
      <span className="kd-way-dot" aria-hidden="true" />
      <span className="kd-way-icon" aria-hidden="true">
        {emoji}
        {done && (
          <span className="kd-way-check">
            <CheckIcon size={12} />
          </span>
        )}
      </span>
      <div className="kd-way-text">
        <p className="kd-way-label">
          {title}
          {current && <span className="kd-way-here">Next step</span>}
        </p>
        <p className="kd-way-status">
          <span className="kd-sr-only">{done ? 'Done: ' : current ? 'Next step: ' : ''}</span>
          {status}
        </p>
        {children}
      </div>
      {action && <div className="kd-way-action">{action}</div>}
    </li>
  );
}

/* --- One gap, drawn as a trail -------------------------------------------- */

function PathwayCard({ item, lang, student }) {
  const { topic, gap, practice, waitingOn } = item;
  const lesson = LESSONS[topic.id]?.[lang] ?? LESSONS[topic.id]?.en;
  const checkStep = item.steps[2];
  const [lessonOpen, setLessonOpen] = useState(false);

  // Same rule as the gap report: the type follows the score, so older results read correctly.
  const type = gapTypeForScore(gap.type, item.pct);
  const severity = severityFor(item.pct, type);

  const done = {
    connect: waitingOn.length === 0,
    acquire: Boolean(practice.lessonRead),
    practice: Boolean(practice.done),
    goal: false, // a closed gap leaves the path
  };
  const current = ['connect', 'acquire', 'practice', 'goal'].find((k) => !done[k]);
  const hasPrereqs = (topic.prereqs ?? []).length > 0;
  const lessonId = `kd-lesson-${topic.id}`;

  return (
    <article className="kd-card kd-way-card" id={`gap-${topic.id}`}>
      <header className="kd-way-head">
        <h2 className="kd-lp-title">{topic.name}</h2>
        <div className="kd-chip-row">
          <GapTypeChip type={type} />
          <SeverityChip severity={severity} />
        </div>
        <p className="kd-lp-summary">{gapSummary(type, topic.name, waitingOn.map((t) => t.name))}</p>
      </header>

      <ol className="kd-way-stops" aria-label={`Learning path for ${topic.name}`}>
        <Station emoji="🚀" title="Where you start" status={`You scored ${item.pct}% on ${topic.name}`} done />

        <Station
          emoji="🧩"
          title="Check prerequisites"
          done={done.connect}
          current={current === 'connect'}
          status={
            waitingOn.length
              ? `Close ${waitingOn.map((t) => t.name).join(' and ')} first`
              : hasPrereqs
                ? 'Your prerequisites are solid'
                : 'No prerequisites needed'
          }
        />

        <Station
          emoji="📖"
          title="Learn the idea"
          done={done.acquire}
          current={current === 'acquire'}
          status={practice.lessonRead ? 'Lesson read' : '2-min lesson'}
          action={
            lesson && (
              <button
                type="button"
                className={`kd-lp-btn ${current === 'acquire' ? 'is-primary' : ''}`}
                aria-expanded={lessonOpen}
                aria-controls={lessonId}
                onClick={() => setLessonOpen((o) => !o)}
              >
                {lessonOpen ? 'Hide lesson' : practice.lessonRead ? 'Read again' : 'Read the lesson'}
              </button>
            )
          }
        >
          {lesson && lessonOpen && (
            <div id={lessonId} className="kd-way-lesson" lang={lang === 'en' ? 'en' : lang === 'fil' ? 'fil' : 'ceb'}>
              <p>{lesson.summary}</p>
              <ol>
                {lesson.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {!practice.lessonRead && (
                <button
                  type="button"
                  className="kd-lp-btn"
                  onClick={() => {
                    student.markLessonRead(topic.id, gap.attemptId);
                    setLessonOpen(false);
                  }}
                >
                  Mark as read
                </button>
              )}
            </div>
          )}
          {hasNotes(topic.id) && (
            <p className="kd-way-links">
              <Link to={`/dashboard/notes/${topic.id}`} className="kd-way-notes">
                📘 Notes: {topic.name}
              </Link>
              {guideOf(topic.id) && (
                <a href={guideOf(topic.id).url} target="_blank" rel="noopener noreferrer" className="kd-way-notes">
                  GeeksforGeeks guide ↗
                </a>
              )}
            </p>
          )}
          {clickableResources(item.resources).length > 0 && (
            <ul className="kd-way-res">
              {clickableResources(item.resources).map((r) => {
                const label = `${r.type}${r.minutes ? `, ${r.minutes} min` : ''}${r.builtIn ? '' : ', from your teacher'}`;
                return (
                  <li key={r.id ?? r.title}>
                    {r.url ? (
                      <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
                    ) : (
                      <span>{r.title}</span>
                    )}{' '}
                    <span className="kd-lp-status">({label})</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Station>

        <Station
          emoji="✏️"
          title="Practice"
          done={done.practice}
          current={current === 'practice'}
          status={
            practice.done
              ? `Done · ${practice.correct}/${practice.answered} correct`
              : `${DIFFICULTY_LABELS[practice.level]} · ${practice.goal} of ${PRACTICE_GOAL} right at Medium or Hard`
          }
          action={
            <Link to={`/dashboard/practice/${topic.id}`} className={`kd-lp-btn ${current === 'practice' ? 'is-primary' : ''}`}>
              {practice.answered ? 'Continue' : 'Start'}
            </Link>
          }
        />

        <Station
          emoji="🏁"
          title="Mastery check"
          done={done.goal}
          current={current === 'goal'}
          status={
            checkStep.locked
              ? waitingOn.length
                ? 'Opens after the prerequisite gap is closed'
                : 'Opens when practice is done'
              : `${CHECK_SIZE} questions · get ${CHECK_PASS} right to close this gap`
          }
          action={
            checkStep.locked ? (
              <span className="kd-lp-btn" aria-disabled="true">Not yet</span>
            ) : (
              <Link to={`/dashboard/check/${topic.id}`} className="kd-lp-btn is-primary">
                Take the check
              </Link>
            )
          }
        />
      </ol>

      {item.lastCheck && (
        <p className="kd-lp-note">Last mastery check: {item.lastCheck.pct}%. A little more practice, then try again.</p>
      )}
    </article>
  );
}

/** The GeeksforGeeks guide for a topic (the first further-reading link of its notes). */
const guideOf = (topicId) => notesFor(topicId)?.furtherReading?.[0] ?? null;

/** Materials a student can open: anything with a link, and whatever their teacher shared. */
const clickableResources = (resources) => resources.filter((r) => r.url || !r.builtIn);

/** Where the student stands on one topic, for the roadmap. */
function roadState(s) {
  if (isOpenGap(s)) return { id: 'gap', label: `Gap · ${SEVERITIES[s.gap.severity]?.label ?? 'open'}` };
  if (s?.closed) return { id: 'done', label: 'Gap closed' };
  if (s?.pct >= MASTERY) return { id: 'done', label: `Mastered · ${s.pct}%` };
  if (s?.pct != null) return { id: 'progress', label: `${s.pct}%` };
  return { id: 'new', label: 'Not started' };
}

/** One course from its first topic to its last, each with notes and a GeeksforGeeks guide. */
function CourseRoadmap({ course, topics, status }) {
  const states = topics.map((t) => roadState(status[t.id]));
  const mastered = states.filter((s) => s.id === 'done').length;
  const hereIndex = states.findIndex((s) => s.id !== 'done');

  return (
    <article className="kd-card kd-road-card">
      <header className="kd-card-head">
        <div>
          <h2>{courseLabel(course)}</h2>
          <p>
            {mastered} of {topics.length} topics mastered · from start to finish, with notes and a GeeksforGeeks guide for each
          </p>
        </div>
      </header>
      <ol className="kd-road">
        {topics.map((t, i) => {
          const state = states[i];
          const guide = guideOf(t.id);
          return (
            <li key={t.id} className={`kd-road-stop is-${state.id} ${i === hereIndex ? 'is-here' : ''}`}>
              <span className="kd-road-num" aria-hidden="true">
                {state.id === 'done' ? <CheckIcon size={14} /> : i + 1}
              </span>
              <div className="kd-road-text">
                <p className="kd-road-name">
                  {hasNotes(t.id) ? <Link to={`/dashboard/notes/${t.id}`}>{t.name}</Link> : t.name}
                  {i === 0 && <span className="kd-road-tag">Start</span>}
                  {i === hereIndex && i !== 0 && <span className="kd-road-tag is-here">You are here</span>}
                </p>
                <small>{t.blurb}</small>
                <span className="kd-road-links">
                  {hasNotes(t.id) && <Link to={`/dashboard/notes/${t.id}`}>📘 Notes</Link>}
                  {guide && (
                    <a href={guide.url} target="_blank" rel="noopener noreferrer">
                      GeeksforGeeks guide ↗<span className="kd-sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                  {state.id === 'gap' && <a href={`#gap-${t.id}`}>Fix this gap ↓</a>}
                </span>
              </div>
              <span className={`kd-road-chip is-${state.id}`}>{state.label}</span>
            </li>
          );
        })}
        <li className={`kd-road-stop is-finish ${mastered === topics.length ? 'is-done' : ''}`}>
          <span className="kd-road-num" aria-hidden="true">🏁</span>
          <div className="kd-road-text">
            <p className="kd-road-name">Finish</p>
            <small>
              {mastered === topics.length ? 'Every topic in this course is mastered. Well done!' : 'Master every topic above to finish the course.'}
            </small>
          </div>
        </li>
      </ol>
    </article>
  );
}

/** The personalized learning path: each course's roadmap, then one trail per open gap. */
export default function LearningPath() {
  const { student, path, status, latest, changes, attempts, myCourses } = useStudentProgress();
  const lang = student.lang ?? 'en';
  const closed = TOPICS.filter((t) => status[t.id]?.closed);
  const roadmaps = courseTopicGroups(myCourses ?? []);
  const withTopics = roadmaps.filter((g) => g.topics.length);
  const tested = attempts.length > 0;

  return (
    <section className="kd-stage kd-page">
      <header className="kd-page-head">
        <div>
          <p className="kd-eyebrow">Learning path</p>
          <h1>{!tested ? 'Your learning path' : path.length ? `${path.length} gap${path.length === 1 ? '' : 's'} to close` : 'No open gaps'}</h1>
          <p>
            Every topic of your courses from start to finish, then the gaps to close first.
            {tested && ' Updated after every result'}
            {latest && ` · last update ${formatDate(latest.takenAt, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`}
            {tested && '.'}
          </p>
        </div>
        <div className="kd-page-head-side">
          <span className="kd-muted kd-small">Lessons in</span>
          <LangToggle value={lang} onChange={student.setLang} />
        </div>
      </header>

      {withTopics.length > 0 ? (
        <>
          <h2 className="kd-section-title">Course roadmap</h2>
          <div className="kd-lp">
            {withTopics.map((g) => (
              <CourseRoadmap key={g.course.id} course={g.course} topics={g.topics} status={status} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon="🧭"
          title={myCourses?.length ? 'No roadmap for your classes yet' : 'Enroll in a class to see its roadmap'}
          action={<Link to="/dashboard/my-courses" className="kd-btn kd-btn-dark">Go to My courses</Link>}
        >
          {myCourses?.length
            ? 'Roadmaps are ready for CSIT121, CSIT221 and CSIT226. Your other classes are on the way.'
            : 'Each class you enroll in shows its topics from start to finish here, with notes for every topic.'}
        </EmptyState>
      )}

      {!tested ? (
        <EmptyState
          icon="📝"
          title="Find your gaps with a quiz"
          action={<Link to="/dashboard/quiz" className="kd-btn kd-btn-dark">Take a diagnostic</Link>}
        >
          One quiz shows which topics need work. Each gap then gets its own steps here: notes, practice and a mastery check.
        </EmptyState>
      ) : (
        <h2 className="kd-section-title">Gaps to close</h2>
      )}

      {tested && changes && <ChangesPanel compact changes={changes} />}

      {tested && path.length === 0 && (
        <EmptyState icon="🎉" title="Every gap is closed" action={<Link to="/dashboard/quiz" className="kd-btn kd-btn-dark">Take another quiz</Link>}>
          Take another quiz to check new topics; any new gaps will show up here.
        </EmptyState>
      )}

      <div className="kd-lp">
        {path.map((item) => (
          <PathwayCard key={item.topic.id} item={item} lang={lang} student={student} />
        ))}
      </div>

      {closed.length > 0 && (
        <article className="kd-card">
          <header className="kd-card-head">
            <div>
              <h2>Closed gaps</h2>
              <p>Passed a mastery check. A future quiz can reopen a gap if the topic slips.</p>
            </div>
          </header>
          <ul className="kd-closed-list">
            {closed.map((t) => (
              <li key={t.id}>
                <span className="kd-closed-badge">
                  <CheckIcon size={14} /> Closed
                </span>
                <strong>{t.name}</strong>
                <span className="kd-muted kd-small">
                  {status[t.id].pct}% · {formatDate(status[t.id].closedAt)}
                </span>
              </li>
            ))}
          </ul>
        </article>
      )}
    </section>
  );
}
