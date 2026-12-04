import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useAuth from '../context/useAuth';
import { aiApi } from '../services/aiApi';
import { topicById } from '../data/curriculum';
import { guideRequest } from '../lib/studyGuide';

/**
 * Kasalig AI's study guide for one topic of one result. Asked once per result, topic and
 * language, then saved in the student's state. While it loads, or if the AI is off or fails, the
 * page shows the guide built from the notes (fallbackGuide).
 *
 * returns { status: 'off' | 'loading' | 'ready' | 'error', guide, error, retry }
 */
export default function useStudyGuide(topicId, attempt, context, student) {
  const { authRequest, isPreview } = useAuth();
  const api = useMemo(() => aiApi(authRequest), [authRequest]);
  const lang = student.lang ?? 'en';
  // The version changes whenever the writing rules change, so older guides are rewritten in the current style
  // (v3: built from the GeeksforGeeks articles themselves; v4: also from the teacher's uploaded PDFs).
  const cacheKey = topicId ? `${attempt?.id ?? 'topic'}:${topicId}:${lang}:v4` : null;
  const cached = cacheKey ? student.aiGuides?.[cacheKey] : null;
  const canAsk = Boolean(topicById(topicId) && !isPreview && !student.loading);

  const [errors, setErrors] = useState({}); // { [cacheKey]: message }
  const asked = useRef(new Set());
  const error = cacheKey ? errors[cacheKey] : undefined;
  const { saveAiGuide } = student;

  // `context` should be memoized by the caller; even if it changes, `asked` keeps it to one call per key.
  useEffect(() => {
    if (!canAsk || cached || error || asked.current.has(cacheKey)) return;
    asked.current.add(cacheKey);
    api
      .studyGuide(guideRequest(topicId, context, lang))
      .then((res) => {
        if (!res?.overview) throw new Error('Kasalig AI sent an empty guide.');
        saveAiGuide(cacheKey, { ...res, at: Date.now() });
      })
      .catch((err) => setErrors((e) => ({ ...e, [cacheKey]: err.message || 'Kasalig AI is unavailable right now.' })));
  }, [canAsk, cached, error, cacheKey, api, topicId, context, lang, saveAiGuide]);

  const retry = useCallback(() => {
    asked.current.delete(cacheKey);
    setErrors((e) => {
      const next = { ...e };
      delete next[cacheKey];
      return next;
    });
  }, [cacheKey]);

  const status = !canAsk ? 'off' : cached ? 'ready' : error ? 'error' : 'loading';
  return { status, guide: cached ?? null, error, retry };
}
