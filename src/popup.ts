import { clearChildren, dom } from "./popup/dom.js";
import { suggestSnippetFromCommand } from "./popup/command-suggestions.js";
import { exportSnippets, importSnippets } from "./popup/import-export.js";
import { closeEditor, openEditor } from "./popup/navigation.js";
import { fillPlaceholders, getPlaceholders } from "./popup/placeholders.js";
import { detectSecretWarnings } from "./shared/secret-detection.js";
import {
  createSnippet,
  readSnippetDraft,
  refreshCategoryFilter,
  refreshTagFilter,
  renderQuickFavorites,
  renderSnippets,
  updateSnippet
} from "./popup/snippets.js";
import { sortSnippets } from "./popup/filters.js";
import { searchSnippets } from "./popup/search.js";
import {
  addCopyHistoryItem,
  clearCopyHistory,
  ensureDefaultSnippets,
  loadCheatsheets,
  loadCollections,
  loadCopyHistory,
  loadEnvironmentProfiles,
  loadSnippets,
  mergeImportedSnippets,
  resetToDefaultSnippets,
  saveCollections,
  saveEnvironmentProfiles,
  saveSnippets
} from "./shared/storage.js";
import type { Cheatsheet, CheatsheetItem, CopyHistoryItem, EnvironmentProfile, Snippet, SnippetCollection } from "./shared/snippet-types.js";

let snippets: Snippet[] = [];
let collections: SnippetCollection[] = [];
let copyHistory: CopyHistoryItem[] = [];
let cheatsheets: Cheatsheet[] = [];
let environmentProfiles: EnvironmentProfile[] = [];
let activeProfileId = "";
let statusTimer: number | undefined;
let pendingPlaceholderSnippet: Snippet | null = null;
let showAllFavorites = false;
let paletteResults: Snippet[] = [];
let paletteSelectedIndex = 0;
let activeView: "main" | "collections" | "history" | "profiles" | "cheatsheets" = "main";
let selectedCollectionId = "";
let selectedCheatsheetId = "";
let isCreatingCollection = false;
let isCreatingProfile = false;

async function init(): Promise<void> {
  snippets = await loadSnippets();
  collections = await loadCollections(snippets);
  copyHistory = await loadCopyHistory();
  cheatsheets = await loadCheatsheets();
  const profileState = await loadEnvironmentProfiles();
  environmentProfiles = profileState.profiles;
  activeProfileId = profileState.activeProfileId;
  bindEvents();
  render();
}

