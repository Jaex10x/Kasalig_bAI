import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CURRICULUM, SUBJECT_GROUPS, YEAR_LABELS, subjectByCode } from '../../data/bsitCurriculum';
import {
  PREREQUISITE_EDGES,
  allPrerequisitesOf,
  allUnlockedBy,
  prerequisitesOf,
  unlockedBy,
} from '../../data/bsitPrerequisites';
import './CurriculumFlowchart.css';

/* ---------------------------------------------------------------------------
 * The BSIT curriculum as a prerequisite flowchart: one column per semester,
 * grouped by year, with an arrow from each prerequisite to the subject that
 * needs it. Zoom with the wheel, a pinch or the buttons; drag to pan. Click a
 * subject to light up everything it needs and everything it leads to.
 * ------------------------------------------------------------------------- */

/* --- Categories (colour of each subject) --------------------------------- */

const GE_CODES = new Set(['MATH031', 'PHILO031', 'ENGL031', 'PSYCH031', 'HUM031', 'SOCSCI031', 'SOCSCI032', 'STS031', 'RIZAL031', 'ES038']);

const CATEGORIES = {
  core: { label: 'Computing core (CS/CSIT)', color: '#c8601f', tint: '#fdeee3' },
  it: { label: 'IT professional (IT)', color: '#2563eb', tint: '#e6effe' },
  elective: { label: 'Electives', color: '#7c3aed', tint: '#f1ecfe' },
  ge: { label: 'General education', color: '#0f8a6a', tint: '#e2f6ef' },
  pe: { label: 'PE and NSTP', color: '#6b5d52', tint: '#f1ebe4' },
};

function categoryOf(code) {
  if (code.startsWith('PE') || code.startsWith('NSTP')) return 'pe';
  if (code.includes('ELEC') || code.includes('FREEEL')) return 'elective';
  if (code.startsWith('GE ') || GE_CODES.has(code)) return 'ge';
  if (code.startsWith('IT')) return 'it';
  return 'core';
}

/* --- Layout (computed once: the curriculum is fixed) ---------------------- */

const PAD = 28;
const HEAD = 86; // year band + semester label
const COL_W = 214;
const NODE_W = 164;
const NODE_H = 54;
const ROW_H = 70;

/**
 * Orders the subjects of each semester to keep arrows short and straight (a few
 * barycentre sweeps, as in layered graph drawing). Subjects without any arrow go last.
 */
