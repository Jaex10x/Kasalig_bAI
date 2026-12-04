// Routes of the backend's AiController (students only). Pass AuthProvider's authRequest as `request`.

export const AI_ENDPOINTS = {
  gapInsights: '/api/ai/gap-insights',
  tutor: '/api/ai/tutor',
  studyGuide: '/api/ai/study-guide',
};

export function aiApi(request) {
  return {
    /**
     * body: { language: 'en'|'fil'|'ceb', topics: [{ topicId, topicName, correct, total, ruleType,
     *         weakPrerequisites: [name], missed: [{ question, studentAnswer, correctAnswer, ruleType, seconds }] }] }
     * returns { topics: [{ topicId, type, explanation, nextStep, mistakes: [text per missed question],
     *           materialId, materialReason }], model }
     * The server adds the teacher's materials for each topic (the relevant pages of uploaded PDFs);
     * materialId is the resource that fits the mistakes best, or "".
     */
    gapInsights: (body) => request('POST', AI_ENDPOINTS.gapInsights, body),
    /**
     * body: { language, topicName, lesson, gap, message, history: [{ from: 'student'|'tutor', text }],
     *         problem: { prompt, options: [text], correctAnswer, hints: [text], hintsUsed } | null }
     * returns { reply, solved, gaveHint }
     */
    tutor: (body) => request('POST', AI_ENDPOINTS.tutor, body),
    /**
     * body: { language, topicId, topicName, courseName, competency, gapType, correct, total,
     *         weakPrerequisites: [name], missed: [{ question, studentAnswer, correctAnswer }],
     *         articles: [{ title, url }] (GeeksforGeeks pages Gemini reads), sources: [{ title, text }] (backup notes) }
     * returns { topicId, overview, studyPlan: [{ step, minutes }], keyPoints: [{ heading, text, source }],
     *           workedExample: { title, language, code, explanation } | null, yourMistakes: [text],
     *           selfCheck: [{ question, answer }], remember: [text],
     *           sources: [{ title, url, read, resourceId }], model }
     * The server also reads the teacher's uploaded PDFs for the topic; those sources carry resourceId,
     * and a key point's source may be that resourceId.
     */
    studyGuide: (body) => request('POST', AI_ENDPOINTS.studyGuide, body),
  };
}
