import { marked } from 'marked';

export function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function toEditorHtml(value: string) {
  const text = value.trim();
  if (!text) return '';
  if (looksLikeHtml(text)) return text;
  return marked.parse(text, { async: false });
}
