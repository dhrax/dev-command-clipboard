import type { SnippetDraft } from "../shared/snippet-types.js";

export function suggestSnippetFromCommand(command: string): SnippetDraft {
  const content = command.trim();
  const normalized = content.toLowerCase();
  const firstLine = content.split(/\r?\n/)[0]?.trim() ?? content;
  const firstToken = firstLine.split(/\s+/)[0]?.toLowerCase() ?? "";
  const category = detectCategory(normalized, firstToken);
  const tags = detectTags(normalized, category);

  return {
    title: titleFromCommand(firstLine, category),
    content,
    category,
    tags,
    aliases: [],
    description: descriptionFromCategory(category),
    favorite: false
  };
}

function detectCategory(normalized: string, firstToken: string): string {
  if (/\\(begin|end|cite|ref|label)|\\begin\{/.test(normalized)) {
    return "LaTeX";
  }

  if (firstToken === "git") {
    return "Git";
  }

  if (["npm", "yarn", "pnpm"].includes(firstToken)) {
    return "npm / Node";
  }

  if (firstToken === "ng") {
    return "Angular";
  }

  if (firstToken === "mvn" || firstToken === "java") {
    return "Java / Maven";
  }

  if (firstToken === "docker") {
    return "Docker";
  }

  if (firstToken === "curl") {
    return "HTTP / curl";
  }

  if (["powershell", "pwsh", "netstat", "taskkill"].includes(firstToken) || normalized.includes("findstr")) {
    return "Windows / PowerShell";
  }

  if (["grep", "find", "ls", "du"].includes(firstToken)) {
    return "Linux / Bash";
  }

  return "Shell";
}

function detectTags(normalized: string, category: string): string[] {
  const tags = new Set<string>([category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")]);

  for (const [pattern, tag] of [
    ["build", "build"],
    ["test", "test"],
    ["install", "install"],
    ["serve", "serve"],
    ["branch", "branch"],
    ["commit", "commit"],
    ["compose", "compose"],
    ["port", "port"],
    ["profile", "profile"],
    ["json", "json"],
    ["log", "logs"]
  ] as const) {
    if (normalized.includes(pattern)) {
      tags.add(tag);
    }
  }

  return [...tags].filter(Boolean);
}

function titleFromCommand(firstLine: string, category: string): string {
  const compact = firstLine.replace(/\s+/g, " ").trim();
  const words = compact.split(" ").slice(0, 5).join(" ");
  return words ? `${category}: ${words}` : "New command snippet";
}

function descriptionFromCategory(category: string): string {
  return `Suggested ${category} snippet generated from a pasted command.`;
}
