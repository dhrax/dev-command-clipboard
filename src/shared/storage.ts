import { seedSnippets } from "./seed-snippets.js";
import type { Cheatsheet, CopyHistoryItem, EnvironmentProfile, Snippet, SnippetCollection } from "./snippet-types.js";

const SNIPPETS_KEY = "devCommandClipboard.snippets";
const SEEDED_KEY = "devCommandClipboard.seeded";
const COLLECTIONS_KEY = "devCommandClipboard.collections";
const HISTORY_KEY = "devCommandClipboard.copyHistory";
const ENVIRONMENT_PROFILES_KEY = "devCommandClipboard.environmentProfiles";
const ACTIVE_ENVIRONMENT_PROFILE_KEY = "devCommandClipboard.activeEnvironmentProfileId";
const CHEATSHEETS_KEY = "devCommandClipboard.cheatsheets";
const MAX_HISTORY_ITEMS = 50;

async function storageGet(keys: string[]): Promise<Record<string, unknown>> {
  return (await chrome.storage.local.get(keys)) as Record<string, unknown>;
}

function storageSet(values: Record<string, unknown>): Promise<void> {
  return chrome.storage.local.set(values);
}

export async function loadSnippets(): Promise<Snippet[]> {
  const result = await ensureDefaultSnippets();
  return result.snippets;
}

export async function saveSnippets(snippets: Snippet[]): Promise<void> {
  await storageSet({ [SNIPPETS_KEY]: snippets });
}

export async function loadCheatsheets(): Promise<Cheatsheet[]> {
  const data = await storageGet([CHEATSHEETS_KEY]);
  const storedCheatsheets = data[CHEATSHEETS_KEY];
  const cheatsheets = Array.isArray(storedCheatsheets) ? normalizeCheatsheets(storedCheatsheets) : [];

  if (cheatsheets.length > 0) {
    return cheatsheets;
  }

  const defaults = createDefaultCheatsheets();
  await storageSet({ [CHEATSHEETS_KEY]: defaults });
  return defaults;
}

export async function loadCollections(snippets: Snippet[]): Promise<SnippetCollection[]> {
  return ensureDefaultCollections(snippets);
}

export async function saveCollections(collections: SnippetCollection[]): Promise<void> {
  await storageSet({ [COLLECTIONS_KEY]: normalizeCollections(collections) });
}

export async function ensureDefaultCollections(snippets: Snippet[]): Promise<SnippetCollection[]> {
  const data = await storageGet([COLLECTIONS_KEY]);
  const storedCollections = data[COLLECTIONS_KEY];
  const existingCollections = Array.isArray(storedCollections) ? normalizeCollections(storedCollections) : [];

  if (existingCollections.length > 0) {
    return existingCollections;
  }

  const defaultCollections = createDefaultCollections(snippets);
  await saveCollections(defaultCollections);
  return defaultCollections;
}

export async function loadCopyHistory(): Promise<CopyHistoryItem[]> {
  const data = await storageGet([HISTORY_KEY]);
  const storedHistory = data[HISTORY_KEY];
  return Array.isArray(storedHistory) ? normalizeCopyHistory(storedHistory) : [];
}

export async function addCopyHistoryItem(item: Omit<CopyHistoryItem, "id" | "copiedAt">): Promise<CopyHistoryItem[]> {
  const existingHistory = await loadCopyHistory();
  const historyItem: CopyHistoryItem = {
    ...item,
    id: crypto.randomUUID(),
    copiedAt: new Date().toISOString()
  };
  const history = [historyItem, ...existingHistory].slice(0, MAX_HISTORY_ITEMS);
  await storageSet({ [HISTORY_KEY]: history });
  return history;
}

export async function clearCopyHistory(): Promise<void> {
  await storageSet({ [HISTORY_KEY]: [] });
}

export interface EnvironmentProfilesState {
  profiles: EnvironmentProfile[];
  activeProfileId: string;
}