function bindEvents(): void {
  dom.newSnippetButton.addEventListener("click", () => openEditor());
  dom.createFromCommandButton.addEventListener("click", openCommandHelper);
  dom.mainViewButton.addEventListener("click", () => setActiveView("main"));
  dom.collectionsViewButton.addEventListener("click", () => setActiveView("collections"));
  dom.historyViewButton.addEventListener("click", () => setActiveView("history"));
  dom.profilesViewButton.addEventListener("click", () => setActiveView("profiles"));
  dom.cheatsheetsViewButton.addEventListener("click", () => setActiveView("cheatsheets"));
  dom.paletteInput.addEventListener("input", handlePaletteInput);
  dom.paletteInput.addEventListener("keydown", handlePaletteKeydown);
  dom.paletteResults.addEventListener("mousedown", handlePaletteMouseDown);
  dom.cancelEditButton.addEventListener("click", closeEditor);
  dom.cancelEditFooterButton.addEventListener("click", closeEditor);
  dom.searchInput.addEventListener("input", render);
  dom.categoryFilter.addEventListener("change", render);
  dom.tagFilter.addEventListener("change", render);
  dom.sortSelect.addEventListener("change", render);
  dom.favoritesOnlyToggle.addEventListener("change", render);
  dom.exportButton.addEventListener("click", handleExport);
  dom.importInput.addEventListener("change", handleImport);
  dom.toggleFavoritesButton.addEventListener("click", toggleQuickFavorites);
  dom.restoreDefaultsButton.addEventListener("click", handleRestoreDefaults);
  dom.resetDefaultsButton.addEventListener("click", showResetConfirmation);
  dom.cancelResetButton.addEventListener("click", hideResetConfirmation);
  dom.confirmResetButton.addEventListener("click", handleResetDefaults);
  dom.snippetForm.addEventListener("submit", handleSubmit);
  dom.deleteFromFormButton.addEventListener("click", handleDeleteFromForm);
  dom.placeholderForm.addEventListener("submit", handlePlaceholderSubmit);
  dom.copyRawButton.addEventListener("click", handleCopyRaw);
  dom.cancelPlaceholderButton.addEventListener("click", closePlaceholderPanel);
  dom.cancelPlaceholderFooterButton.addEventListener("click", closePlaceholderPanel);
  dom.collectionSelect.addEventListener("change", handleCollectionSelect);
  dom.newCollectionButton.addEventListener("click", startNewCollection);
  dom.deleteCollectionButton.addEventListener("click", handleDeleteCollection);
  dom.collectionForm.addEventListener("submit", handleCollectionSubmit);
  dom.collectionMembershipList.addEventListener("change", handleCollectionMembershipChange);
  dom.clearHistoryButton.addEventListener("click", handleClearHistory);
  dom.activeProfileSelect.addEventListener("change", handleActiveProfileChange);
  dom.newProfileButton.addEventListener("click", startNewProfile);
  dom.deleteProfileButton.addEventListener("click", handleDeleteProfile);
  dom.profileForm.addEventListener("submit", handleProfileSubmit);
  dom.cheatsheetSelect.addEventListener("change", handleCheatsheetSelect);
  dom.commandHelperForm.addEventListener("submit", handleCommandHelperSubmit);
  dom.cancelCommandHelperButton.addEventListener("click", closeCommandHelper);
  dom.cancelCommandHelperFooterButton.addEventListener("click", closeCommandHelper);
  dom.titleInput.addEventListener("input", renderSecretWarning);
  dom.contentInput.addEventListener("input", renderSecretWarning);
  dom.descriptionInput.addEventListener("input", renderSecretWarning);
}

function render(): void {
  renderViews();
  refreshCategoryFilter(snippets);
  refreshTagFilter(snippets);
  const callbacks = {
    onCopy: copySnippet,
    onEdit: openEditor,
    onDelete: deleteSnippet,
    onToggleFavorite: toggleFavorite
  };
  renderQuickFavorites(snippets, showAllFavorites, callbacks);
  renderStats();
  renderRecentHistory();
  renderSnippets(snippets, callbacks);
  renderPaletteResults();
  renderCollections();
  renderHistory();
  renderProfiles();
  renderCheatsheets();
  renderSecretWarning();
}

function setActiveView(view: "main" | "collections" | "history" | "profiles" | "cheatsheets"): void {
  activeView = view;
  render();
}

function renderViews(): void {
  dom.mainView.classList.toggle("hidden", activeView !== "main");
  dom.collectionsView.classList.toggle("hidden", activeView !== "collections");
  dom.historyView.classList.toggle("hidden", activeView !== "history");
  dom.profilesView.classList.toggle("hidden", activeView !== "profiles");
  dom.cheatsheetsView.classList.toggle("hidden", activeView !== "cheatsheets");
  dom.mainViewButton.classList.toggle("active", activeView === "main");
  dom.collectionsViewButton.classList.toggle("active", activeView === "collections");
  dom.historyViewButton.classList.toggle("active", activeView === "history");
  dom.profilesViewButton.classList.toggle("active", activeView === "profiles");
  dom.cheatsheetsViewButton.classList.toggle("active", activeView === "cheatsheets");
}

function toggleQuickFavorites(): void {
  showAllFavorites = !showAllFavorites;
  render();
}

async function handleSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const draft = readSnippetDraft();
  const currentId = dom.snippetId.value;

  if (!draft.title || !draft.content || !draft.category) {
    showStatus("Title, category and content are required.", true);
    return;
  }

  const warnings = detectSecretWarnings([draft.title, draft.description, draft.content].join("\n"));
  const warningSuffix = warnings.length > 0 ? " Security warning: possible secret-like content detected." : "";

  snippets = currentId
    ? snippets.map((snippet) => (snippet.id === currentId ? updateSnippet(snippet, draft) : snippet))
    : [createSnippet(draft), ...snippets];

  await persistAndRender();
  closeEditor();
  showStatus(`${currentId ? "Snippet updated." : "Snippet created."}${warningSuffix}`, warnings.length > 0);
}

