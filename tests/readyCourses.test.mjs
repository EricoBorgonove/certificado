import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addReadyCourses, READY_COURSES } from "../server/readyCourses.js";
import { createMemoryCertificates } from "./memoryRepository.mjs";

describe("cursos prontos", () => {
  test("são criados uma vez, livres e com as inscrições fechadas", async () => {
    const repository = createMemoryCertificates();
    await addReadyCourses(repository);
    await addReadyCourses(repository);
    const courses = await repository.listCourses();
    assert.deepEqual(courses.map((course) => course.name), READY_COURSES.map((course) => course.name));
    for (const course of courses) assert.deepEqual([course.self_paced, course.signup_open], [1, 0]);

    await repository.deleteCourse(courses[0].id);
    await addReadyCourses(repository);
    assert.equal((await repository.listCourses()).length, courses.length - 1);
  });

  test("lógica de programação vai do algoritmo às coleções, com todos os textos", async () => {
    const repository = createMemoryCertificates();
    await addReadyCourses(repository);
    const [{ id }] = await repository.listCourses();
    const sections = await repository.listSections(id);
    assert.equal(sections.length, 8);
    assert.match(sections[1].title, /algoritmo/);
    assert.match(sections[6].title, /Coleções/);
    const materials = await repository.listMaterials(id);
    assert.equal(materials.length, 40);
    for (const section of sections) assert.ok(materials.some((item) => item.section_id === section.id));
    for (const item of materials) assert.equal(((await repository.findText(item.id)).match(/^```/gm) ?? []).length % 2, 0, item.title);
  });
});
