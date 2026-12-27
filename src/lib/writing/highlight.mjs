import { bundledLanguages, codeToTokensWithThemes } from "shiki";

export const codeKey = (language, code) => language + "\0" + code;

export async function highlightTokens(language, code) {
  if (language === "text" || !Object.hasOwn(bundledLanguages, language)) return null;
  const lines = await codeToTokensWithThemes(code, {
    lang: language,
    themes: { dark: "github-dark", light: "github-light" },
  });
  // Shiki merges theme token boundaries. Retain a plain-text fallback if its
  // result ever differs from the author's exact original code.
  if (lines.map((line) => line.map((token) => token.content).join("")).join("\n") !== code) return null;
  return lines;
}
