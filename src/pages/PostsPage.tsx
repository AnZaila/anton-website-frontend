import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";

import { getJson } from "../api/client";
import type { Page, Post, PostKind } from "../api/types";
import { Cover } from "../components/Cover";
import { PageHeader } from "../components/PageHeader";
import { Pager } from "../components/Pager";
import { SearchField } from "../components/SearchField";
import { CardListSkeleton } from "../components/Skeletons";
import { EmptyBlock, ErrorBlock } from "../components/StateView";
import { useI18n } from "../i18n";
import { formatDate, useTitle } from "../utils/format";
import { lineClamp } from "../utils/lineClamp";
import { pageOf, withFilters, withPage } from "../utils/paging";

export function PostsPage() {
  const [params, setParams] = useSearchParams();
  const page = pageOf(params);
  const q = params.get("q") ?? "";
  const kind = params.get("kind") === "life" || params.get("kind") === "work" ? params.get("kind")! : "";
  const category = params.get("category") ?? "";
  const { locale, t, path } = useI18n();
  useTitle(t.posts);
  const categories = useQuery({
    queryKey: ["post-categories", "public"],
    queryFn: () => getJson<string[]>("/posts/categories"),
  });
  const query = useQuery({
    queryKey: ["posts", "public", q, kind, category, page],
    queryFn: () => {
      const search = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (q) search.set("q", q);
      if (kind) search.set("kind", kind);
      if (category) search.set("category", category);
      return getJson<Page<Post>>(`/posts?${search}`);
    },
  });
  const kindLabel = (value: PostKind) => (value === "life" ? t.lifePost : t.workPost);

  return (
    <Stack spacing={2}>
      <PageHeader title={t.posts} />
      <SearchField label={t.search} value={q} onChange={(value) => setParams(withFilters(params, { q: value }))} />
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Chip
          label={t.all}
          color={kind === "" ? "primary" : "default"}
          variant={kind === "" ? "filled" : "outlined"}
          onClick={() => setParams(withFilters(params, { kind: "" }))}
        />
        {(["life", "work"] as const).map((item) => (
          <Chip
            key={item}
            label={kindLabel(item)}
            color={kind === item ? "primary" : "default"}
            variant={kind === item ? "filled" : "outlined"}
            onClick={() => setParams(withFilters(params, { kind: item }))}
          />
        ))}
        {(categories.data ?? []).map((item) => (
          <Chip
            key={item}
            label={item}
            color={category === item ? "primary" : "default"}
            variant={category === item ? "filled" : "outlined"}
            onClick={() => setParams(withFilters(params, { category: category === item ? "" : item }))}
          />
        ))}
      </Stack>
      {query.isPending ? <CardListSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyBlock>{q || kind || category ? t.noMatches : t.noPosts}</EmptyBlock>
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
                  <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h6" sx={{ ...lineClamp(2), fontWeight: 600 }}>
                      {post.title}
                    </Typography>
                    <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                      {post.kind === "life" || post.kind === "work" ? (
                        <Chip size="small" label={kindLabel(post.kind)} />
                      ) : null}
                      {post.category ? <Chip size="small" variant="outlined" label={post.category} /> : null}
                      <Typography variant="body2" sx={{ color: "text.disabled" }}>
                        {formatDate(post.publishedAt, locale)}
                      </Typography>
                    </Stack>
                    <Typography sx={lineClamp(3)}>{post.summary}</Typography>
                  </Stack>
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
      {query.data ? (
        <Pager
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          onChange={(next) => setParams(withPage(params, next))}
        />
      ) : null}
    </Stack>
  );
}
