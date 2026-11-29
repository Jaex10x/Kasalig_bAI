/* ---------------------------------------------------------------------------
 * Which saved results belong to which classes. Every graded attempt records the
 * course it was for (courseId for a teacher's quiz, courseCode for a subject
 * diagnostic, both copied onto mastery checks), so a student's pages and a
 * teacher's reports show only the results of the classes in question.
 * ------------------------------------------------------------------------- */

import { subjectForCourseCode, topicsOf } from '../data/curriculum';

/**
 * The student's enrolled courses, each with its syllabus topics in order (start to end).
 * Two sections of the same subject share one entry; a course without built-in content has
 * no topics yet. [{ course, subject | null, topics: [topic] }]
 */
export function courseTopicGroups(myCourses = []) {
  const seen = new Set();
  const out = [];
  myCourses.forEach((course) => {
    const subject = subjectForCourseCode(course.subjectCode);
    const key = subject?.id ?? `course-${course.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ course, subject, topics: subject ? topicsOf(subject.id) : [] });
  });
  return out;
}

/**
 * Whether an attempt belongs to one of these classes.
 *  courseIds:   Set of course ids (the student's, or one teacher's)
 *  courseCodes: their subject codes, e.g. ['CSIT221']
 * Results from before attempts recorded a course (none of either) belong to no class.
 */
export function attemptInCourses(attempt, courseIds, courseCodes) {
  if (attempt.courseId != null) return courseIds.has(attempt.courseId);
  if (attempt.courseCode) return courseCodes.map((c) => String(c).toUpperCase()).includes(String(attempt.courseCode).toUpperCase());
  return false;
}
