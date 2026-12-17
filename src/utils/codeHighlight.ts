import { mergeAttributes } from '@tiptap/core';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';

type HighlightNode =
  | { type: 'text'; value: string }
  | { type: 'root'; children: HighlightNode[] }
  | {
      type: 'element';
      tagName: string;
      properties?: { className?: string | Array<string | number> };
      children: HighlightNode[];
    }
  | { type: string; children?: HighlightNode[] };

export const codeLanguages = [
  ['plaintext', 'Plain text'],
  ['javascript', 'JavaScript'],
  ['typescript', 'TypeScript'],
  ['html', 'HTML'],
  ['css', 'CSS'],
  ['scss', 'SCSS'],
  ['json', 'JSON'],
  ['bash', 'Bash'],
  ['sql', 'SQL'],
  ['python', 'Python'],
  ['java', 'Java'],
  ['go', 'Go'],
  ['rust', 'Rust'],
  ['c', 'C'],
  ['cpp', 'C++'],
  ['csharp', 'C#'],
  ['php', 'PHP'],
  ['kotlin', 'Kotlin'],
  ['ruby', 'Ruby'],
  ['swift', 'Swift'],
  ['yaml', 'YAML'],
  ['markdown', 'Markdown'],
] as const;

export const lowlight = createLowlight(common);

lowlight.registerAlias({
  xml: 'html',
  javascript: ['js', 'jsx'],
  typescript: ['ts', 'tsx'],
  python: 'py',
  bash: 'sh',
  yaml: 'yml',
  markdown: 'md',
  plaintext: ['text', 'txt'],
});

export const CodeBlock = CodeBlockLowlight.extend({
  renderHTML({ node, HTMLAttributes }) {
    const language =
      typeof node.attrs.language === 'string' && node.attrs.language
        ? node.attrs.language
        : 'plaintext';
    return [
      'pre',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      [
        'code',
        {
          class: `${this.options.languageClassPrefix}${language}`,
          'data-language': language,
        },
        0,
      ],
    ];
  },
}).configure({
  lowlight,
  defaultLanguage: 'plaintext',
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function classNameOf(node: Extract<HighlightNode, { type: 'element' }>) {
  const value = node.properties?.className;
  if (Array.isArray(value)) return value.join(' ');
  return typeof value === 'string' ? value : '';
}

function renderNode(node: HighlightNode): string {
  if (node.type === 'text' && 'value' in node) return escapeHtml(node.value);
  if (!('children' in node) || !node.children) return '';
  if (node.type === 'root') return node.children.map(renderNode).join('');
  if (node.type !== 'element' || !('tagName' in node)) return '';
  const className = classNameOf(node);
  const body = node.children.map(renderNode).join('');
  if (!className) return `<${node.tagName}>${body}</${node.tagName}>`;
  return `<${node.tagName} class="${escapeHtml(className)}">${body}</${node.tagName}>`;
}

function languageOf(value: string) {
  const language = value.trim().toLowerCase();
  if (!language || !lowlight.registered(language)) return 'plaintext';
  return language;
}

export function highlightCode(language: string, value: string) {
  const name = languageOf(language);
  if (name === 'plaintext') return escapeHtml(value);
  try {
    return renderNode(lowlight.highlight(name, value) as HighlightNode);
  } catch {
    return escapeHtml(value);
  }
}

export function highlightCodeBlocks(html: string) {
  if (typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('pre').forEach((pre) => {
    const code = pre.querySelector(':scope > code');
    if (!code) return;
    const fromData = code.getAttribute('data-language') ?? pre.getAttribute('data-language') ?? '';
    const fromClass = code.className.match(/language-([\w#+.-]+)/)?.[1] ?? '';
    const explicit = (fromData || fromClass).trim();
    if (!explicit) return;
    const language = languageOf(explicit);
    code.setAttribute('data-language', language);
    code.className = `hljs language-${language}`;
    code.innerHTML = highlightCode(language, code.textContent ?? '');
  });
  return doc.body.innerHTML;
}