async function handleDeleteFromForm(): Promise<void> {
  const currentId = dom.snippetId.value;

  if (!currentId) {
    return;
  }

  const snippet = snippets.find((item) => item.id === currentId);
  if (snippet) {
    await deleteSnippet(snippet);
  }

  closeEditor();
}

async function handleImport(): Promise<void> {
  const file = dom.importInput.files?.[0];

  if (!file) {
    return;
  }

  try {
    const imported = await importSnippets(file);
    const importWarnings = detectSecretWarnings(JSON.stringify(imported));
    const result = await mergeImportedSnippets(imported);
    snippets = result.snippets;
    closeEditor();
    render();
    showStatus(
      `${result.importedCount} snippets imported, ${result.skippedCount} skipped${
        result.renamedCount > 0 ? `, ${result.renamedCount} IDs renamed` : ""
      }.${importWarnings.length > 0 ? " Security warning: imported data may contain secret-like content." : ""}`,
      importWarnings.length > 0
    );
  } catch (error) {
    showStatus(error instanceof Error ? error.message : "Import failed.", true);
  } finally {
    dom.importInput.value = "";
  }
}

function handleExport(): void {
  try {
    exportSnippets(snippets);
    showStatus(`${snippets.length} snippets exported.`);
  } catch (error) {
    showStatus(error instanceof Error ? error.message : "Export failed.", true);
  }
}

async function handleRestoreDefaults(): Promise<void> {
  try {
    const result = await ensureDefaultSnippets();
    snippets = result.snippets;
    collections = await loadCollections(snippets);
    render();
    showStatus(`${result.addedCount} default ${result.addedCount === 1 ? "snippet" : "snippets"} restored.`);
  } catch (error) {
    showStatus(error instanceof Error ? error.message : "Could not restore default snippets.", true);
  }
}

function showResetConfirmation(): void {
  dom.resetConfirmPanel.classList.remove("hidden");
}

function hideResetConfirmation(): void {
  dom.resetConfirmPanel.classList.add("hidden");
}

async function handleResetDefaults(): Promise<void> {
  try {
    snippets = await resetToDefaultSnippets();
    collections = await loadCollections(snippets);
    closeEditor();
    closePlaceholderPanel();
    hideResetConfirmation();
    render();
    showStatus(`${snippets.length} default snippets restored.`);
  } catch (error) {
    showStatus(error instanceof Error ? error.message : "Could not reset snippets.", true);
  }
}

async function copySnippet(snippet: Snippet): Promise<void> {
  const placeholders = getPlaceholders(snippet.content);

  if (placeholders.length > 0) {
    openPlaceholderPanel(snippet, placeholders);
    return;
  }

  await copyText(snippet.content, snippet);
}

function handlePaletteInput(): void {
  paletteSelectedIndex = 0;
  renderPaletteResults();
}

function handlePaletteKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    dom.paletteInput.value = "";
    paletteSelectedIndex = 0;
    renderPaletteResults();
    return;
  }

  if (paletteResults.length === 0) {
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    paletteSelectedIndex = Math.min(paletteSelectedIndex + 1, paletteResults.length - 1);
    renderPaletteResults();
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    paletteSelectedIndex = Math.max(paletteSelectedIndex - 1, 0);
    renderPaletteResults();
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    const snippet = paletteResults[paletteSelectedIndex];
    if (snippet) {
      void copySnippet(snippet);
    }
  }
}

function handlePaletteMouseDown(event: MouseEvent): void {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-snippet-id]");
  if (!button) {
    return;
  }

  const snippet = snippets.find((item) => item.id === button.dataset.snippetId);
  if (snippet) {
    void copySnippet(snippet);
  }
}

