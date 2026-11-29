// Routes of the backend's CourseController: the courses a teacher handles and the students
// enrolled in them. Every call needs a teacher (or admin) login token; pass AuthProvider's
// authRequest as `request`.

const enc = encodeURIComponent;

export const COURSE_ENDPOINTS = {
  courses: '/api/courses',
  course: (id) => `/api/courses/${enc(id)}`,
  students: (id) => `/api/courses/${enc(id)}/students`,
  enrollExisting: (id) => `/api/courses/${enc(id)}/enrollments`,
  student: (id, studentId) => `/api/courses/${enc(id)}/students/${enc(studentId)}`,
  requests: '/api/courses/requests',
  approve: (id, studentId) => `/api/courses/${enc(id)}/requests/${enc(studentId)}/approve`,
  decline: (id, studentId) => `/api/courses/${enc(id)}/requests/${enc(studentId)}/decline`,
};

const E = COURSE_ENDPOINTS;

/**
 * A course: { id, subjectCode, title, section, yearLevel, semester, units, selfEnroll,
 *             teacherId, teacherName, studentCount }
 */
export function coursesApi(request) {
  return {
    list: () => request('GET', E.courses),
    /** body: { subjectCode, title, section?, yearLevel?, semester?, units?, selfEnroll } */
    create: (body) => request('POST', E.courses, body),
    update: (id, body) => request('PUT', E.course(id), body),
    remove: (id) => request('DELETE', E.course(id)),
    /** [{ id, fullName, email, program, enrolledOn }] */
    students: (id) => request('GET', E.students(id)),
    /** Enroll a student who already has an account, by email or student ID. */
    enrollExisting: (id, identifier) => request('POST', E.enrollExisting(id), { identifier }),
    /** Create a student account and enroll it. body: { fullName, email, program, password } */
    createStudent: (id, body) => request('POST', E.students(id), body),
    unenroll: (id, studentId) => request('DELETE', E.student(id, studentId)),
    /** Students waiting for approval in my courses: [{ courseId, studentId, fullName, email, program, requestedOn }] */
    requests: () => request('GET', E.requests),
    /** Enroll a student who asked to join. Returns the enrolled student. */
    approveRequest: (id, studentId) => request('POST', E.approve(id, studentId)),
    declineRequest: (id, studentId) => request('POST', E.decline(id, studentId)),
  };
}

// Student self-enrollment (StudentCourseController); always for the signed-in student.
export const ENROLL_ENDPOINTS = {
  courses: '/api/enroll/courses',
  course: (id) => `/api/enroll/courses/${enc(id)}`,
};

export function enrollApi(request) {
  return {
    /** [{ course, status: 'enrolled'|'pending'|'declined'|'none' }]: open courses plus mine. */
    list: () => request('GET', ENROLL_ENDPOINTS.courses),
    /** Ask to join; the teacher approves before the student is enrolled. */
    requestToJoin: (id) => request('POST', ENROLL_ENDPOINTS.course(id)),
    /** Drop the course, or cancel the request to join it. */
    leave: (id) => request('DELETE', ENROLL_ENDPOINTS.course(id)),
  };
}
