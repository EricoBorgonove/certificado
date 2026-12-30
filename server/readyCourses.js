import fs from "node:fs";
import { normalizeText, normalizeTitle } from "./materials.js";
import { normalizeCourse } from "./rules.js";

/** Courses that come with the app. The slug is the folder in server/courses: changing it adds the course again. */
export const READY_COURSES = [
  {
    slug: "logica-de-programacao",
    name: "Introdução à Lógica de Programação",
    content:
      "Aprenda a programar do zero, com Python. O curso começa no que é um algoritmo e passa por variáveis, decisões, repetições, funções e coleções, com exemplos, exercícios com respostas e um projeto final. Não é preciso ter programado antes.",
  },
];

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

/** Creates the ones that were never added, as self-paced courses with the sign-up closed. */
export async function addReadyCourses(repository) {
  for (const { slug, ...course } of READY_COURSES) {
    await repository.insertReadyCourse(slug, normalizeCourse(course, { selfPaced: true }), readSections(slug));
  }
}
