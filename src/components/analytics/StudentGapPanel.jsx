import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { GAP_TYPES } from '../../data/curriculum';
import { MASTERY, RUSHED_MS } from '../../lib/engine';
import { WEAK_BELOW, studentAnalytics, teachingTip } from '../../lib/studentAnalytics';
import { formatDate } from '../../hooks/dashboardHooks';
import { Avatar, GapTypeChip, SeverityChip } from '../dashboard/DashWidgets';
import './StudentGapPanel.css';

/* ---------------------------------------------------------------------------
 * One student's learning-gap analytics, for the teacher's Gap analytics page:
 * weak areas, every tested topic with its exact score, why their answers were
 * wrong, their score over time and what to do next. All numbers come from
 * lib/studentAnalytics.js.
 * ------------------------------------------------------------------------- */

const initials = (name) =>
  name
    .split(/[\s&,]+/)
    .filter((w) => w && w[0] === w[0].toUpperCase())
    .slice(0, 2)
    .map((w) => w[0])
    .join('') || name.slice(0, 2);

const TargetIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    <path d="M15 9l5-5M17 4h3v3" />
  </svg>
);
const AlertIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v6M12 16.5v.5" />
  </svg>
);
const BulbIcon = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    <path d="M3 10H1.5M22.5 10H21M5 3.5l1 1M19 3.5l-1 1" />
  </svg>
);

/* --- Weak areas: a count in a ring ------------------------------------------- */

