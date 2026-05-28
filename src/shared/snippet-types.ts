export interface Snippet {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  aliases: string[];
  description: string;
  favorite: boolean;
  copyCount: number;
  lastCopiedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type SnippetDraft = Omit<Snippet, "id" | "copyCount" | "lastCopiedAt" | "createdAt" | "updatedAt">;

export interface SnippetCollection {
  id: string;
  name: string;
  description: string;
  snippetIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type SnippetCollectionDraft = Omit<SnippetCollection, "id" | "createdAt" | "updatedAt">;

export interface CopyHistoryItem {
  id: string;
  snippetId: string;
  snippetTitle: string;
  copiedContent: string;
  copiedAt: string;
}

export interface EnvironmentProfile {
  id: string;
  name: string;
  variables: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface Cheatsheet {
  id: string;
  title: string;
  category: string;
  sections: CheatsheetSection[];
}

export interface CheatsheetSection {
  title: string;
  items: CheatsheetItem[];
}

export interface CheatsheetItem {
  label: string;
  content: string;
  description: string;
}
