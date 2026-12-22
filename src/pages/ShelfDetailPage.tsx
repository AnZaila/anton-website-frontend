import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { getJson } from "../api/client";
import type { Anime, Game } from "../api/types";
import { AnimeDetail } from "../components/AnimeDetail";
import { GameDetail } from "../components/GameDetail";
import { DetailSkeleton } from "../components/Skeletons";
import { ErrorBlock } from "../components/StateView";
import { useI18n } from "../i18n";
import { useTitle } from "../utils/format";

export function ShelfDetailPage({ kind }: { kind: "game" | "anime" }) {
  const { id = "" } = useParams();
  const { t, path } = useI18n();
  const meta =
    kind === "game"
      ? { title: t.games, api: "/games" }
      : { title: t.anime, api: "/anime" };
  const query = useQuery({
    queryKey: [kind, id],
    queryFn: () => getJson<Game | Anime>(`${meta.api}/${id}`),
  });
  useTitle(query.data?.title ?? meta.title);
  const item = query.data;

  return (
    <Stack spacing={2.5}>
      <Button
        component={Link}
        to={path(meta.api)}
        startIcon={<ArrowBackIcon />}
        color="inherit"
        sx={{ alignSelf: "flex-start", color: "text.secondary", "&:hover": { color: "text.primary" } }}
      >
        {t.backTo(meta.title)}
      </Button>
      {query.isPending ? <DetailSkeleton /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {item && kind === "game" ? <GameDetail game={item as Game} /> : null}
      {item && kind === "anime" ? <AnimeDetail anime={item as Anime} /> : null}
    </Stack>
  );
}