function WeakRing({ weak, tested }) {
  const size = 200;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const share = tested ? weak / tested : 0;
  return (
    <figure className="kd-sgp-ring" aria-label={`${weak} weak areas out of ${tested} tested topics`}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="kd-sgp-ring-track" strokeWidth={stroke} />
        {weak > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            className="kd-sgp-ring-arc"
            strokeWidth={stroke}
            strokeDasharray={`${c * share} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <figcaption>
        <strong>{weak}</strong>
        <span>Weak {weak === 1 ? 'area' : 'areas'}</span>
        <small>Score &lt; {WEAK_BELOW}%</small>
        <small>of {tested} tested {tested === 1 ? 'topic' : 'topics'}</small>
      </figcaption>
    </figure>
  );
}

/* --- Every tested topic, weakest first ---------------------------------------- */

function TopicTable({ results }) {
  return (
    <div className="kd-sgp-table" role="table" aria-label="Score in each tested topic">
      <div className="kd-sgp-row is-head" role="row">
        <span role="columnheader">Topic</span>
        <span role="columnheader" className="is-num">Score</span>
        <span role="columnheader">Status</span>
      </div>
      {results.map((r) => (
        <div key={r.topic.id} className="kd-sgp-row" role="row">
          <span role="cell" className="kd-sgp-topic">
            <span className="kd-sgp-icon" style={{ '--c': r.topic.color, '--t': r.topic.tint }} aria-hidden="true">
              {initials(r.topic.name)}
            </span>
            <span className="kd-sgp-topic-text">
              <b>{r.topic.name}</b>
              <small>
                {r.total ? `${r.correct} of ${r.total} correct` : 'Score only'}
                {r.change !== null && r.change !== 0 && (
                  <span className={r.change > 0 ? 'is-up' : 'is-down'}>
                    {' '}· {r.change > 0 ? '▲' : '▼'} {Math.abs(r.change)} pts over {r.attempts} results
                  </span>
                )}
              </small>
              <span className="kd-sgp-bar" title={`${r.pct}% (mastery is ${MASTERY}%)`}>
                <span style={{ width: `${r.pct}%` }} />
                <i style={{ left: `${MASTERY}%` }} aria-hidden="true" />
              </span>
            </span>
          </span>
          <span role="cell" className="kd-sgp-score is-num" style={{ color: r.level.color }}>
            {r.pct}%
          </span>
          <span role="cell" className="kd-sgp-status">
            <span className="kd-sgp-pill" style={{ color: r.level.color, background: r.level.tint }}>
              {r.weak ? 'Weak' : r.closed ? 'Gap closed' : r.level.label}
            </span>
            {r.gap && <GapTypeChip type={r.gap.type} short />}
          </span>
        </div>
      ))}
    </div>
  );
}

/* --- Why answers were wrong ----------------------------------------------------- */

function ErrorBars({ errors }) {
  if (!errors) {
    return <p className="kd-muted kd-small">Answer-level detail appears once the student takes a quiz in your class.</p>;
  }
  if (!errors.total) return <p className="kd-muted kd-small">No wrong answers behind the current scores.</p>;
  const max = Math.max(1, ...errors.byType.map((t) => t.n));
  return (
    <>
      <ul className="kd-sgp-errs">
        {errors.byType.map((t) => (
          <li key={t.id} title={`${t.n} of ${errors.total} wrong answers (${t.share}%)`}>
            <span className="kd-sgp-errs-label">{GAP_TYPES[t.id].label}</span>
            <span className="kd-sgp-errs-track">
              <span style={{ width: `${(t.n / max) * 100}%`, background: GAP_TYPES[t.id].color }} />
            </span>
            <span className="kd-sgp-errs-n">
              <b>{t.n}</b> · {t.share}%
            </span>
          </li>
        ))}
      </ul>
      <p className="kd-muted kd-small">
        {errors.total} wrong answers behind the current scores
        {errors.rushed ? ` · ${errors.rushed} answered in under ${RUSHED_MS / 1000} s` : ''}.
      </p>
    </>
  );
}

/* --- Score over time -------------------------------------------------------------- */

const H = 210;
const M = { top: 16, right: 18, bottom: 30, left: 38 };

function ScoreTrend({ history }) {
  const [hover, setHover] = useState(null);
  // Drawn at the box's real width, so text stays its CSS size whether the chart sits in half
  // the panel or across all of it.
  const [W, setW] = useState(520);
  const measure = useCallback((el) => {
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (!history.length) return <p className="kd-muted kd-small">No quizzes taken yet.</p>;
  const iw = W - M.left - M.right;
  const ih = H - M.top - M.bottom;
  const x = (i) => M.left + (history.length === 1 ? iw / 2 : (i * iw) / (history.length - 1));
  const y = (v) => M.top + ih - (v / 100) * ih;
  const line = history.map((h, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(h.pct)}`).join(' ');
  const shown = hover !== null ? history[hover] : null;
  // About one date label per 90 px.
  const labelEvery = Math.ceil(history.length / Math.max(2, Math.floor(iw / 90)));

  return (
    <div className="kd-sgp-trend" ref={measure}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Quiz scores over time: ${history.map((h) => `${h.pct}%`).join(', ')}`}>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} className="kd-sgp-grid" />
            <text x={M.left - 8} y={y(v) + 4} textAnchor="end" className="kd-sgp-axis">{v}%</text>
          </g>
        ))}
        <line x1={M.left} x2={W - M.right} y1={y(MASTERY)} y2={y(MASTERY)} className="kd-sgp-mastery" />
        <text x={W - M.right} y={y(MASTERY) - 6} textAnchor="end" className="kd-sgp-axis is-mastery">Mastery {MASTERY}%</text>
        {history.length > 1 && <path d={line} className="kd-sgp-line" />}
        {history.map((h, i) => (
          <g key={h.id}>
            {i % labelEvery === 0 && (
              <text x={x(i)} y={H - 8} textAnchor="middle" className="kd-sgp-axis">{formatDate(h.takenAt)}</text>
            )}
            <circle cx={x(i)} cy={y(h.pct)} r={hover === i ? 6 : 4.5} className={`kd-sgp-dot ${h.kind === 'check' ? 'is-check' : ''}`} />
            <circle
              cx={x(i)}
              cy={y(h.pct)}
              r={16}
              className="kd-sgp-hit"
              tabIndex={0}
              aria-label={`${h.title}, ${formatDate(h.takenAt)}: ${h.pct}%`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
            />
          </g>
        ))}
      </svg>
      {shown && (
        <div
          className="kd-sgp-tip"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(shown.pct) / H) * 100}%` }}
          role="status"
        >
          <b>{shown.pct}%</b> · {shown.correct} of {shown.total} correct
          <small>
            {shown.title}
            {shown.kind === 'check' ? (shown.passed ? ' · check passed' : ' · check not passed') : ''} · {formatDate(shown.takenAt, { day: 'numeric', month: 'short', year: 'numeric' })}
          </small>
        </div>
      )}
      <p className="kd-muted kd-small kd-sgp-trend-key">
        <span className="kd-sgp-key-dot" /> Quiz <span className="kd-sgp-key-dot is-check" /> Mastery check
      </p>
    </div>
  );
}

/* --- The panel -------------------------------------------------------------------- */