export async function loadEnvironmentProfiles(): Promise<EnvironmentProfilesState> {
  const data = await storageGet([ENVIRONMENT_PROFILES_KEY, ACTIVE_ENVIRONMENT_PROFILE_KEY]);
  const storedProfiles = data[ENVIRONMENT_PROFILES_KEY];
  let profiles = Array.isArray(storedProfiles) ? normalizeEnvironmentProfiles(storedProfiles) : [];

  if (profiles.length === 0) {
    profiles = createDefaultEnvironmentProfiles();
    await storageSet({ [ENVIRONMENT_PROFILES_KEY]: profiles });
  }

  const storedActiveId = data[ACTIVE_ENVIRONMENT_PROFILE_KEY];
  const activeProfileId =
    typeof storedActiveId === "string" && profiles.some((profile) => profile.id === storedActiveId)
      ? storedActiveId
      : profiles[0]?.id ?? "";

  await storageSet({ [ACTIVE_ENVIRONMENT_PROFILE_KEY]: activeProfileId });
  return { profiles, activeProfileId };
}

export async function saveEnvironmentProfiles(
  profiles: EnvironmentProfile[],
  activeProfileId: string
): Promise<EnvironmentProfilesState> {
  const normalizedProfiles = normalizeEnvironmentProfiles(profiles);
  const nextActiveProfileId = normalizedProfiles.some((profile) => profile.id === activeProfileId)
    ? activeProfileId
    : normalizedProfiles[0]?.id ?? "";
  await storageSet({
    [ENVIRONMENT_PROFILES_KEY]: normalizedProfiles,
    [ACTIVE_ENVIRONMENT_PROFILE_KEY]: nextActiveProfileId
  });
  return { profiles: normalizedProfiles, activeProfileId: nextActiveProfileId };
}

export interface EnsureDefaultSnippetsResult {
  snippets: Snippet[];
  addedCount: number;
}

export interface ImportSnippetsResult {
  snippets: Snippet[];
  importedCount: number;
  skippedCount: number;
  renamedCount: number;
}

export async function ensureDefaultSnippets(): Promise<EnsureDefaultSnippetsResult> {
  const data = await storageGet([SNIPPETS_KEY]);
  const storedSnippets = data[SNIPPETS_KEY];
  const existingSnippets = Array.isArray(storedSnippets) ? normalizeSnippets(storedSnippets) : [];
  const existingKeys = new Set(existingSnippets.flatMap((snippet) => snippetMatchKeys(snippet)));
  const missingDefaultSnippets = seedSnippets.filter((snippet) => {
    return snippetMatchKeys(snippet).every((key) => !existingKeys.has(key));
  });

  if (missingDefaultSnippets.length === 0) {
    console.info("Dev Command Clipboard: 0 default snippets added.");
    return { snippets: existingSnippets, addedCount: 0 };
  }

  const mergedSnippets = [...existingSnippets, ...missingDefaultSnippets];
  await saveSnippets(mergedSnippets);
  await storageSet({ [SEEDED_KEY]: true });
  console.info(`Dev Command Clipboard: ${missingDefaultSnippets.length} default snippets added.`);

  return { snippets: mergedSnippets, addedCount: missingDefaultSnippets.length };
}

export async function mergeImportedSnippets(importedValue: unknown): Promise<ImportSnippetsResult> {
  const importedSnippets = validateImportedSnippets(importedValue);
  const existingSnippets = await getStoredSnippets();
  const existingIds = new Set(existingSnippets.map((snippet) => snippet.id));
  const existingContentKeys = new Set(existingSnippets.map((snippet) => titleContentKey(snippet)));
  const snippetsToAdd: Snippet[] = [];
  let skippedCount = 0;
  let renamedCount = 0;

  for (const importedSnippet of importedSnippets) {
    if (existingContentKeys.has(titleContentKey(importedSnippet))) {
      skippedCount += 1;
      continue;
    }

    let snippetToAdd = importedSnippet;
    if (existingIds.has(snippetToAdd.id)) {
      snippetToAdd = { ...snippetToAdd, id: `imported-${crypto.randomUUID()}` };
      renamedCount += 1;
    }

    existingIds.add(snippetToAdd.id);
    existingContentKeys.add(titleContentKey(snippetToAdd));
    snippetsToAdd.push(snippetToAdd);
  }

  if (snippetsToAdd.length === 0) {
    return {
      snippets: existingSnippets,
      importedCount: 0,
      skippedCount,
      renamedCount
    };
  }

  const mergedSnippets = [...existingSnippets, ...snippetsToAdd];
  await saveSnippets(mergedSnippets);
  await storageSet({ [SEEDED_KEY]: true });

  return {
    snippets: mergedSnippets,
    importedCount: snippetsToAdd.length,
    skippedCount,
    renamedCount
  };
}

