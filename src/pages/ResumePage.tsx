import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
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
    <Stack spacing={3} sx={{ maxWidth: 920, mx: 'auto', width: '100%' }}>
      <PageHeader
        title={t.resume}
        action={
          query.data?.pdfUrl ? (
            <Button
              href={mediaSrc(query.data.pdfUrl)}
              download
              variant="contained"
              size="small"
              startIcon={<DownloadOutlinedIcon fontSize="small" />}
            >
              {t.downloadPdf}
            </Button>
          ) : null
        }
      />
      {query.isPending ? <ResumeSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data ? (
        <Stack spacing={3} className="reveal-up">
          {query.data.content ? (
            <Card variant="outlined">
              <CardContent sx={{ p: { xs: 2.5, sm: 4 }, '&:last-child': { pb: { xs: 2.5, sm: 4 } } }}>
                <RichText text={query.data.content} />
              </CardContent>
            </Card>
          ) : null}
          {query.data.pdfUrl ? (
            <PdfPreview url={mediaSrc(query.data.pdfUrl)} title={query.data.pdfName || t.resumePdf} />
          ) : null}
        </Stack>
      ) : null}
    </Stack>
  );
}
