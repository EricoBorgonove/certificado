// In-memory stand-in for createCertificateRepository, same interface.
export function createMemoryCertificates() {
  const courses = [];
  const participants = [];
  const loginCodes = new Map();
  const studentSessions = new Map();
  let nextId = 1;
  const copy = (value) => (value ? { ...value } : null);
  const participant = (id) => participants.find((item) => item.id === id);

  return {
    async listCourses() {
      return courses.map(({ signature, ...course }) => {
        const own = participants.filter((item) => item.course_id === course.id);
        return {
          ...course,
          has_signature: signature ? 1 : 0,
          participants: own.length,
          issued: own.filter((item) => item.code).length,
        };
      });
    },
    async findCourse(id) {
      return copy(courses.find((course) => course.id === id));
    },
    async insertCourse(course) {
      courses.push({ id: nextId, signature: null, ...course });
      return nextId++;
    },
    async updateCourse(id, course) {
      Object.assign(courses.find((item) => item.id === id), course);
    },
    async setSignature(id, signature) {
      courses.find((item) => item.id === id).signature = signature;
    },
    async listParticipants(courseId) {
      return participants
        .filter((item) => item.course_id === courseId)
        .sort((a, b) => a.name.localeCompare(b.name, "pt"))
        .map(copy);
    },
    async findParticipant(id) {
      return copy(participant(id));
    },
    async findParticipantByCode(code) {
      return copy(participants.find((item) => item.code === code));
    },
    async insertParticipant(courseId, { name, email }) {
      participants.push({ id: nextId++, course_id: courseId, name, email, attended: 0, code: null, issued_at: null, revoked_at: null, emailed_at: null });
    },
    async updateParticipant(id, { name, email, attended }) {
      Object.assign(participant(id), { name, email, attended: attended ? 1 : 0 });
    },
    async deleteParticipant(id) {
      const index = participants.findIndex((item) => item.id === id && !item.code);
      if (index >= 0) participants.splice(index, 1);
      return index >= 0;
    },
    async issue(id, { code, issuedAt }) {
      if (participants.some((item) => item.code === code)) throw Object.assign(new Error("dup"), { code: "ER_DUP_ENTRY" });
      const item = participant(id);
      if (item.code) return false;
      Object.assign(item, { code, issued_at: issuedAt });
      return true;
    },
    async setEmailed(id, emailedAt) {
      participant(id).emailed_at = emailedAt;
    },
    async setRevoked(id, revokedAt) {
      participant(id).revoked_at = revokedAt;
    },
    async hasStudent(email) {
      return participants.some((item) => item.email === email);
    },
    async listStudentCourses(email) {
      return participants
        .filter((item) => item.email === email)
        .map((item) => {
          const course = courses.find(({ id }) => id === item.course_id);
          return { ...item, course: course.name, event_date: course.event_date, place: course.place, hours: course.hours };
        })
        .sort((a, b) => b.event_date.localeCompare(a.event_date) || b.id - a.id);
    },
    async saveLoginCode({ email, codeHash, expiresAtMs }) {
      loginCodes.set(email, { codeHash, expiresAtMs, attempts: 0 });
    },
    async takeLoginAttempt({ email, nowMs, maxAttempts }) {
      const login = loginCodes.get(email);
      if (!login || login.attempts >= maxAttempts || login.expiresAtMs <= nowMs) return null;
      login.attempts += 1;
      return login.codeHash;
    },
    async deleteLoginCode(email) {
      return loginCodes.delete(email);
    },
    async createStudentSession({ idHash, email, expiresAtMs }) {
      studentSessions.set(idHash, { email, expiresAtMs });
    },
    async findStudentSession(idHash, nowMs) {
      const session = studentSessions.get(idHash);
      return session && session.expiresAtMs > nowMs ? session.email : null;
    },
    async deleteStudentSession(idHash) {
      studentSessions.delete(idHash);
    },
    async deleteExpiredStudentLogins() {},
  };
}

/** In-memory stand-in for createAuthRepository, with one user. */
export function createMemoryAuth({ username, passwordHash }) {
  const user = { id: 1, username, display_name: username, password_hash: passwordHash, is_active: 1 };
  const sessions = new Map();
  return {
    async findUserByUsername(name) {
      return name === username ? { ...user } : null;
    },
    async createSession({ idHash, userId, csrfToken, createdAtMs, expiresAtMs }) {
      sessions.set(idHash, {
        id_hash: idHash,
        user_id: userId,
        csrf_token: csrfToken,
        created_at_ms: createdAtMs,
        last_seen_ms: createdAtMs,
        expires_at_ms: expiresAtMs,
      });
    },
    async findSession(idHash) {
      const session = sessions.get(idHash);
      return session ? { ...user, ...session } : null;
    },
    async touchSession(idHash, lastSeenMs) {
      sessions.get(idHash).last_seen_ms = lastSeenMs;
    },
    async deleteSession(idHash) {
      sessions.delete(idHash);
    },
    async deleteExpiredSessions() {},
  };
}
