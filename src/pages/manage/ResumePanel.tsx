import { useState } from "react";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, errorText, getJson, mediaSrc } from "../../api/client";
import type { Resume } from "../../api/types";
import { RichTextEditor } from "../../components/RichTextEditor";
import { PdfPreview } from "../../components/PdfPreview";
import { ConfirmAction } from "../../components/manage/Bits";
import { EditorSkeleton } from "../../components/Skeletons";
import { Can } from "../../components/Can";
import { ErrorBlock } from "../../components/StateView";
import { useI18n } from "../../i18n";
import { showNotice } from "../../store/notice";

export function ResumePanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["resume"],
    queryFn: () => getJson<Resume>("/resume"),
  });
  const [draft, setDraft] = useState<string | null>(null);
  const content = draft ?? query.data?.content ?? "";
  const [confirmPdf, setConfirmPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const save = useMutation({
    mutationFn: async () =>
      (await api.put<Resume>("/resume", { content })).data,
    onSuccess: async (resume) => {
      setError(null);
      showNotice(t.saved);
      setDraft(null);
      client.setQueryData(["resume"], resume);
    },
    onError: (err) => setError(errorText(err)),
  });

  async function uploadPdf(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const { data } = await api.post<Resume>("/resume/pdf", body);
      client.setQueryData(["resume"], data);
      showNotice(t.uploaded);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setUploading(false);
    }
  }

  const removePdf = useMutation({
    mutationFn: async () => (await api.delete<Resume>("/resume/pdf")).data,
    onSuccess: (resume) => {
      client.setQueryData(["resume"], resume);
      showNotice(t.removed);
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <EditorSkeleton />;
  if (query.isError)
    return (
      <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
    );

  return (
    <form
      className="grid w-full min-w-0 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <RichTextEditor label={t.resumeBody} value={content} onChange={setDraft} />
      <Can permission="resume:write">
      <div className="row-actions">
        <Button type="submit" variant="contained" disabled={save.isPending}>
          {t.saveBody}
        </Button>
        <Button
          component="label"
          variant="outlined"
          startIcon={<UploadFileOutlinedIcon />}
          disabled={uploading}
        >
          {uploading ? t.uploading : t.uploadPdf}
          <input
            hidden
            type="file"
            accept="application/pdf"
            onChange={(event) => void uploadPdf(event.target.files?.[0])}
          />
        </Button>
        {query.data.pdfUrl ? (
          <Button
            color="error"
            onClick={() => setConfirmPdf(true)}
            disabled={removePdf.isPending}
          >
            {t.removePdf}
          </Button>
        ) : null}
      </div>
      </Can>
      {query.data.pdfUrl ? (
        <Typography>
          {t.currentFile}{" "}
          <a
            href={mediaSrc(query.data.pdfUrl)}
            target="_blank"
            rel="noreferrer"
          >
            {query.data.pdfName || t.resumeFile}
          </a>
        </Typography>
      ) : (
        <Typography color="text.secondary">{t.noPdf}</Typography>
      )}
      {query.data.pdfUrl ? (
        <PdfPreview
          url={mediaSrc(query.data.pdfUrl)}
          title={query.data.pdfName || t.resumePdf}
        />
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      <ConfirmAction
        open={confirmPdf}
        pending={removePdf.isPending}
        title={t.removeTitle}
        body={t.removeBody}
        confirmLabel={t.removePdf}
        onClose={() => setConfirmPdf(false)}
        onConfirm={() => {
          setConfirmPdf(false);
          removePdf.mutate();
        }}
      />
    </form>
  );
}
