const PLACEHOLDER_PATTERN = /\{\{\s*([a-zA-Z][a-zA-Z0-9_-]*)\s*\}\}/g;

export function getPlaceholders(content: string): string[] {
  const names = new Set<string>();
  PLACEHOLDER_PATTERN.lastIndex = 0;
  let match = PLACEHOLDER_PATTERN.exec(content);

  while (match) {
    const name = match[1];
    if (name) {
      names.add(name);
    }
    match = PLACEHOLDER_PATTERN.exec(content);
  }

  return [...names];
}

export function fillPlaceholders(content: string, values: Record<string, string>): string {
  PLACEHOLDER_PATTERN.lastIndex = 0;
  return content.replace(PLACEHOLDER_PATTERN, (placeholder: string, name: string) => {
    return values[name] ?? placeholder;
  });
}
