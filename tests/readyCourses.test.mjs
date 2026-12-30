import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addReadyCourses, READY_COURSES, readSections } from "../server/readyCourses.js";
import { normalizeCourse } from "../server/rules.js";
import { createMemoryCertificates } from "./memoryRepository.mjs";

const [PYTHON] = READY_COURSES;
const LEVELS = ["1. Fácil", "2. Fácil", "3. Médio", "4. Difícil", "5. Muito difícil"];

/** The course as it was first published, before the exercises. */
async function publishedCourse() {
  const repository = createMemoryCertificates();
  const course = normalizeCourse({ name: PYTHON.oldName, content: "" }, { selfPaced: true });
  await repository.insertReadyCourse(PYTHON.slug, course, readSections(PYTHON.slug));
  const [{ id }] = await repository.listCourses();
  return { repository, id };
}

async function textOf(repository, courseId, title) {
  const item = (await repository.listMaterials(courseId)).find((material) => material.title === title);
  return repository.findText(item.id);
}

describe("cursos prontos", () => {
  test("são criados uma vez, livres e com as inscrições fechadas", async () => {
    const repository = createMemoryCertificates();
    assert.deepEqual(await addReadyCourses(repository), []);
    await addReadyCourses(repository);
    const courses = await repository.listCourses();
    assert.deepEqual(courses.map((course) => course.name), READY_COURSES.map((course) => course.name));
    for (const course of courses) assert.deepEqual([course.self_paced, course.signup_open], [1, 0]);

    await repository.deleteCourse(courses[0].id);
    await addReadyCourses(repository);
    assert.equal((await repository.listCourses()).length, courses.length - 1);
  });

  test("cada lição das aulas tem 5 exercícios, do fácil ao muito difícil, com as respostas na página seguinte", async () => {
    const repository = createMemoryCertificates();
    await addReadyCourses(repository);
    for (const { id, name } of await repository.listCourses()) {
      const materials = await repository.listMaterials(id);
      assert.equal(materials.length, 63, name);
      const classes = (await repository.listSections(id)).filter((section) => section.title.startsWith("Aula "));
      assert.equal(classes.length, 6);
      for (const section of classes) {
        const pages = materials.filter((item) => item.section_id === section.id);
        const lessons = pages.filter((item) => !/^(Respostas|Exercícios)/.test(item.title));
        assert.equal(pages.length, lessons.length * 2 + 2);
        for (const lesson of lessons) {
          const next = pages[pages.indexOf(lesson) + 1];
          assert.equal(next.title, `Respostas: ${lesson.title}`);
          assert.deepEqual((await repository.findText(lesson.id)).match(/^### \d\. .+$/gm).map((line) => line.slice(4)), LEVELS, lesson.title);
          assert.deepEqual((await repository.findText(next.id)).match(/^## \d\. .+$/gm).map((line) => line.slice(3)), LEVELS, next.title);
        }
      }
      for (const item of materials) assert.equal(((await repository.findText(item.id)).match(/^```/gm) ?? []).length % 2, 0, item.title);
    }
  });

  test("os exercícios entram no curso já publicado sem apagar o que o admin mudou", async () => {
    const { repository, id } = await publishedCourse();
    const materials = await repository.listMaterials(id);
    const find = (title) => materials.find((item) => item.title === title);
    await repository.updateMaterial(find("Variáveis").id, { title: "Variáveis", text: "Texto do Érico." });
    await repository.updateMaterial(find("Listas").id, { title: "Listas e mais listas", text: "Outro texto." });
    await repository.updateMaterial(find("Dicionários").id, { hidden: 1 });

    assert.deepEqual(await addReadyCourses(repository), ["Listas"]);
    await addReadyCourses(repository);
    assert.equal((await repository.findCourse(id)).name, PYTHON.name);
    const text = await textOf(repository, id, "Variáveis");
    assert.match(text, /^Texto do Érico\.\n\n## Exercícios\n/);
    assert.equal(text.match(/^## Exercícios$/gm).length, 1);
    assert.equal(await textOf(repository, id, "Listas e mais listas"), "Outro texto.");
    assert.equal((await repository.listMaterials(id)).find((item) => item.title === "Respostas: Dicionários").hidden, 1);
  });

  test("um curso renomeado mantém o nome", async () => {
    const { repository, id } = await publishedCourse();
    await repository.updateCourse(id, { name: "Python do zero" });
    await addReadyCourses(repository);
    assert.equal((await repository.findCourse(id)).name, "Python do zero");
  });
});
