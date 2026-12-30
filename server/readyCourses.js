import fs from "node:fs";
import { normalizeText, normalizeTitle } from "./materials.js";
import { normalizeCourse } from "./rules.js";

const DESCRIPTION = "O curso começa no que é um algoritmo e passa por variáveis, decisões, repetições, funções e coleções. Cada lição tem exercícios do fácil ao muito difícil, com respostas, e no fim há um projeto. Não é preciso ter programado antes.";

/**
 * Courses that come with the app. The slug is the folder in server/courses: changing it adds the course again.
 * "additions" came after the course was already in use: each is a subfolder, applied once over what is there.
 */
export const READY_COURSES = [
  {
    slug: "logica-de-programacao",
    name: "Introdução à Lógica de Programação com Python",
    oldName: "Introdução à Lógica de Programação",
    content: `Aprenda a programar do zero, com Python. ${DESCRIPTION}`,
    additions: ["exercicios"],
  },
  {
    slug: "logica-de-programacao-javascript",
    name: "Introdução à Lógica de Programação com JavaScript",
    content: `Aprenda a programar do zero, com JavaScript. ${DESCRIPTION}`,
  },
];

const ANSWERS = "Respostas: ";

/** A file of the course: "# Section" on the first line and "=== Title" before each text, in Markdown. */
export function parseSection(markdown) {
  const [heading, ...parts] = markdown.replace(/\r\n?/g, "\n").split(/^=== (.+)$/m);
  const texts = [];
  for (let index = 0; index < parts.length; index += 2) texts.push(normalizeText({ title: parts[index], text: parts[index + 1] }));
  return { title: normalizeTitle(heading.replace(/^# /, "")), texts };
}

/** The sections of a course, in the order of the file names. */
export function readSections(slug) {
  const folder = new URL(`./courses/${slug}/`, import.meta.url);
  return fs
    .readdirSync(folder)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => parseSection(fs.readFileSync(new URL(name, folder), "utf8")));
}

/** What to add to each lesson: text at its end and, right after it, the page with the answers. */
export function readAdditions(folder) {
  const additions = [];
  for (const { title, text } of readSections(folder).flatMap((section) => section.texts)) {
    if (title.startsWith(ANSWERS)) additions.at(-1).answers = { title, text };
    else additions.push({ title, text });
  }
  return additions;
}

/**
 * Creates the ones that were never added, as self-paced courses with the sign-up closed, and applies the
 * additions that are missing. Returns the lessons that were not found: renamed or removed by the admin.
 */
export async function addReadyCourses(repository) {
  const missing = [];
  for (const { slug, oldName, additions = [], ...course } of READY_COURSES) {
    await repository.insertReadyCourse(slug, normalizeCourse(course, { selfPaced: true }), readSections(slug));
    for (const name of additions) {
      const folder = `${slug}/${name}`;
      missing.push(...(await repository.extendReadyCourse(slug, folder, { oldName, name: course.name, lessons: readAdditions(folder) })));
    }
  }
  return missing;
}
