import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useQuery } from '@tanstack/react-query';

import { getJson, mediaSrc } from '../api/client';
import type { Resume } from '../api/types';
import { RichText } from '../components/RichTextEditor';
import { PageHeader } from '../components/PageHeader';
import { PdfPreview } from '../components/PdfPreview';
import { ResumeSkeleton } from '../components/Skeletons';
import { ErrorBlock } from '../components/StateView';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function ResumePage() {
  const { t } = useI18n();
  useTitle(t.resume);
  const query = useQuery({
    queryKey: ['resume'],
    queryFn: () => getJson<Resume>('/resume'),
  });

  return (
    <Stack spacing={2}>
      <PageHeader title={t.resume} />
      {query.isPending ? <ResumeSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data ? (
        <>
          {query.data.pdfUrl ? (
            <Button
              href={mediaSrc(query.data.pdfUrl)}
              download
              variant="contained"
              startIcon={<DownloadOutlinedIcon />}
              sx={{ alignSelf: 'flex-start' }}
            >
              {t.downloadPdf}
            </Button>
          ) : null}
          {query.data.content ? <RichText text={query.data.content} /> : null}
          {query.data.pdfUrl ? (
            <PdfPreview url={mediaSrc(query.data.pdfUrl)} title={query.data.pdfName || t.resumePdf} />
          ) : null}
        </>
      ) : null}
    </Stack>
  );
}
