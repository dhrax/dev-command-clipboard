import type { Snippet } from "../shared/snippet-types.js";

export function exportSnippets(snippets: Snippet[]): void {
  const json = JSON.stringify(snippets, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `dev-command-clipboard-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function importSnippets(file: File): Promise<unknown> {
  const text = await file.text();

  try {
    return JSON.parse(text) as Snippet[];
  } catch {
    throw new Error("Import file must be valid JSON.");
  }
}
