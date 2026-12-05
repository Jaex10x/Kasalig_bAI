import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GAP_TYPES } from '../../data/curriculum';
import { pctText, topicAverage, topicsFor } from '../../data/classData';
import { SEVERITY_IDS, TYPE_IDS, openGapsOf, studentAnalytics } from '../../lib/studentAnalytics';
import { formatDate } from '../../hooks/dashboardHooks';
import { useClassRoster } from '../../store/learningStore';
import { Avatar, EmptyState, GapTypeChip, SectionTabs, SeverityChip } from '../../components/dashboard/DashWidgets';
import { TEACHER_TABS } from '../../components/dashboard/teacherTabs';
import StudentGapPanel from '../../components/analytics/StudentGapPanel';
import './GapAnalytics.css';

/**
 * Teacher: the learning gaps in the class. Every student is listed; picking one opens their
 * analytics (weak areas, topic scores, why answers were wrong, scores over time). Below, the
 * class view: gap categories and gaps by topic.
 *
 * Gap type and severity are recomputed from each student's current scores (lib/studentAnalytics),
 * so a verdict made at grading time is updated when the student fixes an earlier topic.
 */

const SORTS = {
  gaps: { label: 'Most gaps', fn: (a, b) => b.a.gaps.length - a.a.gaps.length || (a.a.average ?? 101) - (b.a.average ?? 101) },
  score: { label: 'Lowest score', fn: (a, b) => (a.a.average ?? 101) - (b.a.average ?? 101) },
  recent: { label: 'Recently active', fn: (a, b) => (b.s.lastActive ?? 0) - (a.s.lastActive ?? 0) },
  name: { label: 'Name (A–Z)', fn: () => 0 },
};
const FILTERS = { all: 'All', gaps: 'With gaps', untested: 'Not tested' };

