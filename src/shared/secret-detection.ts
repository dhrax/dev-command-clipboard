import type { Snippet } from "./snippet-types.js";

export interface SecretWarning {
  label: string;
  pattern: string;
}

const warningPatterns: Array<{ label: string; pattern: string; regex: RegExp }> = [
  { label: "password assignment", pattern: "password=", regex: /\bpassword\s*=/i },
  { label: "passwd assignment", pattern: "passwd=", regex: /\bpasswd\s*=/i },
  { label: "token assignment", pattern: "token=", regex: /\btoken\s*=/i },
  { label: "API key assignment", pattern: "api_key=", regex: /\bapi[_-]?key\s*=/i },
  { label: "secret assignment", pattern: "secret=", regex: /\bsecret\s*=/i },
  { label: "Bearer authorization header", pattern: "Authorization: Bearer", regex: /authorization\s*:\s*bearer\s+[^\s"']+/i },
  { label: "private key reference", pattern: "private_key", regex: /private[_-]?key/i },
  { label: "AWS access key", pattern: "AWS_ACCESS_KEY_ID", regex: /AWS_ACCESS_KEY_ID/i },
  { label: "AWS secret access key", pattern: "AWS_SECRET_ACCESS_KEY", regex: /AWS_SECRET_ACCESS_KEY/i },
  {
    label: "JWT-like value",
    pattern: "header.payload.signature",
    regex: /\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\b/
  }
];

export function detectSecretWarnings(text: string): SecretWarning[] {
  return warningPatterns
    .filter((item) => item.regex.test(text))
    .map((item) => ({ label: item.label, pattern: item.pattern }));
}

export function detectSnippetSecretWarnings(snippet: Pick<Snippet, "title" | "content" | "description">): SecretWarning[] {
  return detectSecretWarnings([snippet.title, snippet.description, snippet.content].join("\n"));
}

export function countSnippetsWithSecretWarnings(snippets: Array<Pick<Snippet, "title" | "content" | "description">>): number {
  return snippets.filter((snippet) => detectSnippetSecretWarnings(snippet).length > 0).length;
}
