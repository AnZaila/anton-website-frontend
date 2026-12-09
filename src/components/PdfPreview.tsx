import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Document, Page, pdfjs } from 'react-pdf';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

import { useI18n } from '../i18n';
import { PdfSkeleton } from './Skeletons';
import { ErrorBlock } from './StateView';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export function PdfPreview({ url, title }: { url: string; title: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [failed, setFailed] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      setWidth(Math.floor(entries[0]?.contentRect.width ?? 0));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Stack spacing={1.5} sx={{ width: '100%', minWidth: 0 }} aria-label={title}>
      {failed ? (
        <Box sx={{ width: '100%' }}>
          <ErrorBlock error={new Error(t.pdfFail)} />
        </Box>
      ) : (
        <Box ref={frame} sx={{ width: '100%', minWidth: 0 }}>
          {width > 0 ? (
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
              <Page pageNumber={page} width={width} loading={<PdfSkeleton />} />
            </Document>
          ) : (
            <PdfSkeleton />
          )}
        </Box>
      )}
      {pages > 1 ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', alignSelf: 'center' }}>
          <Button variant="outlined" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            {t.prev}
          </Button>
          <Typography color="text.secondary">
            {page} / {pages}
          </Typography>
          <Button variant="outlined" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>
            {t.next}
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
