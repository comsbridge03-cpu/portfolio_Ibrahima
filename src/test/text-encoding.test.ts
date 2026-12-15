import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { TextDecoder } from "node:util";
import { describe, expect, it } from "vitest";

const projectRoot = process.cwd();
const excludedDirectories = new Set([
  ".git",
  ".output",
  ".vercel",
  ".wrangler",
  "build",
  "dist",
  "node_modules",
]);
const textExtensions = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".jsx",
  ".md",
  ".sql",
  ".svg",
  ".toml",
  ".ts",
  ".tsx",
  ".txt",
  ".xml",
  ".yaml",
  ".yml",
]);
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
const c3 = String.fromCodePoint(0x00c3);
const c2 = String.fromCodePoint(0x00c2);
const e2 = String.fromCodePoint(0x00e2);
const replacementCharacter = String.fromCodePoint(0xfffd);
const mojibakePatterns = [
  new RegExp(`${c3}[\\u00a0-\\u00bf\\u20ac]`, "u"),
  new RegExp(`${c3}${String.fromCodePoint(0x0192)}`, "u"),
  new RegExp(`${c2}[\\u0080-\\u00bf]`, "u"),
  new RegExp(`${e2}[\\u0080-\\u009f\\u20ac]`, "u"),
  new RegExp(`${String.fromCodePoint(0x00ef)}[\\u00bb\\u00bf]`, "u"),
  new RegExp(`${String.fromCodePoint(0x00f0)}${String.fromCodePoint(0x0178)}`, "u"),
  new RegExp(replacementCharacter, "u"),
];

function getTextFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      return excludedDirectories.has(entry.name) ? [] : getTextFiles(path);
    }

    if (!entry.isFile() || /^\.env(?:\.|$)/.test(entry.name)) {
      return [];
    }

    return textExtensions.has(extname(entry.name).toLowerCase()) ||
      entry.name === ".editorconfig" ||
      entry.name === ".gitattributes"
      ? [path]
      : [];
  });
}

describe("Text encoding", () => {
  it("keeps project text files in UTF-8 and free of common mojibake", () => {
    const invalidUtf8Files: string[] = [];
    const mojibakeFiles: string[] = [];

    for (const file of getTextFiles(projectRoot)) {
      let text: string;

      try {
        text = utf8Decoder.decode(readFileSync(file));
      } catch {
        invalidUtf8Files.push(relative(projectRoot, file));
        continue;
      }

      if (mojibakePatterns.some((pattern) => pattern.test(text))) {
        mojibakeFiles.push(relative(projectRoot, file));
      }
    }

    expect(invalidUtf8Files).toEqual([]);
    expect(mojibakeFiles).toEqual([]);
  });
});
