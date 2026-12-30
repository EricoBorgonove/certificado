// In-memory stand-in for createCertificateRepository, same interface.
export function createMemoryCertificates() {
  const courses = [];
  const participants = [];
  const students = [];
  const attendance = [];
  const sections = [];
  const materials = [];
  const progress = [];
  const images = new Map();
  const passwordTokens = new Map();
  const studentSessions = new Map();
  const twoFactors = new Map();
  const receipts = new Map();
  // The course of each slug; null for what was added to one.
  const readyCourses = new Map();
  let nextId = 1;
  const listed = (course) => ({ ...course, end_date: course.days.at(-1)?.date ?? null });
  const copy = (value) => (value ? { ...value } : null);
  const participant = (id) => participants.find((item) => item.id === id);
  const section = (id) => sections.find((item) => item.id === id);
  // Without the content, as the SQL returns it.
  const listedMaterial = (item) => {
    const { content: _content, text, linked_id: _linked, ...source } = sourceOf(item.id);
    const { id, course_id, section_id, hidden } = item;
    const uses = materials.filter((other) => sourceOf(other.id).id === source.id).length;
    return { ...source, id, course_id, section_id, hidden, is_text: text ? 1 : 0, section_hidden: section(section_id).hidden, uses };
  };
  const visibleOf = (courseId) => materials.filter((item) => item.course_id === courseId && !item.hidden && !section(item.section_id).hidden);
  const isDone = (studentId, item) => progress.some((entry) => entry.studentId === studentId && entry.materialId === item.id);
  /** The material with the content: the one of the other course, when it is linked. */
  const sourceOf = (id) => {
    const found = materials.find((item) => item.id === id);
    return found?.linked_id ? materials.find((item) => item.id === found.linked_id) : found;
  };
  /** What other courses link to passes to the first of them before being deleted. */
  const removeMaterials = (matches) => {
    for (const source of materials.filter(matches)) {
      const [heir, ...others] = materials.filter((item) => item.linked_id === source.id && !matches(item));
      if (!heir) continue;
      const { id, course_id, section_id, hidden } = heir;
      Object.assign(heir, source, { id, course_id, section_id, hidden, linked_id: null });
      for (const other of others) other.linked_id = heir.id;
    }
    materials.splice(0, materials.length, ...materials.filter((item) => !matches(item)));
  };
  const sort = (list, ids) => list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const addMaterial = (owner, material) => {
    materials.push({ id: nextId, course_id: owner.course_id, section_id: owner.id, url: null, file_name: null, file_size: null, hidden: 0, description: "", linked_id: null, ...material });
    return nextId++;
  };
  const student = (id) => students.find((item) => item.id === id);
  // The enrollment with the student's name and e-mail, as the SQL join returns it.
  const joined = (item) => item && { ...item, name: student(item.student_id).name, email: student(item.student_id).email, has_password: student(item.student_id).password_hash ? 1 : 0, receipt_at: receipts.get(item.id)?.sent_at ?? null };

  return {
    async listCourses() {
      return courses.map(({ signature, ...course }) => {
        const own = participants.filter((item) => item.course_id === course.id);
        return {
          ...listed(course),
          has_signature: signature ? 1 : 0,
          participants: own.filter((item) => item.status !== "canceled").length,
          issued: own.filter((item) => item.code).length,
        };
      });
    },
    async findCourse(id) {
      const course = courses.find((item) => item.id === id);
      return course ? listed(course) : null;
    },
    async insertCourse(course) {
      courses.push({ id: nextId, signature: null, signup_open: 0, schedule: "", address: "", price: "", signup_note: "", hidden: 0, ...course });
      return nextId++;
    },
    async insertReadyCourse(slug, course, content) {
      if (readyCourses.has(slug)) return false;
      const courseId = await this.insertCourse({ ...course, days: [] });
      readyCourses.set(slug, courseId);
      for (const { title, texts } of content) {
        await this.insertSection(courseId, title);
        for (const text of texts) await this.insertText(sections.at(-1), text);
      }
      return true;
    },
    async extendReadyCourse(slug, key, { oldName, name, lessons }) {
      if (readyCourses.has(key)) return [];
      readyCourses.set(key, null);
      const course = courses.find((item) => item.id === readyCourses.get(slug));
      if (!course) return [];
      if (course.name === oldName) course.name = name;
      const missing = [];
      for (const { title, text, answers } of lessons) {
        const lesson = materials.find((item) => item.course_id === course.id && item.title === title);
        if (!lesson) {
          missing.push(title);
          continue;
        }
        lesson.text += `\n\n${text}`;
        if (!answers) continue;
        addMaterial(section(lesson.section_id), { ...answers, hidden: lesson.hidden });
        materials.splice(materials.indexOf(lesson) + 1, 0, materials.pop());
      }
      return missing;
    },
    async cloneCourse(id, { name, days }) {
      const courseId = await this.insertCourse({ ...courses.find((item) => item.id === id), id: nextId, name, days, event_date: days[0]?.date ?? null, hidden: 1, signup_open: 0 });
      for (const original of sections.filter((item) => item.course_id === id)) {
        const owner = { ...original, id: nextId++, course_id: courseId };
        sections.push(owner);
        for (const item of materials.filter((entry) => entry.section_id === original.id)) addMaterial(owner, { ...item, id: nextId, course_id: courseId, section_id: owner.id });
      }
      return courseId;
    },
    async listCourseDays(id) {
      return courses.find((course) => course.id === id).days.map(copy);
    },
    async findSignupCourse(id) {
      return this.findCourse(id);
    },
    async updateSignup(id, signup) {
      await this.updateCourse(id, signup);
    },
    async setHidden(id, hidden) {
      await this.updateCourse(id, { hidden: hidden ? 1 : 0 });
    },
    async updateCourse(id, course) {
      Object.assign(courses.find((item) => item.id === id), course);
    },
    async deleteCourse(id) {
      const own = participants.filter((item) => item.course_id === id);
      if (own.some((item) => item.code)) return false;
      const remove = (list, matches) => list.splice(0, list.length, ...list.filter((item) => !matches(item)));
      remove(attendance, (item) => own.some((person) => person.id === item.participant_id));
      removeMaterials((item) => item.course_id === id);
      for (const list of [participants, sections]) remove(list, (item) => item.course_id === id);
      remove(courses, (item) => item.id === id);
      return true;
    },
    async setSignature(id, signature) {
      courses.find((item) => item.id === id).signature = signature;
    },
    async listParticipants(courseId) {
      return participants
        .filter((item) => item.course_id === courseId)
        .map(joined)
        .sort((a, b) => a.name.localeCompare(b.name, "pt"));
    },
    async findParticipant(id) {
      return joined(participant(id)) ?? null;
    },
    async findParticipantByCode(code) {
      return joined(participants.find((item) => item.code === code)) ?? null;
    },
    async insertParticipant(courseId, studentId, status) {
      participants.push({ id: nextId++, course_id: courseId, student_id: studentId, status, code: null, issued_at: null, revoked_at: null, emailed_at: null });
    },
    async selfEnroll(courseId, studentId) {
      if (participants.some((item) => item.course_id === courseId && item.student_id === studentId)) return false;
      await this.insertParticipant(courseId, studentId, courses.find((item) => item.id === courseId).self_paced ? "enrolled" : "pending");
      return true;
    },
    async saveReceipt(id, { fileName, content }, sentAt) {
      receipts.set(id, { file_name: fileName, content, sent_at: sentAt });
    },
    async findReceipt(id) {
      return receipts.get(id) ?? null;
    },
    async setStatus(id, status) {
      participant(id).status = status;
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
    async listAttendance(courseId) {
      return attendance.filter((item) => participant(item.participant_id)?.course_id === courseId).sort((a, b) => a.class_date.localeCompare(b.class_date));
    },
    async saveAttendance(date, entries) {
      for (const { participantId, present } of entries) {
        const index = attendance.findIndex((item) => item.class_date === date && item.participant_id === participantId);
        if (index >= 0) attendance.splice(index, 1);
        attendance.push({ class_date: date, participant_id: participantId, present: present ? 1 : 0 });
      }
    },
    async deleteAttendance(courseId, date) {
      for (let i = attendance.length - 1; i >= 0; i -= 1) {
        if (attendance[i].class_date === date && participant(attendance[i].participant_id)?.course_id === courseId) attendance.splice(i, 1);
      }
    },
    async listSections(courseId) {
      return sections.filter((item) => item.course_id === courseId).map(copy);
    },
    async findSection(id) {
      return copy(section(id));
    },
    async insertSection(courseId, title) {
      sections.push({ id: nextId++, course_id: courseId, title, hidden: 0 });
    },
    async updateSection(id, { title, hidden }) {
      Object.assign(section(id), { title, hidden: hidden ? 1 : 0 });
    },
    async orderSections(ids) {
      sort(sections, ids);
    },
    async deleteSection(id) {
      removeMaterials((item) => item.section_id === id);
      sections.splice(sections.indexOf(section(id)), 1);
    },
    async listMaterials(courseId) {
      return materials.filter((item) => item.course_id === courseId).map(listedMaterial);
    },
    async findMaterial(id) {
      const found = materials.find((item) => item.id === id);
      return found ? listedMaterial(found) : null;
    },
    async findText(id) {
      return sourceOf(id).text ?? "";
    },
    async insertText(owner, { title, text }) {
      return addMaterial(owner, { title, text });
    },
    async insertImage({ id, type, content }) {
      images.set(id, { type, content });
    },
    async findImage(id) {
      return copy(images.get(id));
    },
    async insertLink(owner, { title, url, description }) {
      return addMaterial(owner, { title, url, description });
    },
    async listLibrary(courseId) {
      const own = new Set(materials.filter((item) => item.course_id === courseId).map((item) => sourceOf(item.id).id));
      return materials
        .filter((item) => !item.linked_id && !own.has(item.id))
        .map((item) => ({ ...listedMaterial(item), course: courses.find((course) => course.id === item.course_id).name }));
    },
    async linkMaterials(owner, sourceIds) {
      for (const id of sourceIds) addMaterial(owner, { title: "", linked_id: id });
    },
    async insertFile(owner, { title, description, fileName, content }) {
      return addMaterial(owner, { title, description, file_name: fileName, file_size: content.length, content });
    },
    async updateMaterial(id, { hidden, ...content }) {
      if (hidden !== undefined) materials.find((item) => item.id === id).hidden = hidden;
      Object.assign(sourceOf(id), content);
    },
    async moveToSection(id, sectionId) {
      const [moved] = materials.splice(materials.findIndex((item) => item.id === id), 1);
      materials.push({ ...moved, section_id: sectionId });
    },
    async orderMaterials(ids) {
      sort(materials, ids);
    },
    async *readFile(id) {
      yield sourceOf(id).content;
    },
    async deleteMaterial(id) {
      removeMaterials((item) => item.id === id);
    },
    async listDone(studentId, courseId) {
      return materials.filter((item) => item.course_id === courseId && isDone(studentId, item)).map((item) => item.id);
    },
    async setDone(studentId, materialId, doneAt) {
      const index = progress.findIndex((entry) => entry.studentId === studentId && entry.materialId === materialId);
      if (doneAt && index < 0) progress.push({ studentId, materialId });
      if (!doneAt && index >= 0) progress.splice(index, 1);
    },
    async listProgress(courseId) {
      return students.map(({ id }) => ({ student_id: id, done: visibleOf(courseId).filter((item) => isDone(id, item)).length })).filter((item) => item.done > 0);
    },
    async listStudents() {
      return students.map(({ password_hash: hash, ...item }) => ({
        ...item,
        has_password: hash ? 1 : 0,
        courses: participants
          .filter((enrollment) => enrollment.student_id === item.id)
          .map(({ course_id: id, status }) => ({ id, status, name: courses.find((course) => course.id === id).name })),
      }));
    },
    async findStudent(id) {
      const found = student(id);
      return found ? { ...found, has_password: found.password_hash ? 1 : 0 } : null;
    },
    async findStudentByEmail(email) {
      return copy(students.find((item) => item.email && item.email === email));
    },
    async insertStudent({ name, email, approval = "approved" }) {
      students.push({ id: nextId, name, email, approval, password_hash: null, accepted_at: null, news: null });
      return nextId++;
    },
    async updateStudent(id, { name, email }) {
      Object.assign(student(id), { name, email });
    },
    async updateProfile(id, profile) {
      Object.assign(student(id), profile);
    },
    async setAccepted(id, acceptedAt) {
      student(id).accepted_at = acceptedAt;
    },
    async setNews(id, news) {
      student(id).news = news ? 1 : 0;
    },
    async approveStudent(id) {
      student(id).approval = "approved";
    },
    async deleteStudent(id) {
      if (participants.some((item) => item.student_id === id)) return false;
      students.splice(students.indexOf(student(id)), 1);
      return true;
    },
    async setStudentPassword(id, passwordHash) {
      student(id).password_hash = passwordHash;
    },
    async clearStudentAccess(id) {
      for (const map of [passwordTokens, studentSessions]) {
        for (const [key, item] of map) if (item.studentId === id) map.delete(key);
      }
    },
    async listStudentCourses(studentId) {
      return participants
        .filter((item) => item.student_id === studentId)
        .map((item) => {
          const course = courses.find(({ id }) => id === item.course_id);
          return { ...item, course: course.name, event_date: course.event_date, end_date: listed(course).end_date, place: course.place, hours: course.hours, self_paced: course.self_paced, price: course.price, receipt_at: receipts.get(item.id)?.sent_at ?? null, items: visibleOf(course.id).length, items_done: visibleOf(course.id).filter((entry) => isDone(studentId, entry)).length };
        });
    },
    async savePasswordToken({ tokenHash, studentId, courseId = null, newEmail = null, news = null, expiresAtMs }) {
      passwordTokens.set(tokenHash, { studentId, courseId, newEmail, news, expiresAtMs });
    },
    async findPasswordTokenOwner(tokenHash, nowMs) {
      const token = passwordTokens.get(tokenHash);
      return token && !token.newEmail && token.expiresAtMs > nowMs ? token.studentId : null;
    },
    async takePasswordToken(tokenHash, nowMs) {
      const token = passwordTokens.get(tokenHash);
      if (!token || token.newEmail || token.expiresAtMs <= nowMs) return null;
      passwordTokens.delete(tokenHash);
      return { studentId: token.studentId, courseId: token.courseId, news: token.news };
    },
    async takeEmailToken(tokenHash, studentId, nowMs) {
      const token = passwordTokens.get(tokenHash);
      if (!token?.newEmail || token.studentId !== studentId || token.expiresAtMs <= nowMs) return null;
      passwordTokens.delete(tokenHash);
      return token.newEmail;
    },
    async createStudentSession({ idHash, studentId, expiresAtMs }) {
      studentSessions.set(idHash, { studentId, expiresAtMs });
    },
    async findStudentSession(idHash, nowMs) {
      const session = studentSessions.get(idHash);
      return session && session.expiresAtMs > nowMs ? copy(student(session.studentId)) : null;
    },
    async deleteStudentSession(idHash) {
      studentSessions.delete(idHash);
    },
    async findTwoFactor(studentId) {
      return copy(twoFactors.get(studentId));
    },
    async useTwoFactorStep(studentId, step) {
      const factor = twoFactors.get(studentId);
      if (!factor || factor.last_step >= step) return false;
      factor.last_step = step;
      return true;
    },
    async replaceRecoveryHashes(studentId, current, next) {
      const factor = twoFactors.get(studentId);
      if (factor?.recovery_hashes.join() !== current.join()) return false;
      factor.recovery_hashes = next;
      return true;
    },
    async savePendingTwoFactor(studentId, secret) {
      if (!twoFactors.get(studentId)?.enabled_at_ms) twoFactors.set(studentId, { secret, enabled_at_ms: null, last_step: 0, recovery_hashes: [] });
    },
    async enableTwoFactor(studentId, { nowMs, step, recoveryHashes }) {
      const factor = twoFactors.get(studentId);
      if (!factor || factor.enabled_at_ms) return false;
      Object.assign(factor, { enabled_at_ms: nowMs, last_step: step, recovery_hashes: recoveryHashes });
      return true;
    },
    async deleteTwoFactor(studentId) {
      twoFactors.delete(studentId);
    },
    async deleteExpiredStudentAccess() {},
  };
}

/** In-memory stand-in for createAuthRepository, with one user. */
export function createMemoryAuth({ username, passwordHash }) {
  const user = { id: 1, username, display_name: username, password_hash: passwordHash, is_active: 1 };
  const sessions = new Map();
  const tickets = new Map();
  return {
    tickets,
    async takeTicket(idHash, nowMs) {
      const ticket = tickets.get(idHash);
      if (!ticket || ticket.expiresAtMs <= nowMs) return null;
      tickets.delete(idHash);
      return user.id;
    },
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
