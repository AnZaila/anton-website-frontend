import { useState } from 'react';

import { Markdown } from './Markdown';

export function Editor({
  label,
  value,
  onChange,
  rows = 16,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  return (
    <div className="editor">
      <div className="editor-tabs" role="tablist" aria-label={label}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'write'}
          onClick={() => setTab('write')}
        >
          编写
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'preview'}
          onClick={() => setTab('preview')}
        >
          预览
        </button>
      </div>
      {tab === 'write' ? (
        <textarea
          aria-label={label}
          value={value}
          rows={rows}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Markdown text={value || '还没有内容。'} />
      )}
    </div>
  );
}
