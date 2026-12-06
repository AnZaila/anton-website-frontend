import { useQuery } from '@tanstack/react-query';

import { mediaSrc, getJson } from '../api/client';
import type { Resume } from '../api/types';
import { Markdown } from '../components/Markdown';
import { ErrorBlock, LoadingBlock } from '../components/StateView';
import { useTitle } from '../utils/format';

export function ResumePage() {
  useTitle('简历');
  const query = useQuery({
    queryKey: ['resume'],
    queryFn: () => getJson<Resume>('/resume'),
  });

  return (
    <div className="wrap">
      <header className="page-intro">
        <h1>简历</h1>
        <p>可以直接读，也可以下载 PDF。</p>
      </header>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data ? (
        <>
          {query.data.pdfUrl ? (
            <p className="actions">
              <a className="button-primary" href={mediaSrc(query.data.pdfUrl)} download>
                下载 PDF
              </a>
            </p>
          ) : null}
          {query.data.content ? <Markdown text={query.data.content} /> : null}
          {query.data.pdfUrl ? (
            <iframe
              className="resume-frame"
              title={query.data.pdfName || '简历 PDF'}
              src={mediaSrc(query.data.pdfUrl)}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
