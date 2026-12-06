import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Document, Page, pdfjs } from 'react-pdf';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

import { PdfSkeleton } from './Skeletons';
import { ErrorBlock } from './StateView';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export function PdfPreview({ url, title }: { url: string; title: string }) {
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [failed, setFailed] = useState(false);

  return (
    <Stack spacing={1.5} sx={{ alignItems: 'center', width: '100%' }} aria-label={title}>
      {failed ? (
        <Box sx={{ width: '100%' }}>
          <ErrorBlock error={new Error('这份 PDF 打不开。')} />
        </Box>
      ) : (
        <Box sx={{ width: '100%', '& .react-pdf__Page': { width: 'fit-content', marginInline: 'auto' } }}>
          <Document
            file={url}
            loading={<PdfSkeleton />}
            onLoadSuccess={({ numPages }) => {
              setPages(numPages);
              setPage(1);
              setFailed(false);
            }}
            onLoadError={() => setFailed(true)}
          >
            <Page pageNumber={page} width={760} loading={<PdfSkeleton />} />
          </Document>
        </Box>
      )}
      {pages > 1 ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button variant="outlined" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            上一页
          </Button>
          <Typography color="text.secondary">
            {page} / {pages}
          </Typography>
          <Button variant="outlined" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>
            下一页
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
