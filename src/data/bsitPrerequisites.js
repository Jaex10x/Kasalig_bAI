import { SUBJECTS } from './bsitCurriculum';

/* ---------------------------------------------------------------------------
 * BSIT prerequisites (2023–2024): subject code → the subjects that must be
 * passed first. Drawn as arrows on the curriculum map.
 *
 * Transcribed from the program's curriculum flowchart. Where a line in the
 * flowchart was ambiguous (it ran through other subjects), the subject
 * sequence was followed instead, e.g. PATHFit 1 → 2 → 3 → 4. Confirm against
 * the official prospectus and fix this table when it differs: the map is drawn
 * from it and nothing else.
 * ------------------------------------------------------------------------- */

export const PREREQUISITES = {
  // First year, 2nd semester
  CS132: ['CSIT111'],
  CSIT122: ['CSIT121'],
  CSIT201: ['CSIT121'],
  NSTP112: ['NSTP111'],
  PE104: ['PE103'],
  // Second year, 1st semester
  CSIT213: ['CS132'],
  CSIT221: ['CSIT122'],
  CSIT227: ['CSIT122'],
  IT227: ['CS132'],
  PE205: ['PE104'],
  // Second year, 2nd semester
  CSIT212: ['CSIT112'],
  CSIT226: ['CSIT221'],
  CSIT228: ['CSIT227'],
  CSIT284: ['CSIT227'],
  IT228: ['IT227'],
  PE206: ['PE205'],
  // Third year, 1st semester
  CSIT321: ['CSIT226', 'CSIT228', 'CSIT238'],
  CSIT327: ['CSIT226'],
  CSITELEC1: ['CSIT228'],
  IT317: ['CSIT226'],
  IT365: ['CSIT212', 'CSIT226'],
  // Third year, 2nd semester
  CSIT385: ['CSIT321'],
  CSITELEC2: ['CSIT321'],
  IT332: ['CSIT321', 'IT317'],
  IT334: ['CSIT327'],
  IT342: ['CSIT321'],
  IT344: ['IT228'],
  // Fourth year, 1st semester
  CSITELEC3: ['CSIT385'],
  CSITELEC4: ['CSIT321'],
  IT386: ['CSIT385'],
  IT411: ['IT332'],
  // Fourth year, 2nd semester
  IT412: ['IT411'],
};

/** The subjects a subject requires directly. */
export const prerequisitesOf = (code) => PREREQUISITES[code] ?? [];

/** The subjects that list this one as a direct prerequisite. */
export const unlockedBy = (code) => Object.keys(PREREQUISITES).filter((k) => PREREQUISITES[k].includes(code));

/** Every subject reachable by following `next` from code (not including code). */
function walk(code, next) {
  const seen = new Set();
  const stack = [...next(code)];
  while (stack.length) {
    const c = stack.pop();
    if (seen.has(c)) continue;
    seen.add(c);
    stack.push(...next(c));
  }
  return seen;
}

/** All subjects that must come before this one, directly or through others. */
export const allPrerequisitesOf = (code) => walk(code, prerequisitesOf);
/** All subjects this one leads to, directly or through others. */
export const allUnlockedBy = (code) => walk(code, unlockedBy);

/** Every arrow: [{ from, to }] (from must be passed before to). */
export const PREREQUISITE_EDGES = Object.entries(PREREQUISITES).flatMap(([to, froms]) => froms.map((from) => ({ from, to })));

/**
 * Sanity checks, run in development: every code exists in the curriculum and every
 * prerequisite is taken in an earlier term. Returns a list of problems (empty when fine).
 */
export function checkPrerequisites() {
  const byCode = new Map(SUBJECTS.map((s) => [s.code, s]));
  const term = (s) => s.year * 10 + s.semester;
  const problems = [];
  PREREQUISITE_EDGES.forEach(({ from, to }) => {
    const a = byCode.get(from);
    const b = byCode.get(to);
    if (!a || !b) problems.push(`Unknown subject in ${from} → ${to}`);
    else if (term(a) >= term(b)) problems.push(`${from} is not before ${to}`);
  });
  return problems;
}
