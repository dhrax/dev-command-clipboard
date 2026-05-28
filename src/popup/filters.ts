import type { Snippet } from "../shared/snippet-types.js";

export type SortMode =
  | "favorites-first"
  | "most-copied"
  | "recently-copied"
  | "newest-first"
  | "recently-updated"
  | "alphabetical";

export function filterByCategory(snippets: Snippet[], category: string): Snippet[] {
  if (category === "all") {
    return snippets;
  }

  return snippets.filter((snippet) => snippet.category === category);
}

export function filterByTag(snippets: Snippet[], tag: string): Snippet[] {
  if (tag === "all") {
    return snippets;
  }

  return snippets.filter((snippet) => snippet.tags.includes(tag));
}

export function filterFavoritesOnly(snippets: Snippet[], favoritesOnly: boolean): Snippet[] {
  if (!favoritesOnly) {
    return snippets;
  }

  return snippets.filter((snippet) => snippet.favorite);
}

export function getCategories(snippets: Snippet[]): string[] {
  return [...new Set(snippets.map((snippet) => snippet.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

export function getTags(snippets: Snippet[]): string[] {
  return [...new Set(snippets.flatMap((snippet) => snippet.tags).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

export function sortSnippets(snippets: Snippet[], sortMode: SortMode): Snippet[] {
  if (sortMode === "most-copied") {
    return [...snippets].sort((a, b) => b.copyCount - a.copyCount || a.title.localeCompare(b.title));
  }

  if (sortMode === "recently-copied") {
    return [...snippets].sort((a, b) => b.lastCopiedAt.localeCompare(a.lastCopiedAt));
  }

  if (sortMode === "newest-first") {
    return [...snippets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  if (sortMode === "recently-updated") {
    return [...snippets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  if (sortMode === "alphabetical") {
    return [...snippets].sort((a, b) => a.title.localeCompare(b.title));
  }

  return [...snippets].sort((a, b) => {
    if (a.favorite !== b.favorite) {
      return a.favorite ? -1 : 1;
    }

    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
