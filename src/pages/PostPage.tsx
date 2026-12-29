import { useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "react-router";

import { getJson } from "../api/client";
import type { Post } from "../api/types";
import { BackToTop } from "../components/BackToTop";
import { Cover } from "../components/Cover";
import { PostComments } from "../components/PostComments";
import { RichText } from "../components/RichTextEditor";
import { ArticleSkeleton } from "../components/Skeletons";
import { ErrorBlock } from "../components/StateView";
import { useI18n } from "../i18n";
import { openLightbox } from "../store/lightbox";
import { formatDate, useTitle } from "../utils/format";

export function PostPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const { locale, t, path } = useI18n();
  const query = useQuery({
    queryKey: ["post", id],
    queryFn: () => getJson<Post>(`/posts/${id}`),
  });
  useTitle(query.data?.title ?? t.posts);

  useEffect(() => {
    if (location.hash === "#comments" && !location.search.includes("comment=") && query.data) {
      const timer = window.setTimeout(() => {
        document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash, location.search, query.data]);

  return (
    <Box sx={{ maxWidth: "78ch", mx: "auto", width: "100%" }}>
      <Stack spacing={2.5}>
        <Button
          component={Link}
          to={path("/posts")}
          startIcon={<ArrowBackIcon />}
          color="inherit"
          sx={{ alignSelf: "flex-start", color: "text.secondary", "&:hover": { color: "text.primary" } }}
        >
          {t.backTo(t.posts)}
        </Button>
        {query.isPending ? <ArticleSkeleton /> : null}
        {query.isError ? (
          <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {query.data ? (
          <Card component="article" variant="outlined" className="reveal-up">
            <CardContent sx={{ p: { xs: 2.5, sm: 4.5 }, "&:last-child": { pb: { xs: 3, sm: 5 } } }}>
              <Stack spacing={2} sx={{ mb: 3 }}>
                <Typography
                  variant="h3"
                  component="h1"
                  sx={{ fontSize: { xs: "1.65rem", sm: "2.15rem" }, lineHeight: 1.2 }}
                >
                  {query.data.title}
                </Typography>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                  {query.data.tags.map((item) => (
                    <Chip key={item} size="small" variant="outlined" label={item} />
                  ))}
                  <Typography
                    variant="body2"
                    sx={{ color: "text.disabled", fontFamily: "var(--font-mono)", fontSize: "0.84rem" }}
                  >
                    {formatDate(query.data.publishedAt, locale)}
                  </Typography>
                </Stack>
                {query.data.coverUrl ? (
                  <Box
                    sx={{ pt: 0.5, cursor: "zoom-in" }}
                    onClick={(event) => {
                      const img = event.currentTarget.querySelector<HTMLImageElement>("img");
                      if (img) {
                        openLightbox([{ src: img.currentSrc || img.src, alt: query.data.title, sourceEl: img }], 0);
                      }
                    }}
                  >
                    <Cover src={query.data.coverUrl} title={query.data.title} wide />
                  </Box>
                ) : null}
              </Stack>
              <Divider sx={{ mb: 3 }} />
              <RichText text={query.data.content ?? ""} />
            </CardContent>
          </Card>
        ) : null}
        {query.data ? (
          <PostComments
            postId={query.data.id}
            likeCount={query.data.likeCount ?? 0}
            liked={Boolean(query.data.liked)}
          />
        ) : null}
      </Stack>
      {query.data ? <BackToTop /> : null}
    </Box>
  );
}