export async function resetToDefaultSnippets(): Promise<Snippet[]> {
  const defaults = seedSnippets.map((snippet) => ({ ...snippet, tags: [...snippet.tags], aliases: [...snippet.aliases] }));
  await saveSnippets(defaults);
  await saveCollections(createDefaultCollections(defaults));
  await storageSet({ [SEEDED_KEY]: true });
  return defaults;
}

export async function replaceSnippets(snippets: Snippet[]): Promise<Snippet[]> {
  const normalized = normalizeSnippets(snippets);
  await saveSnippets(normalized);
  await storageSet({ [SEEDED_KEY]: true });
  return normalized;
}

async function getStoredSnippets(): Promise<Snippet[]> {
  const data = await storageGet([SNIPPETS_KEY]);
  const storedSnippets = data[SNIPPETS_KEY];
  return Array.isArray(storedSnippets) ? normalizeSnippets(storedSnippets) : [];
}

function validateImportedSnippets(value: unknown): Snippet[] {
  if (!Array.isArray(value)) {
    throw new Error("Import file must contain a JSON array of snippets.");
  }

  return value.map((item, index) => validateImportedSnippet(item, index));
}

function validateImportedSnippet(value: unknown, index: number): Snippet {
  if (!value || typeof value !== "object") {
    throw new Error(`Snippet ${index + 1} must be an object.`);
  }

  const item = value as Partial<Record<keyof Snippet, unknown>>;
  const requiredStringFields: Array<keyof Pick<Snippet, "id" | "title" | "content" | "category" | "description" | "createdAt" | "updatedAt">> = [
    "id",
    "title",
    "content",
    "category",
    "description",
    "createdAt",
    "updatedAt"
  ];

  for (const field of requiredStringFields) {
    if (typeof item[field] !== "string") {
      throw new Error(`Snippet ${index + 1} field "${field}" must be a string.`);
    }
  }

  const id = item.id as string;
  const title = item.title as string;
  const content = item.content as string;
  const category = item.category as string;
  const description = item.description as string;
  const createdAt = item.createdAt as string;
  const updatedAt = item.updatedAt as string;
  const tags = item.tags as string[];
  const aliases = Array.isArray(item.aliases) ? (item.aliases as unknown[]) : [];
  const favorite = item.favorite as boolean;
  const copyCount = typeof item.copyCount === "number" && Number.isFinite(item.copyCount) ? Math.max(0, item.copyCount) : 0;
  const lastCopiedAt = typeof item.lastCopiedAt === "string" ? item.lastCopiedAt : "";

  if (!id.trim() || !title.trim() || !content.trim() || !category.trim()) {
    throw new Error(`Snippet ${index + 1} must include non-empty id, title, content and category.`);
  }

  if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === "string")) {
    throw new Error(`Snippet ${index + 1} field "tags" must be an array of strings.`);
  }

  if (typeof favorite !== "boolean") {
    throw new Error(`Snippet ${index + 1} field "favorite" must be a boolean.`);
  }

  if (!isValidDateString(createdAt) || !isValidDateString(updatedAt)) {
    throw new Error(`Snippet ${index + 1} must include valid createdAt and updatedAt date strings.`);
  }

  return {
    id: id.trim(),
    title: title.trim(),
    content,
    category: category.trim(),
    tags: tags.map((tag) => tag.trim()).filter(Boolean),
    aliases: aliases.filter((alias): alias is string => typeof alias === "string").map((alias) => alias.trim()).filter(Boolean),
    description: description.trim(),
    favorite,
    copyCount,
    lastCopiedAt,
    createdAt,
    updatedAt
  };
}

function normalizeSnippets(value: unknown[]): Snippet[] {
  return value
    .map((item) => normalizeSnippet(item))
    .filter((item): item is Snippet => item !== null);
}

function normalizeSnippet(value: unknown): Snippet | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<Record<keyof Snippet, unknown>>;
  if (typeof item.title !== "string" || typeof item.content !== "string") {
    return null;
  }

  const timestamp = new Date().toISOString();

  return {
    id: typeof item.id === "string" && item.id.length > 0 ? item.id : crypto.randomUUID(),
    title: item.title.trim(),
    content: item.content,
    category: typeof item.category === "string" && item.category.trim() ? item.category.trim() : "uncategorized",
    tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim()).filter(Boolean) : [],
    aliases: Array.isArray(item.aliases)
      ? item.aliases.filter((alias): alias is string => typeof alias === "string").map((alias) => alias.trim()).filter(Boolean)
      : [],
    description: typeof item.description === "string" ? item.description.trim() : "",
    favorite: item.favorite === true,
    copyCount: typeof item.copyCount === "number" && Number.isFinite(item.copyCount) ? Math.max(0, item.copyCount) : 0,
    lastCopiedAt: typeof item.lastCopiedAt === "string" ? item.lastCopiedAt : "",
    createdAt: typeof item.createdAt === "string" ? item.createdAt : timestamp,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : timestamp
  };
}

