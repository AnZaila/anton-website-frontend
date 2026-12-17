import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { getJson } from "../api/client";
import type { Post } from "../api/types";
import { Cover } from "../components/Cover";
import { RichText } from "../components/RichTextEditor";
import { ArticleSkeleton } from "../components/Skeletons";
import { ErrorBlock } from "../components/StateView";
import { useI18n } from "../i18n";
import { formatDate, useTitle } from "../utils/format";

export function PostPage() {
  const { id = "" } = useParams();
  const { locale, t, path } = useI18n();
  const query = useQuery({
    queryKey: ["post", id],
    queryFn: () => getJson<Post>(`/posts/${id}`),
  });
  useTitle(query.data?.title ?? t.posts);

  return (
    <Stack spacing={2}>
      <Button
        component={Link}
        to={path("/posts")}
        startIcon={<ArrowBackIcon />}
        sx={{ alignSelf: "flex-start" }}
      >
        {t.backTo(t.posts)}
      </Button>
      {query.isPending ? <ArticleSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data ? (
        <article>
          <Typography variant="h4" component="h1" gutterBottom>
            {query.data.title}
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center", mb: 2 }}>
            {query.data.kind === "life" || query.data.kind === "work" ? (
              <Chip size="small" label={query.data.kind === "life" ? t.lifePost : t.workPost} />
            ) : null}
            {query.data.category ? <Chip size="small" variant="outlined" label={query.data.category} /> : null}
            <Typography variant="body2" sx={{ color: "text.disabled" }}>
              {formatDate(query.data.publishedAt, locale)}
            </Typography>
          </Stack>
          {query.data.coverUrl ? (
            <Cover src={query.data.coverUrl} title={query.data.title} wide />
          ) : null}
          <RichText text={query.data.content ?? ""} />
        </article>
      ) : null}
    </Stack>
  );
}
