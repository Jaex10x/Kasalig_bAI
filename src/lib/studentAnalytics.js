import { GAP_TYPES, TOPICS, topicById } from '../data/curriculum';
import { MASTERY, PREREQ_WEAK, RUSHED_MS, gapTypeForScore, isOpenGap, masteryLevel, severityFor } from './engine';

/* ---------------------------------------------------------------------------
 * Learning-gap analytics for the teacher, per student and for the class.
 *
 * Every number comes from the student's saved results, read the same way the
 * student's own pages read them:
 *  - a topic's score is its LATEST result (engine.topicStatus), with the exact
 *    "x of y correct" of the attempt that produced it;
 *  - a gap's type and severity are recomputed from the current scores
 *    (gapTypeForScore, severityFor), so old results read like new ones; a
 *    "missing prerequisite" whose earlier topic has since been fixed reads as
 *    a gap in the topic itself;
 *  - "why answers were wrong" counts the wrong answers behind each topic's
 *    current score, not every answer ever given, so a topic the student has
 *    since fixed no longer weighs on it.
 * ------------------------------------------------------------------------- */

/** A topic below this is a "weak area" (the gap report's "needs work" band). */
export const WEAK_BELOW = 50;

export const TYPE_IDS = Object.keys(GAP_TYPES);
export const SEVERITY_IDS = ['critical', 'moderate', 'mild'];

const pct = (correct, total) => (total ? Math.round((correct / total) * 100) : null);

/** The attempt that set a topic's current score (the newest entry in its history). */
function latestAttemptFor(student, topicId) {
  const last = student.status?.[topicId]?.history?.at(-1);
  return last ? (student.attempts ?? []).find((a) => a.id === last.attemptId) ?? null : null;
}

/**
 * The prerequisites of a gap that are still weak NOW. A gap is marked "missing prerequisite"
 * when the quiz is graded; if the student has since brought that earlier topic up, it no longer
 * explains the gap. An earlier topic with no result is kept (we cannot say it is fixed).
 */
const stillWeakPrereqs = (student, gap) =>
  (gap.prereqs ?? []).filter((id) => (student.status?.[id]?.pct ?? 0) < PREREQ_WEAK);

/**
 * The student's open gaps, with type and severity recomputed from the current scores:
 * [{ topic, gap, type, severity, pct, prereqs }], most severe first. prereqs: the earlier
 * topics still weak. A "missing prerequisite" gap whose prerequisites are all fixed now reads
 * as a gap in the topic itself (concept, or careless when the score is close), by the same
 * rule the engine uses (score ≥ 65 → careless).
 */
export function openGapsOf(student) {
  return TOPICS.filter((t) => isOpenGap(student.status?.[t.id]))
    .map((t) => {
      const s = student.status[t.id];
      const prereqs = stillWeakPrereqs(student, s.gap);
      let type = s.gap.type;
      if (type === 'prerequisite' && (s.gap.prereqs ?? []).length && !prereqs.length) type = s.pct >= 65 ? 'careless' : 'concept';
      type = gapTypeForScore(type, s.pct);
      return { topic: t, gap: s.gap, type, severity: severityFor(s.pct, type), pct: s.pct, prereqs };
    })
    .sort((a, b) => SEVERITY_IDS.indexOf(a.severity) - SEVERITY_IDS.indexOf(b.severity) || a.pct - b.pct);
}

/** One row per tested topic, weakest first: score, exact counts, trend, level and open gap. */
export function topicResults(student) {
  const gaps = new Map(openGapsOf(student).map((g) => [g.topic.id, g]));
  return TOPICS.filter((t) => student.status?.[t.id])
    .map((t) => {
      const s = student.status[t.id];
      const counts = latestAttemptFor(student, t.id)?.topics?.find((x) => x.id === t.id) ?? null;
      const history = (s.history ?? []).map((h) => h.pct);
      return {
        topic: t,
        pct: s.pct,
        correct: counts?.correct ?? null,
        total: counts?.total ?? null,
        level: masteryLevel(s.pct),
        weak: s.pct < WEAK_BELOW,
        // Change since the first result in this topic; null with a single result.
        change: history.length > 1 ? history.at(-1) - history[0] : null,
        attempts: history.length,
        gap: gaps.get(t.id) ?? null,
        closed: Boolean(s.closed),
      };
    })
    .sort((a, b) => a.pct - b.pct || a.topic.name.localeCompare(b.topic.name));
}

