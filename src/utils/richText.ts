import DOMPurify from 'dompurify';
import { marked } from 'marked';

export function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function normalizeHref(value: string) {
  const href = value.trim();
  if (!href) return '';
  if (/^(https?:|mailto:|tel:)/i.test(href) || href.startsWith('/') || href.startsWith('#')) return href;
  return `https://${href}`;
}

function keepTextAlign(_node: Element, data: { attrName: string; attrValue: string; keepAttr: boolean; forceKeepAttr: boolean | undefined }) {
  if (data.attrName !== 'style') return;
  const safe = /^text-align:\s*(left|center|right)\s*;?$/i.test(data.attrValue.trim());
  data.keepAttr = safe;
  data.forceKeepAttr = safe;
}

export function sanitizeRichHtml(value: string) {
  DOMPurify.addHook('uponSanitizeAttribute', keepTextAlign);
  try {
    return DOMPurify.sanitize(value);
  } finally {
    DOMPurify.removeHook('uponSanitizeAttribute', keepTextAlign);
  }
}

export function toEditorHtml(value: string) {
  const text = value.trim();
  if (!text) return '';
  if (looksLikeHtml(text)) return text;
  return marked.parse(text, { async: false });
}