function renderPaletteResults(): void {
  const query = dom.paletteInput.value.trim();
  clearChildren(dom.paletteResults);

  if (!query) {
    paletteResults = [];
    paletteSelectedIndex = 0;
    dom.paletteResults.classList.add("hidden");
    return;
  }

  paletteResults = sortSnippets(searchSnippets(snippets, query), "favorites-first").slice(0, 6);
  paletteSelectedIndex = Math.min(paletteSelectedIndex, Math.max(paletteResults.length - 1, 0));
  dom.paletteResults.classList.toggle("hidden", paletteResults.length === 0);

  for (const [index, snippet] of paletteResults.entries()) {
    const button = document.createElement("button");
    button.className = "palette-result";
    button.classList.toggle("active", index === paletteSelectedIndex);
    button.type = "button";
    button.dataset.snippetId = snippet.id;
    button.innerHTML = `<span>${escapeHtml(snippet.title)}</span><small>${escapeHtml(snippet.category)}</small>`;
    dom.paletteResults.append(button);
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    };

    return entities[character] ?? character;
  });
}

async function copyText(content: string, snippet?: Snippet): Promise<void> {
  try {
    await navigator.clipboard.writeText(content);
    if (snippet) {
      const copiedAt = new Date().toISOString();
      snippets = snippets.map((item) =>
        item.id === snippet.id
          ? { ...item, copyCount: item.copyCount + 1, lastCopiedAt: copiedAt, updatedAt: item.updatedAt }
          : item
      );
      await saveSnippets(snippets);
      copyHistory = await addCopyHistoryItem({
        snippetId: snippet.id,
        snippetTitle: snippet.title,
        copiedContent: content
      });
      render();
    }
    showStatus("Copied to clipboard.");
  } catch {
    showStatus("Clipboard copy failed.", true);
  }
}

function openPlaceholderPanel(snippet: Snippet, placeholders: string[]): void {
  pendingPlaceholderSnippet = snippet;
  const activeProfile = getActiveProfile();
  dom.placeholderSnippetTitle.textContent = snippet.title;
  clearChildren(dom.placeholderFields);

  for (const placeholder of placeholders) {
    const label = document.createElement("label");
    label.textContent = placeholder;

    const input = document.createElement("input");
    input.type = "text";
    input.name = placeholder;
    input.placeholder = `Value for ${placeholder}`;
    input.value = activeProfile?.variables[placeholder] ?? "";
    input.autocomplete = "off";

    label.append(input);
    dom.placeholderFields.append(label);
  }

  dom.placeholderPanel.classList.remove("hidden");
  dom.placeholderFields.querySelector<HTMLInputElement>("input")?.focus();
}

function closePlaceholderPanel(): void {
  pendingPlaceholderSnippet = null;
  dom.placeholderPanel.classList.add("hidden");
  dom.placeholderForm.reset();
  clearChildren(dom.placeholderFields);
}

async function handlePlaceholderSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  if (!pendingPlaceholderSnippet) {
    return;
  }

  const values: Record<string, string> = {};

  for (const input of Array.from(dom.placeholderFields.querySelectorAll<HTMLInputElement>("input"))) {
    values[input.name] = input.value;
  }

  await copyText(fillPlaceholders(pendingPlaceholderSnippet.content, values), pendingPlaceholderSnippet);
  closePlaceholderPanel();
}

async function handleCopyRaw(): Promise<void> {
  if (!pendingPlaceholderSnippet) {
    return;
  }

  await copyText(pendingPlaceholderSnippet.content, pendingPlaceholderSnippet);
  closePlaceholderPanel();
}

function renderStats(): void {
  const categories = new Set(snippets.map((snippet) => snippet.category).filter(Boolean));
  const favorites = snippets.filter((snippet) => snippet.favorite).length;
  const today = new Date().toISOString().slice(0, 10);
  const copiedToday = copyHistory.filter((item) => item.copiedAt.startsWith(today)).length;
  const mostCopied = [...snippets].sort((a, b) => b.copyCount - a.copyCount)[0];

  dom.totalSnippetsStat.textContent = String(snippets.length);
  dom.totalCategoriesStat.textContent = String(categories.size);
  dom.favoriteSnippetsStat.textContent = String(favorites);
  dom.copiedTodayStat.textContent = String(copiedToday);
  dom.mostCopiedSnippetStat.textContent = mostCopied && mostCopied.copyCount > 0 ? mostCopied.title : "None";
  dom.mostCopiedSnippetStat.title = mostCopied && mostCopied.copyCount > 0 ? `${mostCopied.title} (${mostCopied.copyCount})` : "None";
}