/**
 * Why the answers behind the current scores were wrong: { total, byType: [{ id, n, share }],
 * rushed } where rushed counts wrong answers given faster than RUSHED_MS. Null when no
 * answer-level data exists (e.g. the preview's sample class).
 */
export function errorBreakdown(student) {
  if (!(student.attempts ?? []).length) return null;
  const wrong = [];
  TOPICS.forEach((t) => {
    if (!student.status?.[t.id]) return;
    const attempt = latestAttemptFor(student, t.id);
    attempt?.items?.forEach((i) => {
      if (i.topicId === t.id && !i.correct) wrong.push(i);
    });
  });
  const byType = TYPE_IDS.map((id) => {
    const n = wrong.filter((i) => i.error === id).length;
    return { id, n, share: wrong.length ? Math.round((n / wrong.length) * 100) : 0 };
  });
  return { total: wrong.length, byType, rushed: wrong.filter((i) => i.ms > 0 && i.ms < RUSHED_MS).length };
}

/** Every graded attempt in time order: [{ id, takenAt, pct, correct, total, title, kind, passed }]. */
export const scoreHistory = (student) =>
  [...(student.attempts ?? [])]
    .sort((a, b) => a.takenAt - b.takenAt)
    .map((a) => ({ id: a.id, takenAt: a.takenAt, pct: a.pct, correct: a.correct, total: a.total, title: a.title, kind: a.kind, passed: a.passed }));

/** Overall standing: one label the teacher can scan in a list. */
export function standingOf(results, gaps) {
  if (!results.length) return { id: 'untested', label: 'Not tested yet', short: 'Not tested', color: '#6b5d52', tint: '#f1ebe4' };
  if (results.some((r) => r.weak) || gaps.some((g) => g.severity === 'critical'))
    return { id: 'needs', label: 'Needs improvement', short: 'Needs help', color: '#b42318', tint: '#fde2df' };
  if (gaps.length) return { id: 'developing', label: 'Developing', short: 'Developing', color: '#b45309', tint: '#fdecc8' };
  return { id: 'ontrack', label: 'On track', short: 'On track', color: '#047857', tint: '#d9f5e8' };
}

/** Everything the student panel shows, in one pass. */
export function studentAnalytics(student) {
  const results = topicResults(student);
  const gaps = openGapsOf(student);
  const counted = results.filter((r) => r.total);
  const correct = counted.reduce((n, r) => n + r.correct, 0);
  const total = counted.reduce((n, r) => n + r.total, 0);
  const average = results.length ? Math.round(results.reduce((n, r) => n + r.pct, 0) / results.length) : null;
  return {
    results,
    gaps,
    weak: results.filter((r) => r.weak),
    mastered: results.filter((r) => r.pct >= MASTERY),
    average,
    correct,
    total,
    accuracy: pct(correct, total),
    errors: errorBreakdown(student),
    history: scoreHistory(student),
    standing: standingOf(results, gaps),
  };
}

/**
 * The teacher's next move for this student, from the main kind of gap and the weakest topic.
 * Returns { text, topic } or null when there is nothing to fix.
 */
export function teachingTip(a) {
  const first = a.gaps[0];
  if (!first) {
    return a.results.length
      ? { text: 'Every tested topic is at mastery. Give a harder quiz or the next topic to keep them moving.', topic: null }
      : null;
  }
  const counts = TYPE_IDS.map((id) => ({ id, n: a.gaps.filter((g) => g.type === id).length })).sort((x, y) => y.n - x.n);
  const main = counts[0].id;
  const names = a.gaps.slice(0, 2).map((g) => g.topic.name).join(' and ');
  if (main === 'prerequisite') {
    const pre = [...new Set(a.gaps.flatMap((g) => g.prereqs))].map((id) => topicById(id)?.name).filter(Boolean);
    return {
      text: `Most gaps come from an earlier skill${pre.length ? ` (${pre.slice(0, 2).join(', ')})` : ''}. Review that first, then return to ${names}.`,
      topic: first.topic,
    };
  }
  if (main === 'careless') {
    return {
      text: `The student knows ${names} but slips${a.errors?.rushed ? `; ${a.errors.rushed} wrong answers were rushed (under ${RUSHED_MS / 1000} s)` : ''}. Ask them to slow down and check each step.`,
      topic: first.topic,
    };
  }
  return {
    text: `The idea behind ${names} is not solid yet. Re-teach it with a worked example, then have them work through the study guide and practice set.`,
    topic: first.topic,
  };
}
