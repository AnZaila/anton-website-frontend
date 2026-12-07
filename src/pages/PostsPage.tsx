import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";

import { getJson } from "../api/client";
import type { Page, Post } from "../api/types";
import { Cover } from "../components/Cover";
import { PageHeader } from "../components/PageHeader";
import { CardListSkeleton } from "../components/Skeletons";
import { EmptyBlock, ErrorBlock } from "../components/StateView";
import { useI18n } from "../i18n";
import { formatDate, useTitle } from "../utils/format";

function clamp(lines: number) {
  return {
    display: "-webkit-box",
    WebkitLineClamp: lines,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    overflowWrap: "anywhere",
  } as const;
}

export function PostsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { locale, t, path } = useI18n();
  useTitle(t.posts);
  const query = useQuery({
    queryKey: ["posts", page],
    queryFn: () => getJson<Page<Post>>(`/posts?page=${page}&pageSize=10`),
  });

  return (
    <Stack spacing={2}>
      <PageHeader title={t.posts} />
      {query.isPending ? <CardListSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyBlock>{t.noPosts}</EmptyBlock>
      ) : null}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 2,
        }}
      >
        {query.data?.items.map((post) => (
          <Card key={post.id} variant="outlined" sx={{ height: "100%" }}>
            <CardActionArea
              component={Link}
              to={path(`/posts/${post.id}`)}
              sx={{ height: "100%", alignItems: "stretch" }}
            >
              <CardContent>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={2}
                  sx={{ alignItems: { md: "flex-start" } }}
                >
                  {post.coverUrl ? (
                    <Box sx={{ width: { xs: "100%", md: 180 }, flexShrink: 0 }}>
                      <Cover src={post.coverUrl} title={post.title} wide />
                    </Box>
                  ) : null}
                  <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h5" sx={clamp(2)}>
                      {post.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatDate(post.publishedAt, locale)}
                    </Typography>
                    <Typography sx={clamp(3)}>{post.summary}</Typography>
                  </Stack>
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
      {query.data && query.data.total > query.data.pageSize ? (
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            disabled={page <= 1}
            onClick={() => setParams({ page: String(page - 1) })}
          >
            {t.prev}
          </Button>
          <Button
            variant="outlined"
            disabled={page * query.data.pageSize >= query.data.total}
            onClick={() => setParams({ page: String(page + 1) })}
          >
            {t.next}
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
