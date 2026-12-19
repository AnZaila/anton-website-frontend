import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { getJson } from "../api/client";
import type { Post } from "../api/types";
import { BackToTop } from "../components/BackToTop";
import { Cover } from "../components/Cover";
import { RichText } from "../components/RichTextEditor";
import { ArticleSkeleton } from "../components/Skeletons";
import { ErrorBlock } from "../components/StateView";
import { useI18n } from "../i18n";
import { openLightbox } from "../store/lightbox";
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
    <Box sx={{ maxWidth: "72ch", mx: "auto", width: "100%" }}>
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
          <Box component="article" className="reveal-up">
            <Stack spacing={2} sx={{ mb: 3.5 }}>
              <Typography
                variant="h3"
                component="h1"
                sx={{ fontSize: { xs: "1.75rem", sm: "2.25rem" }, lineHeight: 1.2 }}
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
            <RichText text={query.data.content ?? ""} />
          </Box>
        ) : null}
      </Stack>
      {query.data ? <BackToTop /> : null}
    </Box>
  );
}