function openCommandHelper(): void {
  dom.commandHelperPanel.classList.remove("hidden");
  dom.commandHelperInput.value = "";
  dom.commandHelperInput.focus();
}

function closeCommandHelper(): void {
  dom.commandHelperPanel.classList.add("hidden");
  dom.commandHelperForm.reset();
}

function handleCommandHelperSubmit(event: SubmitEvent): void {
  event.preventDefault();
  const command = dom.commandHelperInput.value.trim();

  if (!command) {
    showStatus("Paste a command first.", true);
    return;
  }

  const suggestion = suggestSnippetFromCommand(command);
  closeCommandHelper();
  openEditor();
  dom.titleInput.value = suggestion.title;
  dom.contentInput.value = suggestion.content;
  dom.categoryInput.value = suggestion.category;
  dom.tagsInput.value = suggestion.tags.join(", ");
  dom.aliasesInput.value = suggestion.aliases.join(", ");
  dom.descriptionInput.value = suggestion.description;
  dom.favoriteInput.checked = suggestion.favorite;
  renderSecretWarning();
  showStatus("Suggested snippet fields ready to edit.");
}

function renderRecentHistory(): void {
  clearChildren(dom.recentHistoryList);
  const recentItems = copyHistory.slice(0, 5);
  dom.recentHistorySection.classList.toggle("hidden", recentItems.length === 0);

  for (const item of recentItems) {
    const button = document.createElement("button");
    button.className = "quick-favorite-button";
    button.type = "button";
    button.title = item.copiedContent;
    button.textContent = item.snippetTitle;
    button.addEventListener("click", () => {
      void copyHistoryItem(item);
    });
    dom.recentHistoryList.append(button);
  }
}

function renderHistory(): void {
  clearChildren(dom.historyList);

  if (copyHistory.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No copied snippets yet.";
    dom.historyList.append(empty);
    return;
  }

  for (const item of copyHistory) {
    const article = document.createElement("article");
    article.className = "history-item";

    const details = document.createElement("div");
    details.className = "history-details";

    const title = document.createElement("h2");
    title.textContent = item.snippetTitle;

    const copiedAt = document.createElement("p");
    copiedAt.textContent = new Date(item.copiedAt).toLocaleString();

    const preview = document.createElement("pre");
    preview.textContent = item.copiedContent;

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", () => {
      void copyHistoryItem(item);
    });

    details.append(title, copiedAt, preview);
    article.append(details, copyButton);
    dom.historyList.append(article);
  }
}

async function copyHistoryItem(item: CopyHistoryItem): Promise<void> {
  const snippet = snippets.find((entry) => entry.id === item.snippetId);
  await copyText(item.copiedContent, snippet);
}

async function handleClearHistory(): Promise<void> {
  await clearCopyHistory();
  copyHistory = [];
  renderRecentHistory();
  renderHistory();
  showStatus("Copy history cleared.");
}

function renderCollections(): void {
  const selectedCollection = getSelectedCollection();
  renderCollectionSelect(selectedCollection?.id ?? "");
  renderCollectionForm(selectedCollection);
  renderCollectionSnippetList(selectedCollection);
  renderCollectionMembership(selectedCollection);
}

function getSelectedCollection(): SnippetCollection | undefined {
  if (isCreatingCollection) {
    return undefined;
  }

  if (!selectedCollectionId && collections.length > 0) {
    selectedCollectionId = collections[0]?.id ?? "";
  }

  return collections.find((collection) => collection.id === selectedCollectionId) ?? collections[0];
}

