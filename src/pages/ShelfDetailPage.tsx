import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { getJson } from "../api/client";
import type { Anime, Game } from "../api/types";
import { Cover } from "../components/Cover";
import { DetailSkeleton } from "../components/Skeletons";
import { ErrorBlock } from "../components/StateView";
import {
  animeStatuses,
  formatScore,
  gameStatuses,
  labelOf,
  useTitle,
} from "../utils/format";

export function ShelfDetailPage({ kind }: { kind: "game" | "anime" }) {
  const { id = "" } = useParams();
  const meta =
    kind === "game"
      ? { title: "游戏", path: "/games", statuses: gameStatuses }
      : { title: "番剧", path: "/anime", statuses: animeStatuses };
  const query = useQuery({
    queryKey: [kind, id],
    queryFn: () => getJson<Game | Anime>(`${meta.path}/${id}`),
  });
  useTitle(query.data?.title ?? meta.title);
  const item = query.data;

  return (
    <Stack spacing={2}>
      <Button
        component={Link}
        to={meta.path}
        startIcon={<ArrowBackIcon />}
        sx={{ alignSelf: "flex-start" }}
      >
        返回{meta.title}
      </Button>
      {query.isPending ? <DetailSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {item ? (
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
              {labelOf(meta.statuses, item.status)}
            </Typography>
            {"platform" in item && item.platform ? (
              <Typography>平台 {item.platform}</Typography>
            ) : null}
            {"episodes" in item && item.episodes ? (
              <Typography>{item.episodes} 集</Typography>
            ) : null}
            {item.rating ? (
              <Typography>评分 {formatScore(item.rating)} / 10</Typography>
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
                打开链接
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