export default function StudentGapPanel({ student }) {
  const a = studentAnalytics(student);
  const tip = teachingTip(a);
  const report = `/dashboard/students/${student.id}`;
  const tested = a.results.length;

  return (
    <div className="kd-sgp" aria-label={`Gap analytics for ${student.name}`}>
      <header className="kd-card kd-sgp-head">
        <Avatar name={student.name} size={52} />
        <div className="kd-sgp-who">
          <h2>{student.name}</h2>
          <p className="kd-muted kd-small">
            {[student.email, student.program].filter(Boolean).join(' · ')}
            {student.lastActive ? ` · last quiz ${formatDate(student.lastActive, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
          </p>
          {student.courses?.length > 0 && (
            <p className="kd-sgp-courses">
              {student.courses.map((c) => (
                <span key={c.id} className="kd-chip kd-chip-soft">{c.subjectCode ?? c.title}{c.section ? ` · ${c.section}` : ''}</span>
              ))}
            </p>
          )}
        </div>
        <span className="kd-sgp-standing" style={{ color: a.standing.color, background: a.standing.tint }}>
          {a.standing.id === 'needs' && <AlertIcon />} {a.standing.label}
        </span>
      </header>

      {!tested ? (
        <article className="kd-card">
          <p className="kd-muted">{student.name} has not taken a quiz in your classes yet, so there is nothing to analyse.</p>
        </article>
      ) : (
        <>
          <div className="kd-sgp-stats">
            <div className="kd-card"><small>Average score</small><strong>{a.average}%</strong><span>across {tested} topics</span></div>
            <div className="kd-card">
              <small>Questions right</small>
              <strong>{a.total ? `${a.accuracy}%` : '—'}</strong>
              <span>{a.total ? `${a.correct} of ${a.total} in the latest results` : 'No answer data'}</span>
            </div>
            <div className="kd-card">
              <small>Open gaps</small>
              <strong className={a.gaps.some((g) => g.severity === 'critical') ? 'is-alert' : ''}>{a.gaps.length}</strong>
              <span>
                {a.gaps.length
                  ? ['critical', 'moderate', 'mild'].map((s) => `${a.gaps.filter((g) => g.severity === s).length} ${s}`).join(' · ')
                  : 'none'}
              </span>
            </div>
            <div className="kd-card"><small>Topics mastered</small><strong>{a.mastered.length}<em>/{tested}</em></strong><span>at {MASTERY}% or higher</span></div>
          </div>

          <article className="kd-card kd-sgp-weak">
            <header className="kd-sgp-weak-head">
              <span className="kd-sgp-weak-icon"><TargetIcon /></span>
              <div>
                <h3>{a.weak.length ? 'Weak topics' : 'Topic scores'}</h3>
                <p>
                  {a.weak.length
                    ? 'Focus on these areas first. Every tested topic is listed, weakest first.'
                    : `No topic is below ${WEAK_BELOW}%. Every tested topic is listed, weakest first.`}
                </p>
              </div>
            </header>
            <div className="kd-sgp-weak-body">
              <WeakRing weak={a.weak.length} tested={tested} />
              <TopicTable results={a.results} />
            </div>

            {tip && (
              <div className="kd-sgp-tipbar">
                <span className="kd-sgp-tipbar-icon"><BulbIcon /></span>
                <b>Teaching tip</b>
                <p>{tip.text}</p>
                <Link to={report} className="kd-btn kd-sgp-tipbar-btn">
                  Open full report <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </article>

          <div className="kd-sgp-pair">
            <article className="kd-card">
              <h3 className="kd-sgp-h">Why answers were wrong</h3>
              <p className="kd-muted kd-small kd-sgp-sub">Each wrong answer behind the current scores, by the kind of gap it shows.</p>
              <ErrorBars errors={a.errors} />
            </article>
            <article className="kd-card">
              <h3 className="kd-sgp-h">Score over time</h3>
              <p className="kd-muted kd-small kd-sgp-sub">Every quiz and mastery check, oldest to newest. Point at a dot for details.</p>
              <ScoreTrend history={a.history} />
            </article>
          </div>

          {a.gaps.length > 0 && (
            <article className="kd-card">
              <h3 className="kd-sgp-h">Open gaps</h3>
              <ul className="kd-sgp-gaps">
                {a.gaps.map((g) => (
                  <li key={g.topic.id}>
                    <b>{g.topic.name}</b>
                    <span className="kd-chip-row">
                      <GapTypeChip type={g.type} />
                      <SeverityChip severity={g.severity} />
                    </span>
                    <small className="kd-muted">
                      {g.pct}%{g.gap.openedAt ? ` · open since ${formatDate(g.gap.openedAt)}` : ''}
                    </small>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </>
      )}
    </div>
  );
}