function renderCollectionSelect(selectedId: string): void {
  clearChildren(dom.collectionSelect);

  for (const collection of collections) {
    dom.collectionSelect.append(new Option(collection.name, collection.id));
  }

  dom.collectionSelect.value = selectedId;
}

function renderCollectionForm(collection: SnippetCollection | undefined): void {
  dom.collectionId.value = collection?.id ?? "";
  dom.collectionNameInput.value = collection?.name ?? "";
  dom.collectionDescriptionInput.value = collection?.description ?? "";
  dom.deleteCollectionButton.disabled = !collection;
}

function renderCollectionSnippetList(collection: SnippetCollection | undefined): void {
  clearChildren(dom.collectionSnippetList);

  const collectionSnippets = collection
    ? collection.snippetIds.map((id) => snippets.find((snippet) => snippet.id === id)).filter((snippet): snippet is Snippet => Boolean(snippet))
    : [];

  if (collectionSnippets.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No snippets in this collection.";
    dom.collectionSnippetList.append(empty);
    return;
  }

  for (const snippet of collectionSnippets) {
    const row = document.createElement("article");
    row.className = "compact-snippet-row";

    const title = document.createElement("span");
    title.textContent = snippet.title;

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", () => {
      void copySnippet(snippet);
    });

    row.append(title, copyButton);
    dom.collectionSnippetList.append(row);
  }
}

function renderCollectionMembership(collection: SnippetCollection | undefined, allowSelection = Boolean(collection)): void {
  clearChildren(dom.collectionMembershipList);
  const selectedSnippetIds = new Set(collection?.snippetIds ?? []);

  for (const snippet of snippets) {
    const label = document.createElement("label");
    label.className = "membership-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = snippet.id;
    checkbox.checked = selectedSnippetIds.has(snippet.id);
    checkbox.disabled = !allowSelection;

    const text = document.createElement("span");
    text.textContent = snippet.title;

    label.append(checkbox, text);
    dom.collectionMembershipList.append(label);
  }
}

function handleCollectionSelect(): void {
  isCreatingCollection = false;
  selectedCollectionId = dom.collectionSelect.value;
  render();
}

function startNewCollection(): void {
  isCreatingCollection = true;
  selectedCollectionId = "";
  dom.collectionSelect.value = "";
  dom.collectionId.value = "";
  dom.collectionNameInput.value = "";
  dom.collectionDescriptionInput.value = "";
  renderCollectionSnippetList(undefined);
  renderCollectionMembership(undefined, true);
  dom.collectionNameInput.focus();
}

async function handleCollectionSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const name = dom.collectionNameInput.value.trim();
  if (!name) {
    showStatus("Collection name is required.", true);
    return;
  }

  const timestamp = new Date().toISOString();
  const snippetIds = readSelectedCollectionSnippetIds();
  const existingId = dom.collectionId.value;

  if (existingId) {
    isCreatingCollection = false;
    collections = collections.map((collection) =>
      collection.id === existingId
        ? {
            ...collection,
            name,
            description: dom.collectionDescriptionInput.value.trim(),
            snippetIds,
            updatedAt: timestamp
          }
        : collection
    );
    selectedCollectionId = existingId;
  } else {
    const collection: SnippetCollection = {
      id: crypto.randomUUID(),
      name,
      description: dom.collectionDescriptionInput.value.trim(),
      snippetIds,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    collections = [...collections, collection];
    selectedCollectionId = collection.id;
    isCreatingCollection = false;
  }

  await saveCollections(collections);
  render();
  showStatus("Collection saved.");
}

async function handleDeleteCollection(): Promise<void> {
  const collection = getSelectedCollection();
  if (!collection) {
    return;
  }

  collections = collections.filter((item) => item.id !== collection.id);
  selectedCollectionId = collections[0]?.id ?? "";
  isCreatingCollection = false;
  await saveCollections(collections);
  render();
  showStatus("Collection deleted.");
}

async function handleCollectionMembershipChange(): Promise<void> {
  const collection = getSelectedCollection();
  if (!collection) {
    return;
  }

  const timestamp = new Date().toISOString();
  const snippetIds = readSelectedCollectionSnippetIds();
  collections = collections.map((item) =>
    item.id === collection.id ? { ...item, snippetIds, updatedAt: timestamp } : item
  );
  await saveCollections(collections);
  render();
}