function normalizeCollections(value: unknown[]): SnippetCollection[] {
  return value
    .map((item) => normalizeCollection(item))
    .filter((item): item is SnippetCollection => item !== null);
}

function normalizeCollection(value: unknown): SnippetCollection | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<Record<keyof SnippetCollection, unknown>>;
  if (typeof item.name !== "string") {
    return null;
  }

  const timestamp = new Date().toISOString();

  return {
    id: typeof item.id === "string" && item.id.length > 0 ? item.id : crypto.randomUUID(),
    name: item.name.trim(),
    description: typeof item.description === "string" ? item.description.trim() : "",
    snippetIds: Array.isArray(item.snippetIds)
      ? [...new Set(item.snippetIds.filter((id): id is string => typeof id === "string" && id.length > 0))]
      : [],
    createdAt: typeof item.createdAt === "string" ? item.createdAt : timestamp,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : timestamp
  };
}

function normalizeCopyHistory(value: unknown[]): CopyHistoryItem[] {
  return value
    .map((item) => normalizeCopyHistoryItem(item))
    .filter((item): item is CopyHistoryItem => item !== null)
    .sort((a, b) => b.copiedAt.localeCompare(a.copiedAt))
    .slice(0, MAX_HISTORY_ITEMS);
}

function normalizeCopyHistoryItem(value: unknown): CopyHistoryItem | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<Record<keyof CopyHistoryItem, unknown>>;
  if (
    typeof item.id !== "string" ||
    typeof item.snippetId !== "string" ||
    typeof item.snippetTitle !== "string" ||
    typeof item.copiedContent !== "string" ||
    typeof item.copiedAt !== "string"
  ) {
    return null;
  }

  return {
    id: item.id,
    snippetId: item.snippetId,
    snippetTitle: item.snippetTitle,
    copiedContent: item.copiedContent,
    copiedAt: item.copiedAt
  };
}

function normalizeEnvironmentProfiles(value: unknown[]): EnvironmentProfile[] {
  return value
    .map((item) => normalizeEnvironmentProfile(item))
    .filter((item): item is EnvironmentProfile => item !== null);
}

function normalizeEnvironmentProfile(value: unknown): EnvironmentProfile | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<Record<keyof EnvironmentProfile, unknown>>;
  if (typeof item.name !== "string") {
    return null;
  }

  const timestamp = new Date().toISOString();
  const rawVariables = item.variables && typeof item.variables === "object" ? item.variables : {};
  const variables: Record<string, string> = {};

  for (const [key, value] of Object.entries(rawVariables)) {
    if (typeof value === "string" && key.trim()) {
      variables[key.trim()] = value;
    }
  }

  return {
    id: typeof item.id === "string" && item.id.length > 0 ? item.id : crypto.randomUUID(),
    name: item.name.trim(),
    variables,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : timestamp,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : timestamp
  };
}

function normalizeCheatsheets(value: unknown[]): Cheatsheet[] {
  return value
    .map((item) => normalizeCheatsheet(item))
    .filter((item): item is Cheatsheet => item !== null);
}

function normalizeCheatsheet(value: unknown): Cheatsheet | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<Record<keyof Cheatsheet, unknown>>;
  if (typeof item.title !== "string" || typeof item.category !== "string" || !Array.isArray(item.sections)) {
    return null;
  }

  return {
    id: typeof item.id === "string" && item.id.length > 0 ? item.id : crypto.randomUUID(),
    title: item.title.trim(),
    category: item.category.trim(),
    sections: item.sections
      .map((section) => normalizeCheatsheetSection(section))
      .filter((section): section is Cheatsheet["sections"][number] => section !== null)
  };
}

function normalizeCheatsheetSection(value: unknown): Cheatsheet["sections"][number] | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const section = value as Partial<Record<"title" | "items", unknown>>;
  if (typeof section.title !== "string" || !Array.isArray(section.items)) {
    return null;
  }

  return {
    title: section.title.trim(),
    items: section.items
      .map((item) => normalizeCheatsheetItem(item))
      .filter((item): item is Cheatsheet["sections"][number]["items"][number] => item !== null)
  };
}

