import { useEffect, useState } from "react";
import { studentApi } from "./studentApi";

/** The content of a course, null while it loads, and the function that updates one of its items. */
export function useCourseContent(courseId) {
  const [content, setContent] = useState(null);

  useEffect(() => {
    let active = true;
    studentApi(`/cursos/${encodeURIComponent(courseId)}/conteudo`).then((data) => {
      if (active) setContent(data);
    });
    return () => {
      active = false;
    };
  }, [courseId]);

  function updateItem(id, changes) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section) => ({ ...section, items: section.items.map((item) => (item.id === id ? { ...item, ...changes } : item)) })),
    }));
  }

  return [content, updateItem];
}
