import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import useAuth from '../../context/useAuth';
import { GAP_TYPES, LESSONS, SEVERITIES, TOPICS, topicById } from '../../data/curriculum';
import { correctText, looseMatch } from '../../lib/engine';
import { generateQuestion } from '../../lib/generators';
import { aiApi } from '../../services/aiApi';
import { useStudentProgress } from '../../hooks/dashboardHooks';
import { Avatar, LangToggle } from '../../components/dashboard/DashWidgets';
import { BookIcon, BulbIcon, CapyFace, HistoryIcon, SendIcon } from '../../components/dashboard/DashIcons';

/* ---------------------------------------------------------------------------
 * "Ask Kasalig": a tutor that answers what the student asks, in English,
 * Filipino or Cebuano, and guides through practice problems without handing
 * over the answer.
 *
 * Kasalig AI (Gemini, via the backend's TutorService) answers everything the
 * student types: questions about any subject, hints, explanations, feedback on
 * an attempt. Only three things are handled here without the AI: picking a
 * topic (its short lesson and a fresh problem), asking for a different problem,
 * and an exactly right answer (celebrated at once).
 *
 * When the AI is off or does not answer, the chat says so plainly and offers
 * "Try again"; hints, lessons and answer checks still work from the curriculum.
 * It never pretends to have understood a question it could not answer.
 * ------------------------------------------------------------------------- */

const AI_HISTORY = 12;