function buildLayout() {
  const columns = SUBJECT_GROUPS.map((g) => g.subjects.map((s) => s.code));
  const connected = new Set(PREREQUISITE_EDGES.flatMap((e) => [e.from, e.to]));
  const rowOf = new Map();
  const index = () => columns.forEach((col) => col.forEach((code, r) => rowOf.set(code, r)));

  columns.forEach((col, c) => {
    columns[c] = [...col.filter((x) => connected.has(x)), ...col.filter((x) => !connected.has(x))];
  });
  index();

  const mean = (codes) => codes.reduce((sum, x) => sum + rowOf.get(x), 0) / codes.length;
  const sortColumn = (c, neighbours) => {
    const linked = columns[c].filter((x) => connected.has(x));
    const rest = columns[c].filter((x) => !connected.has(x));
    const key = new Map(linked.map((x) => [x, neighbours(x).length ? mean(neighbours(x)) : rowOf.get(x)]));
    linked.sort((a, b) => key.get(a) - key.get(b) || rowOf.get(a) - rowOf.get(b));
    columns[c] = [...linked, ...rest];
    index();
  };
  for (let sweep = 0; sweep < 4; sweep += 1) {
    for (let c = 1; c < columns.length; c += 1) sortColumn(c, prerequisitesOf);
    for (let c = columns.length - 2; c >= 0; c -= 1) sortColumn(c, unlockedBy);
  }

  const nodes = new Map();
  columns.forEach((col, c) =>
    col.forEach((code, r) => {
      const s = subjectByCode(code);
      nodes.set(code, { ...s, category: categoryOf(code), col: c, x: PAD + c * COL_W + (COL_W - NODE_W) / 2, y: PAD + HEAD + r * ROW_H });
    })
  );

  // Spread the arrows that meet one side of a box, ordered by where their other end is, so they
  // never start or end on the same point and do not cross right at the box.
  const edges = PREREQUISITE_EDGES.map((e) => ({ ...e, key: `${e.from}>${e.to}` }));
  const outs = (code) => edges.filter((e) => e.from === code).sort((a, b) => nodes.get(a.to).y - nodes.get(b.to).y);
  const ins = (code) => edges.filter((e) => e.to === code).sort((a, b) => nodes.get(a.from).y - nodes.get(b.from).y);
  edges.forEach((e) => {
    const a = nodes.get(e.from);
    const b = nodes.get(e.to);
    const o = outs(e.from);
    const i = ins(e.to);
    const x1 = a.x + NODE_W;
    const y1 = a.y + (NODE_H * (o.indexOf(e) + 1)) / (o.length + 1);
    const x2 = b.x - 7; // leave room for the arrowhead
    const y2 = b.y + (NODE_H * (i.indexOf(e) + 1)) / (i.length + 1);
    const dx = Math.max(36, (x2 - x1) * 0.45);
    e.d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  });

  const rows = Math.max(...columns.map((col) => col.length));
  return {
    nodes,
    edges,
    columns,
    width: PAD * 2 + columns.length * COL_W,
    height: PAD * 2 + HEAD + rows * ROW_H - (ROW_H - NODE_H),
  };
}

const LAYOUT = buildLayout();

/* --- Zoom and pan ---------------------------------------------------------- */

const MIN_K = 0.25;
const MAX_K = 2.5;
const clampK = (k) => Math.min(MAX_K, Math.max(MIN_K, k));

