import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { openLightboxFromContainer } from '../store/lightbox';
import { highlightCode } from '../utils/codeHighlight';

const components: Components = {
  a: ({ href, children }) => {
    const external = href?.startsWith('http');
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {children}
      </a>
    );
  },
  code: ({ className, children }) => {
    const language = /language-([\w#+.-]+)/.exec(className ?? '')?.[1];
    if (!language) return <code className={className}>{children}</code>;
    const text = String(children).replace(/\n$/, '');
    return (
      <code
        className={`hljs language-${language}`}
        data-language={language}
        dangerouslySetInnerHTML={{ __html: highlightCode(language, text) }}
      />
    );
  },
};

export function Markdown({ text }: { text: string }) {
  return (
    <div
      className="prose"
      onClick={(event) => {
        const target = event.target;
        if (target instanceof HTMLImageElement && !target.closest('a')) {
          openLightboxFromContainer(event.currentTarget, target);
        }
      }}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
