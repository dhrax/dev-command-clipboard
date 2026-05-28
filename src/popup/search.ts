import type { Snippet } from "../shared/snippet-types.js";

export function searchSnippets(snippets: Snippet[], query: string): Snippet[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return snippets;
  }

  return snippets.filter((snippet) => {
    const searchable = [
      snippet.title,
      snippet.content,
      snippet.category,
      snippet.description,
      ...snippet.tags,
      ...snippet.aliases
    ]
      .join(" ")
      .toLowerCase();

    return searchable.includes(normalizedQuery);
  });
}