function useZoomPan(boxRef, contentW, contentH) {
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const dragged = useRef(false);
  // Until the user zooms or pans, the map keeps fitting the box when it resizes.
  const touched = useRef(false);

  const fit = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    touched.current = false;
    const { width, height } = box.getBoundingClientRect();
    const k = clampK(Math.min(width / contentW, height / contentH) * 0.96);
    setView({ k, x: (width - contentW * k) / 2, y: (height - contentH * k) / 2 });
  }, [boxRef, contentW, contentH]);

  /** Zoom by factor around a point of the box (its centre by default). */
  const zoomAt = useCallback(
    (factor, px, py) => {
      const box = boxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      touched.current = true;
      const cx = px ?? rect.width / 2;
      const cy = py ?? rect.height / 2;
      setView((v) => {
        const k = clampK(v.k * factor);
        return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
      });
    },
    [boxRef]
  );

  /** Move the view so a point of the content sits in the centre. */
  const centerOn = useCallback(
    (cx, cy, k) => {
      const box = boxRef.current;
      if (!box) return;
      const { width, height } = box.getBoundingClientRect();
      touched.current = true;
      setView((v) => {
        const nk = clampK(k ?? Math.max(v.k, 0.9));
        return { k: nk, x: width / 2 - cx * nk, y: height / 2 - cy * nk };
      });
    },
    [boxRef]
  );

  // Fit once the box has a size, and again when it changes size (until the user takes over).
  useEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      if (!touched.current) fit();
      setReady(true);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [boxRef, fit]);

  // The wheel zooms (a trackpad pinch arrives as a wheel event with ctrlKey). It must not be
  // passive, or the page would scroll too.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = box.getBoundingClientRect();
      const speed = e.ctrlKey ? 0.01 : 0.0015;
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAt(Math.exp(-delta * speed), e.clientX - rect.left, e.clientY - rect.top);
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, [boxRef, zoomAt]);

  const local = (e) => {
    const rect = boxRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointers.current.set(e.pointerId, local(e));
    dragged.current = false;
    if (pointers.current.size === 1) {
      gesture.current = { type: 'pan', start: local(e), view: { ...view } };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), view: { ...view } };
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (g.type === 'pan') {
      const dx = p.x - g.start.x;
      const dy = p.y - g.start.y;
      if (!dragged.current && Math.hypot(dx, dy) < 4) return;
      if (!dragged.current) {
        dragged.current = true;
        touched.current = true;
        boxRef.current.setPointerCapture?.(e.pointerId);
      }
      setView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    } else if (pointers.current.size === 2) {
      dragged.current = true;
      touched.current = true;
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const k = clampK((g.view.k * Math.hypot(a.x - b.x, a.y - b.y)) / g.dist);
      setView({ k, x: mid.x - ((mid.x - g.view.x) * k) / g.view.k, y: mid.y - ((mid.y - g.view.y) * k) / g.view.k });
    }
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 1) {
      // One finger left after a pinch: carry on panning from here.
      const [p] = [...pointers.current.values()];
      gesture.current = { type: 'pan', start: p, view: { ...view } };
    } else if (pointers.current.size === 0) {
      gesture.current = null;
    }
  };

  const onKeyDown = (e) => {
    const step = 60;
    const keys = {
      '+': () => zoomAt(1.2),
      '=': () => zoomAt(1.2),
      '-': () => zoomAt(1 / 1.2),
      _: () => zoomAt(1 / 1.2),
      0: fit,
      ArrowLeft: () => setView((v) => ({ ...v, x: v.x + step })),
      ArrowRight: () => setView((v) => ({ ...v, x: v.x - step })),
      ArrowUp: () => setView((v) => ({ ...v, y: v.y + step })),
      ArrowDown: () => setView((v) => ({ ...v, y: v.y - step })),
    };
    if (keys[e.key] && e.target === boxRef.current) {
      e.preventDefault();
      touched.current = e.key !== '0';
      keys[e.key]();
    }
  };

  return {
    view,
    ready,
    fit,
    zoomAt,
    centerOn,
    wasDrag: () => dragged.current,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown },
  };
}

/* --- Pieces ------------------------------------------------------------------ */

const shortTitle = (t, max = 25) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

function Node({ node, state, mine, onSelect }) {
  const cat = CATEGORIES[node.category];
  const label = `${node.code}, ${node.title}, ${node.units} units${mine ? ', you teach this' : ''}`;
  return (
    <g
      className={`kd-fc-node is-${state} ${mine ? 'is-mine' : ''}`}
      transform={`translate(${node.x} ${node.y})`}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={state === 'focus'}
      onClick={() => onSelect(node.code)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(node.code);
        }
      }}
      style={{ '--c': cat.color, '--t': cat.tint }}
    >
      <title>{`${node.code} · ${node.title} (${node.units} units)`}</title>
      <rect className="kd-fc-box" width={NODE_W} height={NODE_H} rx={14} />
      <rect className="kd-fc-bar" width={6} height={NODE_H - 16} x={0} y={8} rx={3} />
      <text className="kd-fc-code" x={16} y={22}>{node.code}</text>
      <text className="kd-fc-units" x={NODE_W - 12} y={22} textAnchor="end">{node.units}u</text>
      <text className="kd-fc-title" x={16} y={40}>{shortTitle(node.title)}</text>
      {mine && <circle className="kd-fc-mine" cx={NODE_W - 4} cy={4} r={6} />}
    </g>
  );
}

