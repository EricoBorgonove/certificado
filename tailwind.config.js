import { uiContent } from "@borgonove/ui/tailwind";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}", uiContent],
};