function normalizeCheatsheetItem(value: unknown): Cheatsheet["sections"][number]["items"][number] | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<Record<"label" | "content" | "description", unknown>>;
  if (typeof item.label !== "string" || typeof item.content !== "string" || typeof item.description !== "string") {
    return null;
  }

  return {
    label: item.label.trim(),
    content: item.content,
    description: item.description.trim()
  };
}

function createDefaultEnvironmentProfiles(): EnvironmentProfile[] {
  const timestamp = new Date().toISOString();
  const profiles: Array<Pick<EnvironmentProfile, "id" | "name" | "variables">> = [
    {
      id: "default-profile-local",
      name: "local",
      variables: {
        baseUrl: "http://localhost:8080",
        frontendUrl: "http://localhost:4200",
        url: "http://localhost:8080",
        port: "8080",
        profile: "local"
      }
    },
    {
      id: "default-profile-dev",
      name: "dev",
      variables: {
        baseUrl: "https://dev.example.com",
        url: "https://dev.example.com",
        profile: "dev"
      }
    },
    {
      id: "default-profile-pre",
      name: "pre",
      variables: {
        baseUrl: "https://pre.example.com",
        url: "https://pre.example.com",
        profile: "pre"
      }
    },
    {
      id: "default-profile-prod",
      name: "prod",
      variables: {
        baseUrl: "https://example.com",
        url: "https://example.com",
        profile: "prod"
      }
    }
  ];

  return profiles.map((profile) => ({
    ...profile,
    createdAt: timestamp,
    updatedAt: timestamp
  }));
}

