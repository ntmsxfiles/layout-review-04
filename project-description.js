// A description may end with a list introduced by a blank line.
export function splitDescription(text = '') {
  const lines = text.trim().split(/\r?\n/);
  const firstItem = lines.findIndex((line, i) => line.startsWith('- ') && (!i || !lines[i - 1].trim()));
  if (firstItem === -1) return { intro: text, items: [] };
  const list = lines.slice(firstItem);
  if (list.some(line => !/^-\s+\S/.test(line))) return { intro: text, items: [] };
  return {
    intro: lines.slice(0, firstItem).join('\n').trim(),
    items: list.map(line => line.slice(2).trim()),
  };
}