const T = {
  en: {
    hello: 'Hi, I’m Kasalig. Ask me anything about your lessons, or pick a topic below and we’ll practise it together, one step at a time.',
    intro: (t) => `Let’s look at ${t}. Here’s the key idea:`,
    tryOne: 'Let’s try one together. Don’t worry about the final answer yet. What would you do first?',
    right: 'Correct, and you worked it out yourself. Would you like another problem, or a different topic?',
    notYet: 'Not quite, but you’re close. Here’s a nudge:',
    hint: 'Here’s the next step:',
    problem: 'Problem',
    noMoreHints: 'You have all the steps now. Go through them slowly and check your arithmetic in the last one.',
    noAnswer: 'I won’t just give you the answer: you learn it better by getting there yourself. Ask for a “hint” and I’ll show the next step.',
    gaps: 'Kasalig labels each gap as a missed concept, a careless error or a missing prerequisite, and ranks it Mild, Moderate or Critical. Your learning path fixes prerequisites first.',
    thanks: 'You’re welcome. Small steps add up.',
    placeholder: 'Ask anything, or type your answer…',
    note: 'Explains step by step and never just gives the answer. Replies are scripted from the curriculum.',
    noteAi: 'Powered by Kasalig AI. Ask anything about your lessons.',
    retry: 'Try again',
    aiBusy: 'Kasalig AI didn’t answer just now, it may be busy. Tap “Try again” in a moment.',
    aiLimit: 'You’ve reached this hour’s limit for Kasalig AI. It resets within the hour.',
    aiOff: 'Kasalig AI isn’t switched on here, so I can’t answer free questions yet.',
    canStill: 'Meanwhile I can still help with a practice topic: pick one below, ask for a “hint”, or answer the problem.',
  },
  fil: {
    hello: 'Kumusta, ako si Kasalig. Magtanong ng kahit ano tungkol sa iyong mga aralin, o pumili ng paksa sa ibaba at sabay nating aaralin, isang hakbang sa bawat pagkakataon.',
    intro: (t) => `Tingnan natin ang ${t}. Ito ang pangunahing ideya:`,
    tryOne: 'Subukan natin ang isa. Huwag munang isipin ang huling sagot. Ano ang una mong gagawin?',
    right: 'Tama, at ikaw mismo ang nakaisip nito. Gusto mo pa ng isang problema, o ibang paksa?',
    notYet: 'Hindi pa, pero malapit ka na. Heto ang tulong:',
    hint: 'Ito ang susunod na hakbang:',
    problem: 'Problema',
    noMoreHints: 'Nasa iyo na ang lahat ng hakbang. Dahan-dahanin at suriin ang kompyutasyon sa huling hakbang.',
    noAnswer: 'Hindi ko basta ibibigay ang sagot: mas matututo ka kung ikaw ang makakarating doon. Mag-type ng “hint” para sa susunod na hakbang.',
    gaps: 'Binibigyan ng Kasalig ng label ang bawat gap: hindi naintindihang konsepto, careless error, o kulang na prerequisite, at may antas na Mild, Moderate o Critical. Inuuna ng learning path ang prerequisite.',
    thanks: 'Walang anuman. Ang maliliit na hakbang ay nagdadagdag.',
    placeholder: 'Magtanong ng kahit ano, o i-type ang sagot…',
    note: 'Nagpapaliwanag nang hakbang-hakbang at hindi basta nagbibigay ng sagot.',
    noteAi: 'Pinapagana ng Kasalig AI. Magtanong ng kahit ano tungkol sa iyong mga aralin.',
    retry: 'Subukan muli',
    aiBusy: 'Hindi sumagot ang Kasalig AI ngayon, baka abala ito. I-tap ang “Subukan muli” mamaya.',
    aiLimit: 'Naabot mo na ang limitasyon ng Kasalig AI ngayong oras. Mare-reset ito sa loob ng isang oras.',
    aiOff: 'Hindi pa naka-on ang Kasalig AI dito, kaya hindi pa ako makasagot ng malayang tanong.',
    canStill: 'Samantala, makakatulong pa rin ako sa isang practice topic: pumili sa ibaba, mag-type ng “hint”, o sagutin ang problema.',
  },
  ceb: {
    hello: 'Kumusta, ako si Kasalig. Pangutana bisan unsa bahin sa imong mga leksyon, o pilia ang topic sa ubos ug atong tun-an nga duha, usa ka lakang matag higayon.',
    intro: (t) => `Atong tan-awon ang ${t}. Mao kini ang punoan nga ideya:`,
    tryOne: 'Sulayan nato ang usa. Ayaw sa hunahunaa ang katapusang tubag. Unsa man ang una nimong buhaton?',
    right: 'Sakto, ug ikaw mismo ang nakahunahuna niini. Gusto ka og laing problema, o laing topic?',
    notYet: 'Dili pa, pero hapit na. Ania ang tabang:',
    hint: 'Mao kini ang sunod nga lakang:',
    problem: 'Problema',
    noMoreHints: 'Naa na nimo ang tanang lakang. Hinay-hinaya ug susiha ang kuwenta sa katapusang lakang.',
    noAnswer: 'Dili nako ihatag dayon ang tubag: mas makakat-on ka kung ikaw ang makaabot didto. I-type ang “hint” para sa sunod nga lakang.',
    gaps: 'Ang Kasalig nagmarka sa matag gap: wala masabti nga konsepto, careless error, o kulang nga prerequisite, nga adunay lebel nga Mild, Moderate o Critical. Ang learning path mag-una sa prerequisite.',
    thanks: 'Walay sapayan. Ang gagmay nga lakang modaghan.',
    placeholder: 'Pangutana bisan unsa, o i-type ang tubag…',
    note: 'Nagpasabot sa matag lakang ug dili dayon mohatag sa tubag.',
    noteAi: 'Gipaandar sa Kasalig AI. Pangutana bisan unsa bahin sa imong mga leksyon.',
    retry: 'Sulayi pag-usab',
    aiBusy: 'Wala motubag ang Kasalig AI karon, basin busy kini. I-tap ang “Sulayi pag-usab” unya.',
    aiLimit: 'Naabot na nimo ang limit sa Kasalig AI karong orasa. Ma-reset kini sulod sa usa ka oras.',
    aiOff: 'Wala pa ma-on ang Kasalig AI dinhi, mao nga dili pa ko makatubag sa libre nga pangutana.',
    canStill: 'Samtang, makatabang gihapon ko sa usa ka practice topic: pilia sa ubos, i-type ang “hint”, o tubaga ang problema.',
  },
};