function createDefaultCheatsheets(): Cheatsheet[] {
  return [
    {
      id: "default-cheatsheet-git-daily",
      title: "Git daily commands",
      category: "Git",
      sections: [
        {
          title: "Status and history",
          items: [
            { label: "Status", content: "git status --short", description: "Show changed files compactly." },
            { label: "Compact log", content: "git log --oneline --decorate --graph -n 20", description: "Show recent commits as a graph." }
          ]
        },
        {
          title: "Branches",
          items: [
            { label: "New branch", content: "git switch -c feature/{{ticket}}", description: "Create and switch to a feature branch." },
            { label: "Prune remotes", content: "git fetch --prune", description: "Remove stale remote-tracking branches." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-npm-packages",
      title: "npm package management",
      category: "npm / Node",
      sections: [
        {
          title: "Install",
          items: [
            { label: "Install", content: "npm install", description: "Install package dependencies." },
            { label: "CI install", content: "npm ci", description: "Install exactly from package-lock.json." }
          ]
        },
        {
          title: "Maintenance",
          items: [
            { label: "Outdated", content: "npm outdated", description: "List packages with available updates." },
            { label: "Build", content: "npm run build", description: "Run the project build script." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-docker-compose",
      title: "Docker compose basics",
      category: "Docker",
      sections: [
        {
          title: "Lifecycle",
          items: [
            { label: "Up", content: "docker compose up -d", description: "Start services in the background." },
            { label: "Down", content: "docker compose down", description: "Stop and remove Compose resources." },
            { label: "Rebuild", content: "docker compose up -d --build", description: "Rebuild images and restart services." }
          ]
        },
        {
          title: "Inspect",
          items: [
            { label: "Logs", content: "docker compose logs -f", description: "Follow service logs." },
            { label: "Containers", content: "docker ps", description: "List running containers." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-maven-basics",
      title: "Maven basics",
      category: "Java / Maven",
      sections: [
        {
          title: "Build",
          items: [
            { label: "Clean install", content: "mvn clean install", description: "Build and install locally." },
            { label: "Package skip tests", content: "mvn clean package -DskipTests", description: "Package without running tests." }
          ]
        },
        {
          title: "Run",
          items: [
            { label: "Tests", content: "mvn test", description: "Run tests." },
            { label: "Spring Boot", content: "mvn spring-boot:run -Dspring-boot.run.profiles={{profile}}", description: "Run Spring Boot with a profile." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-curl-basics",
      title: "curl basics",
      category: "HTTP / curl",
      sections: [
        {
          title: "Requests",
          items: [
            { label: "GET", content: "curl -X GET \"{{url}}\"", description: "Send a GET request." },
            { label: "POST JSON", content: "curl -X POST \"{{url}}\" -H \"Content-Type: application/json\" -d '{\"name\":\"example\"}'", description: "Post a JSON body." },
            { label: "Headers", content: "curl -I \"{{url}}\"", description: "Show response headers." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-linux-file-search",
      title: "Linux file/search commands",
      category: "Linux / Bash",
      sections: [
        {
          title: "Files",
          items: [
            { label: "List", content: "ls -la", description: "List files with details." },
            { label: "Folder size", content: "du -sh .", description: "Show current folder size." }
          ]
        },
        {
          title: "Search",
          items: [
            { label: "Find text", content: "grep -R \"search text\" .", description: "Search text recursively." },
            { label: "Find files", content: "find . -name \"*.ts\"", description: "Find files by pattern." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-powershell-port-process",
      title: "PowerShell port/process commands",
      category: "Windows / PowerShell",
      sections: [
        {
          title: "Ports",
          items: [
            { label: "Port usage", content: "Get-NetTCPConnection -LocalPort {{port}}", description: "Show connections for a local port." },
            { label: "netstat port", content: "netstat -ano | findstr :{{port}}", description: "Find process IDs by port." }
          ]
        },
        {
          title: "Processes",
          items: [
            { label: "Kill PID", content: "Stop-Process -Id {{pid}}", description: "Stop a process by ID." },
            { label: "Network test", content: "Test-NetConnection example.com -Port 443", description: "Test host and port connectivity." }
          ]
        }
      ]
    },
    {
      id: "default-cheatsheet-latex-figures",
      title: "LaTeX figures and references",
      category: "LaTeX",
      sections: [
        {
          title: "References",
          items: [
            { label: "Label", content: "\\label{sec:example}", description: "Create a label." },
            { label: "Reference", content: "See Section~\\ref{sec:example}.", description: "Reference a label." }
          ]
        },
        {
          title: "Figure",
          items: [
            {
              label: "Figure",
              content: "\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=0.8\\textwidth]{figures/example.png}\n  \\caption{Example caption.}\n  \\label{fig:example}\n\\end{figure}",
              description: "Basic figure block."
            }
          ]
        }
      ]
    }
  ];
}

const defaultCollectionTemplates = [
  { id: "git-basics", name: "Git Basics", category: "Git", description: "Common Git commands and workflows." },
  { id: "node-npm", name: "Node / npm", category: "npm / Node", description: "Node and npm dependency, build and release commands." },
  { id: "angular", name: "Angular", category: "Angular", description: "Angular CLI development commands." },
  { id: "java-maven", name: "Java / Maven", category: "Java / Maven", description: "Maven and Java build commands." },
  { id: "docker", name: "Docker", category: "Docker", description: "Docker and Docker Compose commands." },
  { id: "linux-bash", name: "Linux / Bash", category: "Linux / Bash", description: "Linux shell commands for everyday development." },
  { id: "windows-powershell", name: "Windows / PowerShell", category: "Windows / PowerShell", description: "PowerShell and Windows command helpers." },
  { id: "latex", name: "LaTeX", category: "LaTeX", description: "LaTeX templates and reference snippets." },
  {
    id: "browser-extension-development",
    name: "Browser Extension Development",
    category: "Browser extension development",
    description: "Build, reload and package browser extensions."
  }
];

function createDefaultCollections(snippets: Snippet[]): SnippetCollection[] {
  const timestamp = new Date().toISOString();

  return defaultCollectionTemplates.map((template) => ({
    id: `default-collection-${template.id}`,
    name: template.name,
    description: template.description,
    snippetIds: snippets.filter((snippet) => snippet.category === template.category).map((snippet) => snippet.id),
    createdAt: timestamp,
    updatedAt: timestamp
  }));
}

function snippetMatchKeys(snippet: Snippet): string[] {
  return [
    `id:${snippet.id}`,
    `legacy-id:${toLegacySeedId(snippet.id)}`,
    `title-content:${normalizeMatchValue(snippet.title)}:${normalizeMatchValue(snippet.content)}`
  ];
}

function toLegacySeedId(id: string): string {
  return id.startsWith("default-") ? `seed-${id.slice("default-".length)}` : id;
}

function normalizeMatchValue(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function titleContentKey(snippet: Snippet): string {
  return `${normalizeMatchValue(snippet.title)}:${normalizeMatchValue(snippet.content)}`;
}

function isValidDateString(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}
