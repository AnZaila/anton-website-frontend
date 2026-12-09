import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { getJson } from "../api/client";
import type { Anime, Game } from "../api/types";
import { Cover } from "../components/Cover";
import { GameDetail } from "../components/GameDetail";
import { DetailSkeleton } from "../components/Skeletons";
import { ErrorBlock } from "../components/StateView";
import { statusText, useI18n } from "../i18n";
import { formatDate, formatScore, useTitle } from "../utils/format";

export function ShelfDetailPage({ kind }: { kind: "game" | "anime" }) {
  const { id = "" } = useParams();
  const { locale, t, path } = useI18n();
  const meta =
    kind === "game"
      ? { title: t.games, api: "/games", statuses: t.gameStatus }
      : { title: t.anime, api: "/anime", statuses: t.animeStatus };
  const query = useQuery({
    queryKey: [kind, id],
    queryFn: () => getJson<Game | Anime>(`${meta.api}/${id}`),
  });
  useTitle(query.data?.title ?? meta.title);
  const item = query.data;

  return (
    <Stack spacing={2}>
      <Button
        component={Link}
        to={path(meta.api)}
        startIcon={<ArrowBackIcon />}
        sx={{ alignSelf: "flex-start" }}
      >
        {t.backTo(meta.title)}
      </Button>
      {query.isPending ? <DetailSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {item && kind === "game" ? <GameDetail game={item as Game} /> : null}
      {item && kind === "anime" ? (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={3}
          sx={{ alignItems: "flex-start" }}
        >
          <Box sx={{ width: { xs: "100%", sm: 240 }, flexShrink: 0 }}>
            <Cover src={item.coverUrl} title={item.title} ratio="3 / 4" wide />
          </Box>
          <Stack spacing={1}>
            <Typography variant="h4" component="h1">
              {item.title}
            </Typography>
            <Typography color="text.secondary">
              {statusText(meta.statuses, item.status)}
            </Typography>
            {"platform" in item && item.platform ? (
              <Typography>{t.platform(item.platform)}</Typography>
            ) : null}
            {"episodes" in item && item.episodes ? (
              <Typography>{t.episodes(item.episodes)}</Typography>
            ) : null}
            {"episodes" in item && item.releasedAt ? (
              <Typography>
                {t.releaseDate} {formatDate(item.releasedAt, locale)}
              </Typography>
            ) : null}
            {"episodes" in item && item.tags.length > 0 ? (
              <Stack spacing={1}>
                <Typography variant="body2" color="text.secondary">
                  {t.tags}
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                  {item.tags.map((tag) => (
                    <Chip key={tag} label={tag} size="small" variant="outlined" />
                  ))}
                </Stack>
              </Stack>
            ) : null}
            {item.rating ? (
              <Typography>{t.rating(formatScore(item.rating))}</Typography>
            ) : null}
            {item.url ? (
              <Button
                component="a"
                href={item.url}
                target="_blank"
                rel="noreferrer"
                variant="contained"
                startIcon={<OpenInNewOutlinedIcon />}
                sx={{ alignSelf: "flex-start" }}
              >
                {t.openLink}
              </Button>
            ) : null}
            {item.description ? (
              <Typography sx={{ whiteSpace: "pre-wrap" }}>
                {item.description}
              </Typography>
            ) : null}
          </Stack>
        </Stack>
      ) : null}
    </Stack>
  );
}
