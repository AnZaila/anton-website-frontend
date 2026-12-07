import Button from "@mui/material/Button";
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
import { formatDate, useTitle } from "../utils/format";

export function PostPage() {
  const { id = "" } = useParams();
  const query = useQuery({
    queryKey: ["post", id],
    queryFn: () => getJson<Post>(`/posts/${id}`),
  });
  useTitle(query.data?.title ?? "帖子");

  return (
    <Stack spacing={2}>
      <Button
        component={Link}
        to="/posts"
        startIcon={<ArrowBackIcon />}
        sx={{ alignSelf: "flex-start" }}
      >
        返回帖子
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
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {formatDate(query.data.publishedAt)}
          </Typography>
          {query.data.coverUrl ? (
            <Cover src={query.data.coverUrl} title={query.data.title} wide />
          ) : null}
          <RichText text={query.data.content ?? ""} />
        </article>
      ) : null}
    </Stack>
  );
}