const HINT_WORDS = /\b(hint|help|tulong|tabang|pahiwatig|stuck|next step|sunod)\b/i;
const ANSWER_WORDS = /\b(answer|sagot|tubag|give up|solution)\b/i;
const EXPLAIN_WORDS = /\b(explain|ipaliwanag|ipasabot|why|bakit|ngano|how)\b/i;
const GAP_WORDS = /\b(gap|careless|concept|prerequisite|severity)\b/i;
const THANKS_WORDS = /\b(thank|salamat)\b/i;

const norm = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** A topic mentioned anywhere in the message (only used to give the AI the right lesson). */
const topicFromText = (text) =>
  TOPICS.find((t) => {
    const words = [t.name, t.id, ...t.name.split(' ')].map((w) => w.toLowerCase()).filter((w) => w.length > 4);
    return words.some((w) => text.toLowerCase().includes(w));
  });

/**
 * A message that does nothing but pick a topic ("factoring polynomials", "help me with quadratic
 * equations"). A question that merely mentions a topic goes to the AI instead.
 */
function topicPicked(text) {
  const n = norm(text).replace(/^(please )?(teach me|help me with|help with|let s do|lets do|i want to learn|start|topic)( about)? /, '');
  return TOPICS.find((t) => n === norm(t.name) || n === t.id) ?? null;
}

/** "another", "new problem", "give me a different one": a fresh practice problem. */
const ANOTHER_ONLY = /^(please )?(give me |can i have |i want |show me )?(an? )?(another|new|different|next|one more|isa pa|usa pa)( one| problem| question| exercise| item)?( please)?$/;

