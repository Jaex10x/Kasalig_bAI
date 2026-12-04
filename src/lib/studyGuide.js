import { LESSONS, competenciesOf, subjectById, topicById } from '../data/curriculum';
import { gfgArticlesFor, noteSources, notesFor } from '../data/notes';
import { gapTypeForScore, isOpenGap } from './engine';

/* ---------------------------------------------------------------------------
 * The study guide a student gets for a topic after a quiz.
 *
 * Kasalig AI (backend StudyGuideService, Gemini) reads the topic's
 * GeeksforGeeks articles and writes the guide from them and from the questions
 * the student missed; the topic's notes go along as a backup source. When the
 * AI is off or fails, fallbackGuide() builds the same shape from the notes
 * alone (they follow the same GeeksforGeeks articles), so every student always
 * gets a guide.
 *
 * Guide shape: { overview, studyPlan: [{ step, minutes }], keyPoints: [{ heading, text, source }],
 *   workedExample: { title, language, code, explanation } | null, yourMistakes: [text],
 *   selfCheck: [{ question, answer }], remember: [text],
 *   sources: [{ title, url, read }] }   (url: a GeeksforGeeks article, or '' for the notes)
 * ------------------------------------------------------------------------- */

/** The questions of one topic the student missed in one attempt, in quiz order. */
export const missedInTopic = (attempt, topicId) => (attempt?.items ?? []).filter((i) => i.topicId === topicId && !i.correct);

/**
 * Which result a topic's guide is for: the one in the URL, else the one that opened the topic's
 * current gap, else the newest result where the student missed something in the topic.
 */
export function guideAttempt(attempts, status, topicId, attemptId) {
  const byId = (id) => (id ? attempts.find((a) => a.id === id) : null);
  const gapId = isOpenGap(status[topicId]) ? status[topicId].gap.attemptId : null;
  return (
    byId(attemptId) ??
    byId(gapId) ??
    [...attempts].sort((a, b) => b.takenAt - a.takenAt).find((a) => missedInTopic(a, topicId).length > 0) ??
    null
  );
}

/** How the student did on the topic in that result: score, gap type and weak prerequisites. */
export function guideContext(attempt, status, topicId) {
  const score = attempt?.topics?.find((t) => t.id === topicId) ?? null;
  const gap = attempt?.gaps?.find((g) => g.topicId === topicId) ?? (isOpenGap(status[topicId]) ? status[topicId].gap : null);
  const pct = score?.pct ?? gap?.pct ?? null;
  return {
    score,
    gap,
    type: gap ? gapTypeForScore(gap.type, pct ?? 0) : null,
    prereqs: (gap?.prereqs ?? []).map(topicById).filter(Boolean),
    missed: missedInTopic(attempt, topicId),
  };
}

/** What the backend's StudyGuideService needs. */
export function guideRequest(topicId, context, language) {
  const topic = topicById(topicId);
  return {
    language,
    topicId,
    topicName: topic?.name ?? topicId,
    courseName: subjectById(topic?.subjectId)?.name ?? '',
    competency: competenciesOf(topicId)[0]?.text ?? '',
    gapType: context.type ?? '',
    correct: context.score?.correct ?? 0,
    total: context.score?.total ?? 0,
    weakPrerequisites: context.prereqs.map((t) => t.name),
    missed: context.missed.map((m) => ({ question: m.prompt, studentAnswer: m.response, correctAnswer: m.correctAnswer })),
    articles: gfgArticlesFor(topicId),
    sources: noteSources(topicId, topic?.name ?? topicId),
  };
}

/** The first paragraph or tip of a note section, as a key point's text. */
const firstText = (section) => section.blocks.find((b) => b.type === 'p' || b.type === 'tip')?.text ?? '';

/** A study guide built from the notes (or the short lesson) alone, for when the AI is unavailable. */
export function fallbackGuide(topicId, context, lang = 'en') {
  const topic = topicById(topicId);
  const note = notesFor(topicId);
  const lesson = LESSONS[topicId]?.[lang] ?? LESSONS[topicId]?.en ?? null;
  const name = topic?.name ?? 'this topic';
  const sourceTitle = note ? noteSources(topicId, name)[0].title : '';

  const keyPoints = note
    ? note.sections.map((s) => ({ heading: s.heading, text: firstText(s), source: sourceTitle })).filter((k) => k.text)
    : (lesson?.steps ?? []).map((step, i) => ({ heading: `Step ${i + 1}`, text: step, source: '' }));

  // The first code sample in the notes, with the paragraph that comes after it as its explanation.
  let workedExample = null;
  for (const s of note?.sections ?? []) {
    const at = s.blocks.findIndex((b) => b.type === 'code');
    if (at >= 0) {
      const after = s.blocks.slice(at + 1).find((b) => b.type === 'p' || b.type === 'tip');
      const before = s.blocks.slice(0, at).reverse().find((b) => b.type === 'p');
      workedExample = {
        title: s.heading,
        language: s.blocks[at].lang,
        code: s.blocks[at].text,
        explanation: after?.text ?? before?.text ?? '',
      };
      break;
    }
  }

  const studyPlan = [
    ...context.prereqs.map((t) => ({ step: `Review ${t.name} first: this topic builds on it.`, minutes: 10 })),
    { step: `Read the overview and key points for ${name}.`, minutes: 5 },
    ...(workedExample ? [{ step: 'Work through the example line by line before reading the explanation.', minutes: 5 }] : []),
    ...(context.missed.length ? [{ step: 'Go over the questions you missed and why each answer is right.', minutes: 5 }] : []),
    { step: 'Answer the self-check questions without looking, then check.', minutes: 5 },
    { step: `Practice ${name} until you get it right at Medium level.`, minutes: 10 },
  ];

  const remember = note
    ? note.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'tip').map((b) => b.text)).slice(0, 5)
    : [];

  return {
    overview: note?.intro ?? lesson?.summary ?? `Review the main ideas of ${name}, then practice.`,
    studyPlan,
    keyPoints,
    workedExample,
    yourMistakes: context.missed.map((m) => m.explanation ?? ''),
    selfCheck: note ? [note.check] : [],
    remember,
    // The notes were written from these articles; the AI did not open them this time.
    sources: [
      ...gfgArticlesFor(topicId).map((a) => ({ title: a.title, url: a.url, read: false })),
      ...(sourceTitle ? [{ title: sourceTitle, url: '', read: true }] : []),
    ],
  };
}
