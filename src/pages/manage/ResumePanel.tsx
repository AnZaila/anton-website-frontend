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
import { SavedNote } from "../../components/manage/Bits";
import { EditorSkeleton } from "../../components/Skeletons";
import { ErrorBlock } from "../../components/StateView";

export function ResumePanel() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["resume"],
    queryFn: () => getJson<Resume>("/resume"),
  });
  const [draft, setDraft] = useState<string | null>(null);
  const content = draft ?? query.data?.content ?? "";
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const save = useMutation({
    mutationFn: async () =>
      (await api.put<Resume>("/resume", { content })).data,
    onSuccess: async (resume) => {
      setError(null);
      setSaved(true);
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
      setSaved(true);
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
      setSaved(true);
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
      className="grid max-w-5xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <RichTextEditor label="简历正文" value={content} onChange={setDraft} />
      <div className="row-actions">
        <Button type="submit" variant="contained" disabled={save.isPending}>
          保存正文
        </Button>
        <Button
          component="label"
          variant="outlined"
          startIcon={<UploadFileOutlinedIcon />}
          disabled={uploading}
        >
          {uploading ? "正在上传" : "上传 PDF"}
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
            onClick={() => removePdf.mutate()}
            disabled={removePdf.isPending}
          >
            移除 PDF
          </Button>
        ) : null}
      </div>
      {query.data.pdfUrl ? (
        <Typography>
          当前文件{" "}
          <a
            href={mediaSrc(query.data.pdfUrl)}
            target="_blank"
            rel="noreferrer"
          >
            {query.data.pdfName || "简历.pdf"}
          </a>
        </Typography>
      ) : (
        <Typography color="text.secondary">还没有 PDF。</Typography>
      )}
      {query.data.pdfUrl ? (
        <PdfPreview
          url={mediaSrc(query.data.pdfUrl)}
          title={query.data.pdfName || "简历 PDF"}
        />
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      <SavedNote open={saved} onClose={() => setSaved(false)} />
    </form>
  );
}