function StudentRow({ s, a, selected, onPick }) {
  const critical = a.gaps.filter((g) => g.severity === 'critical').length;
  return (
    <li>
      <button type="button" className={`kd-gapan-row ${selected ? 'is-selected' : ''}`} aria-current={selected ? 'true' : undefined} onClick={() => onPick(s.id)}>
        <Avatar name={s.name} size={38} />
        <span className="kd-gapan-row-main">
          <span className="kd-gapan-row-top">
            <b>{s.name}</b>
            <span className="kd-gapan-row-pill" style={{ color: a.standing.color, background: a.standing.tint }}>
              {a.standing.short}
            </span>
          </span>
          <small>
            {a.results.length
              ? `${a.average}% avg · ${a.gaps.length} gap${a.gaps.length === 1 ? '' : 's'}${critical ? ` (${critical} critical)` : ''} · ${a.weak.length} weak`
              : 'No quiz yet'}
          </small>
          {a.results.length > 0 && (
            <span className="kd-gapan-row-bar" aria-hidden="true">
              <span style={{ width: `${a.average}%` }} />
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

export default function GapAnalytics() {
  const { students } = useClassRoster();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('gaps');
  const panelRef = useRef(null);

  // Analytics for every student, worked out once per roster change.
  const rows = useMemo(
    () => students.map((s) => ({ s, a: studentAnalytics(s) })).sort((x, y) => x.s.name.localeCompare(y.s.name)),
    [students]
  );
  const selectedId = params.get('student');
  const selected = rows.find((r) => String(r.s.id) === selectedId) ?? null;

  const pick = (id) => {
    setParams((p) => {
      const next = new URLSearchParams(p);
      if (String(id) === selectedId) next.delete('student');
      else next.set('student', id);
      return next;
    });
    // On narrow screens the panel is under the list: bring it into view.
    if (window.matchMedia('(max-width: 1100px)').matches) {
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  const q = query.trim().toLowerCase();
  const listed = rows
    .filter((r) => !q || r.s.name.toLowerCase().includes(q) || (r.s.email ?? '').toLowerCase().includes(q))
    .filter((r) => (filter === 'gaps' ? r.a.gaps.length > 0 : filter === 'untested' ? r.a.results.length === 0 : true))
    .sort(SORTS[sort].fn);

  // Class-wide numbers, from the same recomputed gaps.
  const gaps = rows.flatMap((r) => openGapsOf(r.s).map((g) => ({ ...g, student: r.s })));
  const count = (pred) => gaps.filter(pred).length;
  const byType = TYPE_IDS.map((id) => ({ id, ...GAP_TYPES[id], n: count((g) => g.type === id) }));
  const maxType = Math.max(1, ...byType.map((t) => t.n));
  const commonType = [...byType].sort((a, b) => b.n - a.n)[0];
  const tested = rows.filter((r) => r.a.results.length > 0);
  const withGaps = rows.filter((r) => r.a.gaps.length > 0);
  const urgent = rows
    .filter((r) => r.a.standing.id === 'needs')
    .sort((x, y) => y.a.weak.length - x.a.weak.length || (x.a.average ?? 101) - (y.a.average ?? 101))
    .slice(0, 6);

  const topics = topicsFor(students)
    .map((t) => {
      const here = gaps.filter((g) => g.topic.id === t.id);
      const types = TYPE_IDS.map((id) => ({ id, n: here.filter((g) => g.type === id).length })).sort((a, b) => b.n - a.n);
      return {
        ...t,
        open: here.length,
        severity: Object.fromEntries(SEVERITY_IDS.map((id) => [id, here.filter((g) => g.severity === id).length])),
        mainType: types[0].n ? types[0].id : null,
        avg: topicAverage(students, t.id),
        testedCount: students.filter((s) => s.scores[t.id] !== undefined).length,
      };
    })
    .sort((a, b) => b.open - a.open || (a.avg ?? 101) - (b.avg ?? 101));

  return (
    <section className="kd-stage kd-page">
      <header className="kd-page-head">
        <div>
          <p className="kd-eyebrow">Gap analytics</p>
          <h1>Learning gaps across your class</h1>
          <p>Pick a student to see their weak areas, scores and why their answers were wrong. The class view is below.</p>
        </div>
      </header>
      <SectionTabs tabs={TEACHER_TABS.gaps} label="Gap analytics" />

      {!students.length ? (
        <article className="kd-card">
          <EmptyState icon="search" title="No students yet">Students appear here once they enroll in your courses.</EmptyState>
        </article>
      ) : (
        <>
          <div className="kd-stat-tiles">
            <article className="kd-card kd-stat-tile">
              <small>Open gaps</small>
              <strong>{gaps.length}</strong>
              <span className="kd-muted kd-small">across {withGaps.length} of {tested.length} tested students</span>
            </article>
            <article className="kd-card kd-stat-tile">
              <small>Critical</small>
              <strong className={count((g) => g.severity === 'critical') ? 'is-alert' : ''}>{count((g) => g.severity === 'critical')}</strong>
              <span className="kd-muted kd-small">{count((g) => g.severity === 'moderate')} moderate · {count((g) => g.severity === 'mild')} mild</span>
            </article>
            <article className="kd-card kd-stat-tile">
              <small>Most common type</small>
              <strong className="kd-stat-text">{commonType.n ? commonType.short : '—'}</strong>
              <span className="kd-muted kd-small">{commonType.n ? `${commonType.n} of ${gaps.length} gaps` : 'No open gaps'}</span>
            </article>
          </div>

          <div className="kd-gapan-split">
            <article className="kd-card kd-gapan-list" aria-label="Students">
              <header className="kd-gapan-list-head">
                <h2>Students <span className="kd-muted">({rows.length})</span></h2>
                <label className="kd-sr-only" htmlFor="kd-gapan-q">Search students</label>
                <input id="kd-gapan-q" className="kd-input" type="search" placeholder="Search by name or email" value={query} onChange={(e) => setQuery(e.target.value)} />
                <div className="kd-gapan-list-tools">
                  <div className="kd-segment" role="group" aria-label="Show">
                    {Object.entries(FILTERS).map(([id, label]) => (
                      <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
                    ))}
                  </div>
                  <label className="kd-gapan-sort">
                    <span className="kd-sr-only">Sort by</span>
                    <select className="kd-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                      {Object.entries(SORTS).map(([id, s]) => (
                        <option key={id} value={id}>{s.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </header>
              {listed.length ? (
                <ul className="kd-gapan-rows">
                  {listed.map(({ s, a }) => (
                    <StudentRow key={s.id} s={s} a={a} selected={selected?.s.id === s.id} onPick={pick} />
                  ))}
                </ul>
              ) : (
                <p className="kd-muted kd-gapan-none">No student matches.</p>
              )}
            </article>

            <div ref={panelRef} className="kd-gapan-detail">
              {selected ? (
                <StudentGapPanel key={selected.s.id} student={selected.s} />
              ) : (
                <article className="kd-card kd-gapan-pick">
                  <EmptyState icon="👈" title="Pick a student">
                    Choose a student from the list to see their weak areas, topic scores, why their answers were wrong and how their scores changed.
                    {withGaps.length > 0 && ` ${withGaps.length} of ${rows.length} students have open gaps.`}
                  </EmptyState>
                </article>
              )}
            </div>
          </div>

          {tested.length > 0 && (
            <>
              <div className="kd-gapan-grid">
                <article className="kd-card">
                  <header className="kd-card-head">
                    <div>
                      <h2>Gap categories</h2>
                      <p>Why students are getting it wrong. Each type needs a different fix.</p>
                    </div>
                  </header>
                  <ul className="kd-gapan-types">
                    {byType.map((t) => (
                      <li key={t.id}>
                        <div className="kd-gapan-type-top">
                          <GapTypeChip type={t.id} />
                          <strong>{t.n}</strong>
                        </div>
                        <span className="kd-gapan-track">
                          <span style={{ width: `${(t.n / maxType) * 100}%`, background: t.color }} />
                        </span>
                        <small className="kd-muted">{t.hint}</small>
                      </li>
                    ))}
                  </ul>
                </article>

                <article className="kd-card">
                  <header className="kd-card-head">
                    <div>
                      <h2>Needs attention first</h2>
                      <p>Students with a critical gap or a topic below 50%, most urgent first.</p>
                    </div>
                  </header>
                  {urgent.length ? (
                    <ul className="kd-gapan-urgent">
                      {urgent.map(({ s, a }) => (
                        <li key={s.id}>
                          <button type="button" className="kd-person kd-link-btn" onClick={() => pick(s.id)}>
                            <Avatar name={s.name} size={30} />
                            <strong>{s.name}</strong>
                          </button>
                          <span className="kd-muted kd-small">
                            {a.weak.length} weak · {a.average}% avg{s.lastActive ? ` · ${formatDate(s.lastActive)}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="kd-muted">No student has a critical gap or a topic below 50%.</p>
                  )}
                </article>
              </div>

              <article className="kd-card">
                <header className="kd-card-head">
                  <div>
                    <h2>Gaps by topic</h2>
                    <p>Topics with the most open gaps first. Re-teach where many students share the same kind of gap.</p>
                  </div>
                </header>
                <div className="kd-table-wrap">
                  <table className="kd-table">
                    <thead>
                      <tr>
                        <th scope="col">Topic</th>
                        <th scope="col">Class average</th>
                        <th scope="col">Students with a gap</th>
                        <th scope="col">Severity</th>
                        <th scope="col">Main cause</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topics.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <span className="kd-chip" style={{ color: t.color, background: t.tint }}>{t.name}</span>
                          </td>
                          <td>{pctText(t.avg)}</td>
                          <td>{t.testedCount ? `${t.open} of ${t.testedCount} tested` : <span className="kd-muted">Not tested yet</span>}</td>
                          <td>
                            {t.open ? (
                              <span className="kd-chip-row">
                                {SEVERITY_IDS.filter((id) => t.severity[id]).map((id) => (
                                  <span key={id} className="kd-sev-count">
                                    <SeverityChip severity={id} /> {t.severity[id]}
                                  </span>
                                ))}
                              </span>
                            ) : (
                              <span className="kd-muted">—</span>
                            )}
                          </td>
                          <td>{t.mainType ? <GapTypeChip type={t.mainType} short /> : <span className="kd-muted">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            </>
          )}
        </>
      )}
    </section>
  );
}
