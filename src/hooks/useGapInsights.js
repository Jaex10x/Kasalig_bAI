import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useAuth from '../context/useAuth';
import { aiApi } from '../services/aiApi';
import { topicById } from '../data/curriculum';
import { gapTypeForScore } from '../lib/engine';

/**
 * Where an attempt's analysis is cached in the student's state. The version changes whenever
 * the wording rules change, so older results are explained again in the current style
 * (v3: also picks the teacher's material, e.g. an uploaded PDF, that fits each gap).
 */
const INSIGHT_VERSION = 'v3';
export const insightKey = (attemptId, lang) => `${attemptId}:${lang}:${INSIGHT_VERSION}`;

/**
 * The teacher material Kasalig AI matched to each gap, from every saved analysis:
 * { [attemptId]: { [topicId]: { materialId, reason } } }. For the recommendations.
 */
export function aiMaterialPicks(aiInsights) {
  const picks = {};
  Object.entries(aiInsights ?? {}).forEach(([key, value]) => {
    const [attemptId, , version] = key.split(':');
    if (version !== INSIGHT_VERSION) return;
    Object.values(value?.topics ?? {}).forEach((t) => {
      if (!t?.materialId || !t.materialReason) return;
      picks[attemptId] = { ...(picks[attemptId] ?? {}), [t.topicId]: { materialId: t.materialId, reason: t.materialReason } };
    });
  });
  return picks;
}

/** The questions of one topic the student missed, in quiz order (the AI's "mistakes" follow it). */
export const missedIn = (attempt, topicId) => attempt.items.filter((i) => i.topicId === topicId && !i.correct);

/** What the backend's GapInsightService needs: each gap, its missed questions and the rule's verdict. */
function gapRequest(attempt, language) {
  return {
    language,
    topics: attempt.gaps.map((g) => {
      const score = attempt.topics.find((t) => t.id === g.topicId);
      return {
        topicId: g.topicId,
        topicName: topicById(g.topicId)?.name ?? g.topicId,
        correct: score?.correct ?? 0,
        total: score?.total ?? 0,
        ruleType: gapTypeForScore(g.type, g.pct),
        weakPrerequisites: (g.prereqs ?? []).map((id) => topicById(id)?.name).filter(Boolean),
        missed: missedIn(attempt, g.topicId).map((m) => ({
          question: m.prompt,
          studentAnswer: m.response,
          correctAnswer: m.correctAnswer,
          ruleType: m.error,
          seconds: m.ms ? Math.max(1, Math.round(m.ms / 1000)) : null,
        })),
      };
    }),
  };
}

/**
 * Kasalig AI's explanation of a quiz result's gaps. Asked once per result and language, then
 * saved in the student's state. While it loads, or if the AI is off or fails, the page keeps
 * the rule-based text.
 *
 * returns { status: 'off' | 'loading' | 'ready' | 'error', insights: { [topicId]: insight }, error, retry }
 */
export default function useGapInsights(attempt, student) {
  const { authRequest, isPreview } = useAuth();
  const api = useMemo(() => aiApi(authRequest), [authRequest]);
  const lang = student.lang ?? 'en';
  const cacheKey = attempt ? insightKey(attempt.id, lang) : null;
  const cached = cacheKey ? student.aiInsights?.[cacheKey] : null;
  const canAsk = Boolean(attempt && attempt.kind !== 'check' && attempt.gaps?.length && !isPreview && !student.loading);

  const [errors, setErrors] = useState({}); // { [cacheKey]: message }
  const asked = useRef(new Set());
  const error = cacheKey ? errors[cacheKey] : undefined;
  const { saveAiInsight } = student;

  useEffect(() => {
    if (!canAsk || cached || error || asked.current.has(cacheKey)) return;
    asked.current.add(cacheKey);
    api
      .gapInsights(gapRequest(attempt, lang))
      .then((res) => {
        const topics = Object.fromEntries((res?.topics ?? []).map((t) => [t.topicId, t]));
        saveAiInsight(cacheKey, { topics, model: res?.model ?? null, at: Date.now() });
      })
      .catch((err) => setErrors((e) => ({ ...e, [cacheKey]: err.message || 'Kasalig AI is unavailable right now.' })));
  }, [canAsk, cached, error, cacheKey, api, attempt, lang, saveAiInsight]);

  const retry = useCallback(() => {
    asked.current.delete(cacheKey);
    setErrors((e) => {
      const next = { ...e };
      delete next[cacheKey];
      return next;
    });
  }, [cacheKey]);

  const status = !canAsk ? 'off' : cached ? 'ready' : error ? 'error' : 'loading';
  return { status, insights: cached?.topics ?? {}, error, retry };
}
