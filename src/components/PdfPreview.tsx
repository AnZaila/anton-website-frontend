import { useEffect, useRef, useState } from 'react';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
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

  if (failed) {
    return (
      <Box sx={{ width: '100%' }}>
        <ErrorBlock error={new Error(t.pdfFail)} />
      </Box>
    );
  }

  return (
    <Card variant="outlined" sx={{ overflow: 'hidden', width: '100%' }} aria-label={title}>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          px: 2,
          py: 1.15,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'action.hover',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <DescriptionOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary', flexShrink: 0 }} />
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {title}
          </Typography>
        </Stack>
        {pages > 1 ? (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <IconButton
              size="small"
              aria-label={t.prev}
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600, minWidth: 42, textAlign: 'center' }}
            >
              {page} / {pages}
            </Typography>
            <IconButton
              size="small"
              aria-label={t.next}
              disabled={page >= pages}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRightRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        ) : null}
      </Stack>

      <Box ref={frame} sx={{ width: '100%', minWidth: 0, bgcolor: 'background.paper' }}>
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
    </Card>
  );
}
