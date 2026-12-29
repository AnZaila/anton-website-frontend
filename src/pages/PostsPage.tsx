import ChatBubbleOutlineOutlinedIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import NorthEastRoundedIcon from "@mui/icons-material/NorthEastRounded";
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
import type { Page, Post } from "../api/types";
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
import { handleSpotlightMove } from "../utils/spotlight";

export function PostsPage() {
  const [params, setParams] = useSearchParams();
  const page = pageOf(params);
  const q = params.get("q") ?? "";
  const tag = params.get("tag") ?? "";
  const { locale, t, path } = useI18n();
  useTitle(t.posts);
  const query = useQuery({
    queryKey: ["posts", "public", q, tag, page],
    queryFn: () => {
      const search = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (q) search.set("q", q);
      if (tag) search.set("tag", tag);
      return getJson<Page<Post> & { tags: string[] }>(`/posts?${search}`);
    },
  });
  const tags = query.data?.tags ?? [];

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title={t.posts}
        count={query.data?.total}
        action={
          <SearchField label={t.search} value={q} onChange={(value) => setParams(withFilters(params, { q: value }))} />
        }
      />
      {tags.length > 0 ? (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Chip
            size="small"
            label={t.all}
            color={tag === "" ? "primary" : "default"}
            variant={tag === "" ? "filled" : "outlined"}
            onClick={() => setParams(withFilters(params, { tag: "" }))}
          />
          {tags.map((item) => (
            <Chip
              key={item}
              size="small"
              label={item}
              color={tag === item ? "primary" : "default"}
              variant={tag === item ? "filled" : "outlined"}
              onClick={() => setParams(withFilters(params, { tag: item }))}
            />
          ))}
        </Stack>
      ) : null}
      {query.isPending ? <CardListSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyBlock>{q || tag ? t.noMatches : t.noPosts}</EmptyBlock>
      ) : null}
      <Box
        className="reveal-up"
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gridAutoRows: "1fr",
          gap: 2,
        }}
      >
        {query.data?.items.map((post) => (
          <Card
            key={post.id}
            variant="outlined"
            className="interactive-card"
            onMouseMove={handleSpotlightMove}
            sx={{ height: "100%", display: "flex", flexDirection: "column" }}
          >
            <CardActionArea
              component={Link}
              to={path(`/posts/${post.id}`)}
              sx={{
                flex: 1,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                justifyContent: "flex-start",
              }}
            >
              <CardContent sx={{ p: 2.25, flex: 1, width: "100%", display: "flex" }}>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={2}
                  sx={{ width: "100%", alignItems: { md: "stretch" } }}
                >
                  <Box sx={{ width: { xs: "100%", md: 168 }, flexShrink: 0, alignSelf: { md: "center" } }}>
                    <Cover src={post.coverUrl} title={post.title} wide />
                  </Box>
                  <Stack spacing={0.85} sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                      <Typography variant="h6" sx={{ ...lineClamp(2), fontWeight: 600, fontSize: "1.05rem" }}>
                        {post.title}
                      </Typography>
                      <NorthEastRoundedIcon
                        className="hover-arrow"
                        sx={{ fontSize: 17, color: "text.secondary", flexShrink: 0, mt: 0.25 }}
                      />
                    </Stack>
                    {post.summary ? (
                      <Typography variant="body2" color="text.secondary" sx={lineClamp(2)}>
                        {post.summary}
                      </Typography>
                    ) : null}
                    <Stack
                      direction="row"
                      spacing={0.6}
                      useFlexGap
                      sx={{ flexWrap: "wrap", alignItems: "center", mt: "auto !important", pt: 0.5 }}
                    >
                      {post.tags.slice(0, 3).map((item) => (
                        <Chip key={item} size="small" variant="outlined" label={item} sx={{ height: 22, fontSize: "0.72rem" }} />
                      ))}
                      <Typography
                        variant="caption"
                        sx={{ color: "text.disabled", fontFamily: "var(--font-mono)" }}
                      >
                        {formatDate(post.publishedAt, locale)}
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", ml: "auto", color: "text.disabled", fontFamily: "var(--font-mono)" }}
                      >
                        <Stack direction="row" spacing={0.35} sx={{ alignItems: "center" }}>
                          <FavoriteBorderOutlinedIcon sx={{ fontSize: 13 }} />
                          <Typography variant="caption" sx={{ fontFamily: "var(--font-mono)" }}>
                            {post.likeCount ?? 0}
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.35} sx={{ alignItems: "center" }}>
                          <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 13 }} />
                          <Typography variant="caption" sx={{ fontFamily: "var(--font-mono)" }}>
                            {post.commentCount ?? 0}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Stack>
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
