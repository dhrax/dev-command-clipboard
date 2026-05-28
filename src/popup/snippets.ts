import { clearChildren, dom, requiredElement } from "./dom.js";
import {
  filterByCategory,
  filterByTag,
  filterFavoritesOnly,
  getCategories,
  getTags,
  sortSnippets,
  type SortMode
} from "./filters.js";
import { searchSnippets } from "./search.js";
import type { Snippet, SnippetDraft } from "../shared/snippet-types.js";

export interface SnippetCallbacks {
  onCopy(snippet: Snippet): void;
  onEdit(snippet: Snippet): void;
  onDelete(snippet: Snippet): void;
  onToggleFavorite(snippet: Snippet): void;
}

export function renderSnippets(snippets: Snippet[], callbacks: SnippetCallbacks): void {
  const visibleSnippets = getVisibleSnippets(snippets);
  clearChildren(dom.snippetList);
  dom.snippetCount.textContent = `${visibleSnippets.length} ${visibleSnippets.length === 1 ? "snippet" : "snippets"}`;

  if (visibleSnippets.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No snippets match the current search.";
    dom.snippetList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  for (const snippet of visibleSnippets) {
    fragment.append(createSnippetCard(snippet, callbacks));
  }

  dom.snippetList.append(fragment);
}

export function renderQuickFavorites(snippets: Snippet[], showAll: boolean, callbacks: SnippetCallbacks): void {
  const favorites = sortSnippets(
    snippets.filter((snippet) => snippet.favorite),
    "recently-updated"
  );
  const visibleFavorites = showAll ? favorites : favorites.slice(0, 5);

  clearChildren(dom.quickFavoritesList);
  dom.quickFavoritesSection.classList.toggle("hidden", favorites.length === 0);
  dom.toggleFavoritesButton.classList.toggle("hidden", favorites.length <= 5);
  dom.toggleFavoritesButton.textContent = showAll ? "Show fewer favorites" : "Show all favorites";

  for (const snippet of visibleFavorites) {
    const button = document.createElement("button");
    button.className = "quick-favorite-button";
    button.type = "button";
    button.title = snippet.content;
    button.textContent = snippet.title;
    button.addEventListener("click", () => callbacks.onCopy(snippet));
    dom.quickFavoritesList.append(button);
  }
}

export function refreshCategoryFilter(snippets: Snippet[]): void {
  const selected = dom.categoryFilter.value;
  clearChildren(dom.categoryFilter);

  dom.categoryFilter.append(new Option("All categories", "all"));

  for (const category of getCategories(snippets)) {
    dom.categoryFilter.append(new Option(category, category));
  }

  dom.categoryFilter.value = Array.from(dom.categoryFilter.options).some((option) => option.value === selected)
    ? selected
    : "all";
}

export function refreshTagFilter(snippets: Snippet[]): void {
  const selected = dom.tagFilter.value;
  clearChildren(dom.tagFilter);

  dom.tagFilter.append(new Option("All tags", "all"));

  for (const tag of getTags(snippets)) {
    dom.tagFilter.append(new Option(tag, tag));
  }

  dom.tagFilter.value = Array.from(dom.tagFilter.options).some((option) => option.value === selected)
    ? selected
    : "all";
}

export function readSnippetDraft(): SnippetDraft {
  return {
    title: dom.titleInput.value.trim(),
    content: dom.contentInput.value.trim(),
    category: dom.categoryInput.value.trim(),
    tags: dom.tagsInput.value.split(",").map((tag) => tag.trim()).filter(Boolean),
    aliases: dom.aliasesInput.value.split(",").map((alias) => alias.trim()).filter(Boolean),
    description: dom.descriptionInput.value.trim(),
    favorite: dom.favoriteInput.checked
  };
}

export function createSnippet(draft: SnippetDraft): Snippet {
  const timestamp = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    ...draft,
    copyCount: 0,
    lastCopiedAt: "",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function updateSnippet(snippet: Snippet, draft: SnippetDraft): Snippet {
  return {
    ...snippet,
    ...draft,
    updatedAt: new Date().toISOString()
  };
}

function getVisibleSnippets(snippets: Snippet[]): Snippet[] {
  const searched = searchSnippets(snippets, dom.searchInput.value);
  const categoryFiltered = filterByCategory(searched, dom.categoryFilter.value);
  const tagFiltered = filterByTag(categoryFiltered, dom.tagFilter.value);
  const favoriteFiltered = filterFavoritesOnly(tagFiltered, dom.favoritesOnlyToggle.checked);
  return sortSnippets(favoriteFiltered, dom.sortSelect.value as SortMode);
}

function createSnippetCard(snippet: Snippet, callbacks: SnippetCallbacks): HTMLElement {
  const fragment = dom.snippetTemplate.content.cloneNode(true) as DocumentFragment;
  const card = requiredElement<HTMLElement>(".snippet-card", fragment);
  const title = requiredElement<HTMLElement>(".snippet-title", card);
  const category = requiredElement<HTMLElement>(".snippet-category", card);
  const description = requiredElement<HTMLElement>(".snippet-description", card);
  const preview = requiredElement<HTMLElement>(".snippet-preview", card);
  const tags = requiredElement<HTMLElement>(".snippet-tags", card);
  const favoriteButton = requiredElement<HTMLButtonElement>(".favorite-button", card);
  const copyButton = requiredElement<HTMLButtonElement>(".copy-button", card);
  const editButton = requiredElement<HTMLButtonElement>(".edit-button", card);
  const deleteButton = requiredElement<HTMLButtonElement>(".delete-button", card);

  highlightTitle(title, snippet.title, dom.searchInput.value);
  category.textContent = snippet.category;
  description.textContent = snippet.description || "No description";
  preview.textContent = snippet.content;
  favoriteButton.textContent = snippet.favorite ? "On" : "Fav";
  favoriteButton.classList.toggle("active", snippet.favorite);

  for (const tag of snippet.tags.slice(0, 4)) {
    const tagElement = document.createElement("span");
    tagElement.className = "tag";
    tagElement.textContent = tag;
    tags.append(tagElement);
  }

  favoriteButton.addEventListener("click", () => callbacks.onToggleFavorite(snippet));
  copyButton.addEventListener("click", () => callbacks.onCopy(snippet));
  editButton.addEventListener("click", () => callbacks.onEdit(snippet));
  deleteButton.addEventListener("click", () => callbacks.onDelete(snippet));

  return card;
}

function highlightTitle(element: HTMLElement, title: string, query: string): void {
  clearChildren(element);

  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    element.textContent = title;
    return;
  }

  const normalizedTitle = title.toLowerCase();
  let startIndex = 0;
  let matchIndex = normalizedTitle.indexOf(normalizedQuery);

  if (matchIndex === -1) {
    element.textContent = title;
    return;
  }

  while (matchIndex !== -1) {
    element.append(document.createTextNode(title.slice(startIndex, matchIndex)));

    const mark = document.createElement("mark");
    mark.textContent = title.slice(matchIndex, matchIndex + normalizedQuery.length);
    element.append(mark);

    startIndex = matchIndex + normalizedQuery.length;
    matchIndex = normalizedTitle.indexOf(normalizedQuery, startIndex);
  }

  element.append(document.createTextNode(title.slice(startIndex)));
}