function readSelectedCollectionSnippetIds(): string[] {
  return Array.from(dom.collectionMembershipList.querySelectorAll<HTMLInputElement>("input:checked")).map(
    (input) => input.value
  );
}

function renderProfiles(): void {
  const selectedProfile = getSelectedProfile();
  renderProfileSelect(selectedProfile?.id ?? "");
  renderProfileForm(selectedProfile);
}

function getActiveProfile(): EnvironmentProfile | undefined {
  return environmentProfiles.find((profile) => profile.id === activeProfileId);
}

function getSelectedProfile(): EnvironmentProfile | undefined {
  if (isCreatingProfile) {
    return undefined;
  }

  if (!activeProfileId && environmentProfiles.length > 0) {
    activeProfileId = environmentProfiles[0]?.id ?? "";
  }

  return getActiveProfile() ?? environmentProfiles[0];
}

function renderProfileSelect(selectedId: string): void {
  clearChildren(dom.activeProfileSelect);

  for (const profile of environmentProfiles) {
    dom.activeProfileSelect.append(new Option(profile.name, profile.id));
  }

  dom.activeProfileSelect.value = selectedId;
}

function renderProfileForm(profile: EnvironmentProfile | undefined): void {
  dom.profileId.value = profile?.id ?? "";
  dom.profileNameInput.value = profile?.name ?? "";
  dom.profileVariablesInput.value = profile ? variablesToText(profile.variables) : "";
  dom.deleteProfileButton.disabled = !profile;
}

async function handleActiveProfileChange(): Promise<void> {
  isCreatingProfile = false;
  activeProfileId = dom.activeProfileSelect.value;
  await persistProfiles();
  render();
}

function startNewProfile(): void {
  isCreatingProfile = true;
  dom.profileId.value = "";
  dom.profileNameInput.value = "";
  dom.profileVariablesInput.value = "";
  dom.profileNameInput.focus();
}

async function handleProfileSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const name = dom.profileNameInput.value.trim();
  if (!name) {
    showStatus("Profile name is required.", true);
    return;
  }

  const timestamp = new Date().toISOString();
  const variables = parseVariables(dom.profileVariablesInput.value);
  const existingId = dom.profileId.value;

  if (existingId) {
    environmentProfiles = environmentProfiles.map((profile) =>
      profile.id === existingId ? { ...profile, name, variables, updatedAt: timestamp } : profile
    );
    activeProfileId = existingId;
  } else {
    const profile: EnvironmentProfile = {
      id: crypto.randomUUID(),
      name,
      variables,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    environmentProfiles = [...environmentProfiles, profile];
    activeProfileId = profile.id;
  }

  isCreatingProfile = false;
  await persistProfiles();
  render();
  showStatus("Environment profile saved.");
}

async function handleDeleteProfile(): Promise<void> {
  const profile = getSelectedProfile();
  if (!profile) {
    return;
  }

  environmentProfiles = environmentProfiles.filter((item) => item.id !== profile.id);
  activeProfileId = environmentProfiles[0]?.id ?? "";
  isCreatingProfile = false;
  await persistProfiles();
  render();
  showStatus("Environment profile deleted.");
}

async function persistProfiles(): Promise<void> {
  const state = await saveEnvironmentProfiles(environmentProfiles, activeProfileId);
  environmentProfiles = state.profiles;
  activeProfileId = state.activeProfileId;
}

function parseVariables(value: string): Record<string, string> {
  const variables: Record<string, string> = {};

  for (const line of value.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const variableValue = trimmed.slice(separatorIndex + 1).trim();
    if (key) {
      variables[key] = variableValue;
    }
  }

  return variables;
}

function variablesToText(variables: Record<string, string>): string {
  return Object.entries(variables)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
}

