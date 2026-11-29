// Routes of the backend's AiController (students only). Pass AuthProvider's authRequest as `request`.

export const AI_ENDPOINTS = {
  gapInsights: '/api/ai/gap-insights',
  tutor: '/api/ai/tutor',
};

export function aiApi(request) {
  return {
    /**
     * body: { language: 'en'|'fil'|'ceb', topics: [{ topicId, topicName, correct, total, ruleType,
     *         weakPrerequisites: [name], missed: [{ question, studentAnswer, correctAnswer, ruleType, seconds }] }] }
     * returns { topics: [{ topicId, type, explanation, nextStep, mistakes: [text per missed question] }], model }
     */
    gapInsights: (body) => request('POST', AI_ENDPOINTS.gapInsights, body),
    /**
     * body: { language, topicName, lesson, gap, message, history: [{ from: 'student'|'tutor', text }],
     *         problem: { prompt, options: [text], correctAnswer, hints: [text], hintsUsed } | null }
     * returns { reply, solved, gaveHint }
     */
    tutor: (body) => request('POST', AI_ENDPOINTS.tutor, body),
  };
}