/** Looks like an answer to the open problem rather than a question or a sentence. */
const looksLikeAttempt = (text) => {
  const t = text.trim();
  if (t.includes('?') || /^(what|how|why|when|where|who|which|can|could|is|are|do|does|i|i'm|im|my|please|ano|paano|bakit|unsa|ngano|unsaon)\b/i.test(t)) return false;
  const words = t.split(/\s+/).length;
  return words <= 3 || (/\d/.test(t) && words <= 8);
};

function lessonText(topicId, lang) {
  const l = LESSONS[topicId]?.[lang] ?? LESSONS[topicId]?.en;
  if (!l) return '';
  return `${l.summary}\n\n${l.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
}

function startTopic(topicId, lang) {
  const t = T[lang];
  const problem = generateQuestion(topicId, 2);
  return {
    kind: 'start',
    messages: [`${t.intro(topicById(topicId).name)}\n\n${lessonText(topicId, lang)}`, `${t.tryOne}\n\n${t.problem}: ${problem.prompt}`],
    ctx: { topicId, problem, hints: 0 },
  };
}

/** What the backend's TutorService needs to write the next reply. */
function tutorRequest({ text, history, ctx, lang, gap, courses }) {
  const p = ctx.problem;
  return {
    language: lang,
    topicName: ctx.topicId ? topicById(ctx.topicId)?.name ?? '' : '',
    lesson: ctx.topicId ? lessonText(ctx.topicId, lang) : '',
    gap,
    problem: p
      ? {
          prompt: p.prompt,
          options: p.type === 'mc' ? p.options.map((o) => o.text) : [],
          correctAnswer: correctText(p),
          hints: p.hints ?? [],
          hintsUsed: ctx.hints,
        }
      : null,
    history,
    message: text,
    courses,
  };
}

function nextProblem(ctx, lang) {
  const problem = generateQuestion(ctx.topicId, Math.min(3, 2 + (ctx.solved ?? 0)));
  return { kind: 'problem', messages: [`${T[lang].problem}: ${problem.prompt}`], ctx: { ...ctx, problem, hints: 0 } };
}

/**
 * Replies made here, never by the AI: picking a topic, a different problem, and an exactly right
 * answer. intent: what a button asked for ('hint' | 'explain' | 'another'), or null for typed text.
 * Null when the message should go to the AI.
 */
function localReply(text, ctx, lang, intent) {
  if (ctx.topicId && (intent === 'another' || (!intent && ANOTHER_ONLY.test(norm(text))))) return nextProblem(ctx, lang);
  if (intent) return null;
  const picked = topicPicked(text);
  if (picked) return startTopic(picked.id, lang);
  if (ctx.problem && looseMatch(ctx.problem, text)) {
    return { kind: 'right', messages: [T[lang].right], ctx: { ...ctx, problem: null, hints: 0, solved: (ctx.solved ?? 0) + 1 }, party: true };
  }
  return null;
}

/**
 * The reply when the AI is off or did not answer. Hints, lessons and answer checks still come
 * from the curriculum; anything else is told plainly that the AI could not answer it.
 * reason: 'off' | 'busy' | 'limit'. retry: whether "Try again" is worth showing.
 */
function offlineReply(text, ctx, lang, intent, reason) {
  const t = T[lang];
  const { problem } = ctx;
  const giveHint = (lead) => {
    if (ctx.hints >= problem.hints.length) return { messages: [t.noMoreHints], ctx };
    return { messages: [`${lead}\n${problem.hints[ctx.hints]}`], ctx: { ...ctx, hints: ctx.hints + 1 } };
  };

  if (THANKS_WORDS.test(text) && text.length < 40) return { messages: [t.thanks], ctx };
  if (problem && (intent === 'hint' || (!intent && HINT_WORDS.test(text) && text.length < 40))) return giveHint(t.hint);
  if (ctx.topicId && (intent === 'explain' || (!intent && EXPLAIN_WORDS.test(text) && text.length < 30))) {
    return { messages: [lessonText(ctx.topicId, lang)], ctx };
  }
  if (problem && ANSWER_WORDS.test(text) && text.length < 40) return { messages: [t.noAnswer], ctx };
  if (problem && !intent && looksLikeAttempt(text)) return giveHint(t.notYet);
  if (!ctx.problem && GAP_WORDS.test(text) && text.length < 60) return { messages: [t.gaps], ctx };

  const why = reason === 'off' ? t.aiOff : reason === 'limit' ? t.aiLimit : t.aiBusy;
  return { messages: [`${why}\n\n${t.canStill}`], ctx, retry: reason === 'busy' };
}

let messageId = 0;
const makeMessage = (from, text) => ({ id: ++messageId, from, text });

/**
 * The student's conversation, kept for the visit so the chat window and the tutor page
 * continue the same chat ("Open full page" carries it over, and so does coming back).
 * Keyed by user so a different account on the same tab starts fresh.
 */
let savedChat = null; // { userKey, messages, ctx }

function openingChat({ userKey, startTopicId, lang }) {
  const saved = savedChat?.userKey === userKey ? savedChat : null;
  const topic = startTopicId ? startTopic(startTopicId, lang) : null;
  const tutorLines = (lines) => lines.map((m) => makeMessage('tutor', m));
  if (saved && !topic) return { messages: saved.messages, ctx: saved.ctx };
  if (saved) {
    // Opened for a specific topic: continue the chat and start that topic in it.
    return { messages: [...saved.messages, makeMessage('me', topicById(startTopicId).name), ...tutorLines(topic.messages)], ctx: topic.ctx };
  }
  const start = topic ?? { messages: [T[lang].hello], ctx: { topicId: null, problem: null, hints: 0 } };
  return { messages: tutorLines(start.messages), ctx: start.ctx };
}

/** The full-page tutor at /dashboard/tutor. A topic can be passed in the route state. */
export default function TutorChat() {
  const location = useLocation();
  const startTopicId = topicById(location.state?.topicId) ? location.state.topicId : null;
  return <TutorPanel variant="page" startTopicId={startTopicId} />;
}

/**
 * The tutor conversation. variant 'page' fills the tutor page; 'widget' is the compact chat
 * window the chat head opens over any page. headerActions: extra buttons for the widget header
 * (expand, close). active: focus the message box when it turns true.
 */
export function TutorPanel({ variant = 'page', startTopicId = null, headerActions = null, active = true }) {
  const { user, authRequest, isPreview } = useAuth();
  const api = useMemo(() => aiApi(authRequest), [authRequest]);
  // 'on' until the backend says the AI is not set up (503); preview mode has no backend at all.
  const [aiMode, setAiMode] = useState(isPreview ? 'off' : 'on');
  const { student, gaps, topics: myTopics, myCourses } = useStudentProgress();
  const lang = student.lang ?? 'en';
  const isWidget = variant === 'widget';
  const inputId = useId();
  const inputRef = useRef(null);

  const userKey = user?.id ?? user?.email ?? 'student';
  const [initial] = useState(() => openingChat({ userKey, startTopicId, lang }));
  const [messages, setMessages] = useState(initial.messages);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [ctx, setCtx] = useState(initial.ctx);
  // The last message the AI did not answer, for "Try again": { text, intent, history, ctx }.
  const [failed, setFailed] = useState(null);
  const logRef = useRef(null);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Keep the conversation so the other view (window or full page) picks it up.
  useEffect(() => {
    savedChat = { userKey, messages, ctx };
  }, [userKey, messages, ctx]);

  // The chat window focuses its message box when it opens.
  useEffect(() => {
    if (isWidget && active) inputRef.current?.focus();
  }, [isWidget, active]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  // The student's open gap in a topic, in words, so the AI knows what they struggle with.
  const gapFor = (topicId) => {
    const g = gaps.find((x) => x.topic.id === topicId)?.status?.gap;
    return g && GAP_TYPES[g.type] ? `${GAP_TYPES[g.type].label} (${SEVERITIES[g.severity]?.label ?? g.severity})` : '';
  };

  // Scripted replies get a short "typing" pause; AI replies already took their time.
  const respond = (reply, { instant = false } = {}) => {
    setTyping(true);
    const delay = instant ? 120 : 450 + Math.min(1000, reply.messages.join('').length * 4);
    timers.current.push(
      setTimeout(() => {
        // The context moves with its reply, so a saved chat never has one without the other.
        setCtx(reply.ctx);
        setTyping(false);
        setMessages((prev) => [...prev, ...reply.messages.map((m) => makeMessage('tutor', m))]);
        if (reply.party) {
          setCelebrate(true);
          timers.current.push(setTimeout(() => setCelebrate(false), 1600));
        }
      }, delay)
    );
  };

  const courses = (myCourses ?? []).map((c) => [c.subjectCode, c.title].filter(Boolean).join(' ')).filter(Boolean);

  // Asks the AI for the reply to `text`; on failure, says so (offlineReply) and keeps it for "Try again".
  const askAi = async ({ text, intent, history, ctx: at }) => {
    // A question about a topic the student has not picked: give the AI that topic's lesson.
    const mentioned = !at.topicId && !intent ? topicFromText(text) : null;
    const askCtx = mentioned ? { ...at, topicId: mentioned.id } : at;
    setTyping(true);
    try {
      const res = await api.tutor(tutorRequest({ text, history, ctx: askCtx, lang, gap: gapFor(askCtx.topicId), courses }));
      const hintCount = askCtx.problem?.hints?.length ?? 0;
      const nextCtx = res.solved
        ? { ...askCtx, problem: null, hints: 0, solved: (askCtx.solved ?? 0) + 1 }
        : { ...askCtx, hints: res.gaveHint ? Math.min(hintCount, askCtx.hints + 1) : askCtx.hints };
      respond({ messages: [res.reply], ctx: nextCtx, party: res.solved }, { instant: true });
    } catch (err) {
      // Not set up: stop asking for the rest of the visit. Anything else: just this message.
      const reason = err?.status === 503 ? 'off' : err?.status === 429 ? 'limit' : 'busy';
      if (reason === 'off') setAiMode('off');
      const reply = offlineReply(text, at, lang, intent, reason);
      if (reply.retry) setFailed({ text, intent, history, ctx: at });
      respond(reply, { instant: true });
    }
  };

  /** intent: set by the Hint / Explain / Different problem buttons; null for typed text. */
  const send = (raw, intent = null) => {
    const text = raw.trim();
    if (!text || typing) return;
    const history = messages.slice(-AI_HISTORY).map((m) => ({ from: m.from === 'me' ? 'student' : 'tutor', text: m.text }));
    setMessages((prev) => [...prev, makeMessage('me', text)]);
    setDraft('');
    setFailed(null);

    const local = localReply(text, ctx, lang, intent);
    if (local) {
      respond(local);
      return;
    }
    if (aiMode !== 'on') {
      respond(offlineReply(text, ctx, lang, intent, 'off'));
      return;
    }
    askAi({ text, intent, history, ctx });
  };

  // Asks again for the last unanswered message, without repeating it in the chat.
  const retry = () => {
    if (!failed || typing) return;
    setFailed(null);
    askAi(failed);
  };

  const pickTopic = (topicId) => {
    if (typing) return;
    setFailed(null);
    setMessages((prev) => [...prev, makeMessage('me', topicById(topicId).name)]);
    respond(startTopic(topicId, lang));
  };

  // Topics with open gaps first, so the student's weak spots are one tap away.
  const gapIds = gaps.map((g) => g.topic.id);
  const topicChips = [...(myTopics.length ? myTopics : TOPICS)].sort((a, b) => Number(gapIds.includes(b.id)) - Number(gapIds.includes(a.id)));
  const hasProblem = Boolean(ctx.problem);

  const Title = isWidget ? 'h2' : 'h1';

  return (
    <section className={isWidget ? 'kd-tutor is-widget' : 'kd-stage kd-tutor'}>
      <header className="kd-tutor-head">
        <span className={`kd-tutor-avatar ${celebrate ? 'is-party' : ''}`}>
          <CapyFace size={isWidget ? 40 : 52} />
        </span>
        <div className="kd-tutor-title">
          <Title>Ask Kasalig</Title>
          <p>
            <span className="kd-dot" aria-hidden="true" />{' '}
            {isWidget ? 'Online · replies step by step' : aiMode === 'on' ? T[lang].noteAi : T[lang].note}
          </p>
        </div>
        {isWidget ? headerActions : <LangToggle value={lang} onChange={student.setLang} />}
      </header>

      <div className="kd-tutor-log" ref={logRef} role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((m) => (
          <div key={m.id} className={`kd-msg is-${m.from}`}>
            {m.from === 'tutor' ? <CapyFace size={isWidget ? 28 : 34} /> : <Avatar name={user.fullName} size={isWidget ? 28 : 34} />}
            <p className="kd-bubble">{m.text}</p>
          </div>
        ))}
        {typing && (
          <div className="kd-msg is-tutor">
            <CapyFace size={isWidget ? 28 : 34} />
            <p className="kd-bubble kd-typing" aria-label="Kasalig is typing">
              <span /> <span /> <span />
            </p>
          </div>
        )}
      </div>

      <div className="kd-suggestions">
        {failed && aiMode === 'on' && (
          <button type="button" className="is-retry" onClick={retry} disabled={typing}>
            ↻ {T[lang].retry}
          </button>
        )}
        {hasProblem ? (
          <>
            <button type="button" onClick={() => send('hint', 'hint')} disabled={typing}>
              <BulbIcon size={15} /> Hint
            </button>
            <button type="button" onClick={() => send('explain', 'explain')} disabled={typing}>
              <BookIcon size={15} /> Explain the idea
            </button>
            <button type="button" onClick={() => send('another', 'another')} disabled={typing}>
              <HistoryIcon size={15} /> Different problem
            </button>
          </>
        ) : (
          topicChips.map((t) => (
            <button key={t.id} type="button" onClick={() => pickTopic(t.id)} disabled={typing}>
              {gapIds.includes(t.id) && <span className="kd-gap-flag" aria-label="open gap">●</span>} {t.name}
            </button>
          ))
        )}
      </div>

      <form
        className="kd-tutor-input"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label htmlFor={inputId} className="kd-sr-only">
          Message Kasalig
        </label>
        <input
          id={inputId}
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={T[lang].placeholder}
          autoComplete="off"
        />
        <button type="submit" className="kd-send" aria-label="Send" disabled={!draft.trim() || typing}>
          <SendIcon size={20} />
        </button>
      </form>
    </section>
  );
}
