import { defineConfig, globalIgnores } from "eslint/config";
import nextPlugin from "@next/eslint-plugin-next";

/**
 * Lightweight ESTree parser for TypeScript files in src/lib/calculations/ so
 * ESLint's built-in `no-restricted-imports` rule can inspect import declarations
 * without requiring @typescript-eslint/parser (incompatible with TS 7.x peer).
 */
const tsImportsOnlyParser = {
  meta: { name: "ts-imports-only-parser", version: "1.0.0" },
  parseForESLint(code) {
    const lines = code.split(/\r?\n/);
    const body = [];
    const importRegex = /^\s*import\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/gm;
    let match;
    while ((match = importRegex.exec(code)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const before = code.slice(0, start).split(/\r?\n/);
      const startLine = before.length;
      const startCol = before[before.length - 1].length;
      const matchedLines = match[0].split(/\r?\n/);
      const endLine = startLine + matchedLines.length - 1;
      const endCol =
        matchedLines.length === 1
          ? startCol + matchedLines[0].length
          : matchedLines[matchedLines.length - 1].length;

      body.push({
        type: "ImportDeclaration",
        specifiers: [],
        source: {
          type: "Literal",
          value: match[1],
          raw: JSON.stringify(match[1]),
          range: [start, end],
          loc: {
            start: { line: startLine, column: startCol },
            end: { line: endLine, column: endCol },
          },
        },
        range: [start, end],
        loc: {
          start: { line: startLine, column: startCol },
          end: { line: endLine, column: endCol },
        },
      });
    }

    return {
      ast: {
        type: "Program",
        sourceType: "module",
        body,
        comments: [],
        tokens: [],
        range: [0, code.length],
        loc: {
          start: { line: 1, column: 0 },
          end: { line: lines.length, column: lines[lines.length - 1].length },
        },
      },
    };
  },
};

const eslintConfig = defineConfig([
  {
    plugins: { "@next/next": nextPlugin },
    rules: {
      ...nextPlugin.configs["recommended"].rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
    },
  },
  {
    files: ["src/lib/calculations/**/*.ts"],
    languageOptions: {
      parser: tsImportsOnlyParser,
    },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "Berechnungsmodule müssen UI-frei und pur bleiben." },
            { name: "react-dom", message: "Berechnungsmodule müssen UI-frei und pur bleiben." },
            { name: "zustand", message: "Berechnungsmodule dürfen keinen Store importieren." },
          ],
          patterns: [
            { group: ["next/*"], message: "Berechnungsmodule dürfen keine Next.js-UI-Module importieren." },
            { group: ["@/components/*", "../components/*", "../../components/*"], message: "Berechnungsmodule dürfen keine UI-Komponenten importieren." },
            { group: ["@/store/*", "../store/*", "../../store/*"], message: "Berechnungsmodule dürfen keinen Store importieren." },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