function SubjectChips({ codes, onSelect, empty }) {
  if (!codes.length) return <p className="kd-muted kd-small">{empty}</p>;
  return (
    <ul className="kd-fc-chips">
      {codes.map((code) => {
        const s = subjectByCode(code);
        const cat = CATEGORIES[categoryOf(code)];
        return (
          <li key={code}>
            <button type="button" onClick={() => onSelect(code)} style={{ '--c': cat.color, '--t': cat.tint }} title={s?.title}>
              {code}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The selected subject: what it needs and what it leads to. */
function Details({ code, mine, onSelect, onClose }) {
  const node = LAYOUT.nodes.get(code);
  const cat = CATEGORIES[node.category];
  const before = allPrerequisitesOf(code);
  const after = allUnlockedBy(code);
  return (
    <aside className="kd-card kd-fc-details" aria-live="polite" style={{ '--c': cat.color, '--t': cat.tint }}>
      <header>
        <div>
          <p className="kd-fc-details-code">{node.code}</p>
          <h3>{node.title}</h3>
          <p className="kd-muted kd-small">
            {YEAR_LABELS[node.year]} · {node.semester === 1 ? '1st' : '2nd'} semester · {node.units} units · {cat.label}
          </p>
          {mine && <p className="kd-fc-mine-note">You teach this subject.</p>}
        </div>
        <button type="button" className="kd-icon-btn" onClick={onClose} aria-label="Close details">
          ×
        </button>
      </header>
      <div className="kd-fc-details-grid">
        <section>
          <h4>Needs first <small>(direct)</small></h4>
          <SubjectChips codes={prerequisitesOf(code)} onSelect={onSelect} empty="No prerequisite." />
          {before.size > prerequisitesOf(code).length && (
            <p className="kd-muted kd-small">{before.size} subjects in the whole chain before it.</p>
          )}
        </section>
        <section>
          <h4>Leads to <small>(direct)</small></h4>
          <SubjectChips codes={unlockedBy(code)} onSelect={onSelect} empty="Not a prerequisite of any subject." />
          {after.size > unlockedBy(code).length && <p className="kd-muted kd-small">{after.size} subjects depend on it in total.</p>}
        </section>
      </div>
    </aside>
  );
}

/** The same data as a table, term by term: precise, printable and screen-reader friendly. */
function ListView({ mineCodes, onSelect }) {
  return (
    <div className="kd-fc-list">
      {SUBJECT_GROUPS.map((g) => (
        <article key={`${g.year}-${g.semester}`} className="kd-card">
          <h3 className="kd-fc-list-term">{g.label}</h3>
          <div className="kd-table-wrap">
            <table className="kd-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Units</th>
                  <th scope="col">Prerequisites</th>
                  <th scope="col">Leads to</th>
                </tr>
              </thead>
              <tbody>
                {g.subjects.map((s) => (
                  <tr key={s.code}>
                    <td className="kd-code">
                      <button type="button" className="kd-link-btn" onClick={() => onSelect(s.code)}>
                        {s.code}
                      </button>
                      {mineCodes.has(s.code) && <span className="kd-fc-mine-tag">You teach</span>}
                    </td>
                    <td>{s.title}</td>
                    <td>{s.units}</td>
                    <td>{prerequisitesOf(s.code).join(', ') || '—'}</td>
                    <td>{unlockedBy(s.code).join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ))}
    </div>
  );
}

/* --- The flowchart ------------------------------------------------------------ */

const ZoomIn = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
);
const ZoomOut = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
);
const FitIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
);
const FullIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></svg>
);

/**
 * mineCodes: subject codes the signed-in teacher teaches (marked on the map).
 */
export default function CurriculumFlowchart({ mineCodes = new Set() }) {
  const wrapRef = useRef(null);
  const boxRef = useRef(null);
  const [mode, setMode] = useState('map');
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [query, setQuery] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const zoom = useZoomPan(boxRef, LAYOUT.width, LAYOUT.height);
  const { fit, centerOn } = zoom;

  const focus = hovered ?? selected;
  const chain = useMemo(() => {
    if (!focus) return null;
    return { before: allPrerequisitesOf(focus), after: allUnlockedBy(focus) };
  }, [focus]);

  const stateOf = (code) => {
    if (!chain) return 'idle';
    if (code === focus) return 'focus';
    if (chain.before.has(code)) return 'before';
    if (chain.after.has(code)) return 'after';
    return 'dim';
  };
  const edgeState = (e) => {
    if (!chain) return 'idle';
    const inBefore = (c) => c === focus || chain.before.has(c);
    const inAfter = (c) => c === focus || chain.after.has(c);
    if (inBefore(e.from) && inBefore(e.to)) return 'before';
    if (inAfter(e.from) && inAfter(e.to)) return 'after';
    return 'dim';
  };

  const select = (code) => {
    if (zoom.wasDrag()) return;
    setSelected((s) => (s === code ? null : code));
  };

  /** Pick a subject from the list or search and bring it into view. */
  const goTo = (code) => {
    const node = LAYOUT.nodes.get(code);
    if (!node) return;
    setSelected(code);
    setMode('map');
    // Wait for the map to be shown before measuring it.
    requestAnimationFrame(() => centerOn(node.x + NODE_W / 2, node.y + NODE_H / 2));
  };

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const all = [...LAYOUT.nodes.values()];
    const hit =
      all.find((n) => n.code.toLowerCase() === q) ??
      all.find((n) => n.code.toLowerCase().startsWith(q)) ??
      all.find((n) => n.title.toLowerCase().includes(q));
    if (hit) goTo(hit.code);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wrapRef.current?.requestFullscreen?.();
  };
  useEffect(() => {
    const onChange = () => {
      setFullscreen(document.fullscreenElement === wrapRef.current);
      requestAnimationFrame(fit);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [fit]);

  const totalUnits = [...LAYOUT.nodes.values()].reduce((n, s) => n + s.units, 0);
  const years = [1, 2, 3, 4];

  return (
    <div ref={wrapRef} className={`kd-fc ${fullscreen ? 'is-full' : ''}`}>
      <div className="kd-fc-toolbar">
        <div className="kd-segment" role="group" aria-label="View">
          <button type="button" aria-pressed={mode === 'map'} onClick={() => setMode('map')}>Flowchart</button>
          <button type="button" aria-pressed={mode === 'list'} onClick={() => setMode('list')}>List</button>
        </div>
        <form className="kd-fc-search" onSubmit={onSearch} role="search">
          <label className="kd-sr-only" htmlFor="kd-fc-q">Find a subject</label>
          <input
            id="kd-fc-q"
            className="kd-input"
            list="kd-fc-codes"
            placeholder="Find a subject (e.g. CSIT221)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <datalist id="kd-fc-codes">
            {[...LAYOUT.nodes.values()].map((n) => (
              <option key={n.code} value={n.code}>{n.title}</option>
            ))}
          </datalist>
          <button type="submit" className="kd-btn kd-btn-dark kd-btn-sm">Find</button>
        </form>
        <p className="kd-muted kd-small kd-fc-summary">
          {CURRICULUM.code} {CURRICULUM.schoolYear} · {LAYOUT.nodes.size} subjects · {totalUnits} units · {LAYOUT.edges.length} prerequisites
        </p>
      </div>

      {mode === 'list' ? (
        <ListView mineCodes={mineCodes} onSelect={goTo} />
      ) : (
        <>
          <div className="kd-fc-stage">
            <div
              ref={boxRef}
              className="kd-fc-canvas"
              tabIndex={0}
              role="application"
              aria-roledescription="zoomable curriculum flowchart"
              aria-label="Curriculum flowchart. Use plus and minus to zoom, 0 to fit, arrow keys to pan, Tab to move between subjects."
              {...zoom.handlers}
            >
              <svg width="100%" height="100%" style={{ visibility: zoom.ready ? 'visible' : 'hidden' }}>
                <defs>
                  {['idle', 'before', 'after', 'dim'].map((s) => (
                    <marker key={s} id={`kd-fc-arrow-${s}`} className={`kd-fc-arrow is-${s}`} viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
                      <path d="M 0 0 L 10 5 L 0 10 z" />
                    </marker>
                  ))}
                </defs>
                <g transform={`translate(${zoom.view.x} ${zoom.view.y}) scale(${zoom.view.k})`}>
                  <rect className="kd-fc-bg" width={LAYOUT.width} height={LAYOUT.height} rx={24} onClick={() => !zoom.wasDrag() && setSelected(null)} />

                  {years.map((y) => {
                    const x = PAD + (y - 1) * 2 * COL_W;
                    return (
                      <g key={y} className={`kd-fc-year ${y % 2 ? 'is-odd' : ''}`}>
                        <rect x={x + 6} y={PAD} width={COL_W * 2 - 12} height={LAYOUT.height - PAD * 2} rx={18} />
                        <text x={x + COL_W} y={PAD + 26} textAnchor="middle" className="kd-fc-year-label">{YEAR_LABELS[y]}</text>
                        {[1, 2].map((sem) => (
                          <text key={sem} x={x + (sem - 0.5) * COL_W} y={PAD + 54} textAnchor="middle" className="kd-fc-sem-label">
                            {sem === 1 ? '1st Semester' : '2nd Semester'}
                          </text>
                        ))}
                      </g>
                    );
                  })}

                  <g className="kd-fc-edges">
                    {LAYOUT.edges.map((e) => {
                      const s = edgeState(e);
                      return <path key={e.key} d={e.d} className={`kd-fc-edge is-${s}`} markerEnd={`url(#kd-fc-arrow-${s})`} />;
                    })}
                  </g>

                  <g onMouseLeave={() => setHovered(null)}>
                    {[...LAYOUT.nodes.values()].map((n) => (
                      <g key={n.code} onMouseEnter={() => setHovered(n.code)}>
                        <Node node={n} state={stateOf(n.code)} mine={mineCodes.has(n.code)} onSelect={select} />
                      </g>
                    ))}
                  </g>
                </g>
              </svg>

              <div className="kd-fc-zoom" onPointerDown={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => zoom.zoomAt(1.25)} aria-label="Zoom in" title="Zoom in (+)"><ZoomIn /></button>
                <span aria-live="polite">{Math.round(zoom.view.k * 100)}%</span>
                <button type="button" onClick={() => zoom.zoomAt(1 / 1.25)} aria-label="Zoom out" title="Zoom out (−)"><ZoomOut /></button>
                <button type="button" onClick={fit} aria-label="Fit to screen" title="Fit (0)"><FitIcon /></button>
                <button type="button" onClick={() => zoom.zoomAt(1 / zoom.view.k)} aria-label="Actual size" title="100%" className="kd-fc-zoom-text">1:1</button>
                <button type="button" onClick={toggleFullscreen} aria-label={fullscreen ? 'Exit full screen' : 'Full screen'} title="Full screen"><FullIcon /></button>
              </div>
              <p className="kd-fc-hint" aria-hidden="true">Scroll or pinch to zoom · drag to move · click a subject</p>
            </div>

            {selected && <Details code={selected} mine={mineCodes.has(selected)} onSelect={goTo} onClose={() => setSelected(null)} />}
          </div>

          <ul className="kd-fc-legend" aria-label="Legend">
            {Object.entries(CATEGORIES).map(([id, c]) => (
              <li key={id}>
                <span className="kd-fc-swatch" style={{ background: c.tint, borderColor: c.color }} /> {c.label}
              </li>
            ))}
            <li><span className="kd-fc-line" /> Prerequisite (pass first)</li>
            <li><span className="kd-fc-line is-before" /> Needed by the selected subject</li>
            <li><span className="kd-fc-line is-after" /> Unlocked by the selected subject</li>
            {mineCodes.size > 0 && (
              <li><span className="kd-fc-dot" /> You teach this</li>
            )}
          </ul>
        </>
      )}
    </div>
  );
}