function renderSecretWarning(): void {
  const warnings = detectSecretWarnings([dom.titleInput.value, dom.descriptionInput.value, dom.contentInput.value].join("\n"));
  dom.secretWarningPanel.classList.toggle("hidden", warnings.length === 0);
  dom.secretWarningPanel.textContent =
    warnings.length === 0
      ? ""
      : `Security warning: possible secret-like content detected (${warnings.map((warning) => warning.pattern).join(", ")}).`;
}

function renderCheatsheets(): void {
  const selectedCheatsheet = getSelectedCheatsheet();
  renderCheatsheetSelect(selectedCheatsheet?.id ?? "");
  renderCheatsheetContent(selectedCheatsheet);
}

function getSelectedCheatsheet(): Cheatsheet | undefined {
  if (!selectedCheatsheetId && cheatsheets.length > 0) {
    selectedCheatsheetId = cheatsheets[0]?.id ?? "";
  }

  return cheatsheets.find((cheatsheet) => cheatsheet.id === selectedCheatsheetId) ?? cheatsheets[0];
}

function renderCheatsheetSelect(selectedId: string): void {
  clearChildren(dom.cheatsheetSelect);

  for (const cheatsheet of cheatsheets) {
    dom.cheatsheetSelect.append(new Option(cheatsheet.title, cheatsheet.id));
  }

  dom.cheatsheetSelect.value = selectedId;
}

function renderCheatsheetContent(cheatsheet: Cheatsheet | undefined): void {
  clearChildren(dom.cheatsheetContent);

  if (!cheatsheet) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No cheatsheets available.";
    dom.cheatsheetContent.append(empty);
    return;
  }

  for (const section of cheatsheet.sections) {
    const sectionElement = document.createElement("section");
    sectionElement.className = "cheatsheet-section";

    const heading = document.createElement("h2");
    heading.textContent = section.title;
    sectionElement.append(heading);

    for (const item of section.items) {
      sectionElement.append(createCheatsheetItem(item));
    }

    dom.cheatsheetContent.append(sectionElement);
  }
}

function createCheatsheetItem(item: CheatsheetItem): HTMLElement {
  const article = document.createElement("article");
  article.className = "cheatsheet-item";

  const details = document.createElement("div");

  const label = document.createElement("strong");
  label.textContent = item.label;

  const description = document.createElement("p");
  description.textContent = item.description;

  const content = document.createElement("pre");
  content.textContent = item.content;

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.textContent = "Copy";
  copyButton.addEventListener("click", () => {
    void copyCheatsheetItem(item);
  });

  details.append(label, description, content);
  article.append(details, copyButton);
  return article;
}

async function copyCheatsheetItem(item: CheatsheetItem): Promise<void> {
  try {
    await navigator.clipboard.writeText(item.content);
    showStatus("Cheatsheet item copied.");
  } catch {
    showStatus("Clipboard copy failed.", true);
  }
}

function handleCheatsheetSelect(): void {
  selectedCheatsheetId = dom.cheatsheetSelect.value;
  renderCheatsheets();
}

async function deleteSnippet(snippet: Snippet): Promise<void> {
  snippets = snippets.filter((item) => item.id !== snippet.id);
  collections = collections.map((collection) => ({
    ...collection,
    snippetIds: collection.snippetIds.filter((id) => id !== snippet.id),
    updatedAt: new Date().toISOString()
  }));
  await saveCollections(collections);
  await persistAndRender();
  showStatus("Snippet deleted.");
}

async function toggleFavorite(snippet: Snippet): Promise<void> {
  snippets = snippets.map((item) =>
    item.id === snippet.id ? { ...item, favorite: !item.favorite, updatedAt: new Date().toISOString() } : item
  );
  await persistAndRender();
}

async function persistAndRender(): Promise<void> {
  await saveSnippets(snippets);
  render();
}

function showStatus(message: string, isError = false): void {
  window.clearTimeout(statusTimer);
  dom.statusMessage.textContent = message;
  dom.statusMessage.classList.toggle("error", isError);
  statusTimer = window.setTimeout(() => {
    dom.statusMessage.textContent = "";
    dom.statusMessage.classList.remove("error");
  }, 2400);
}

init().catch((error: unknown) => {
  showStatus(error instanceof Error ? error.message : "Extension failed to start.", true);
});
