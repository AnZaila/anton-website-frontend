import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import type { Project } from '../api/types';
import { useI18n } from '../i18n';
import { lineClamp } from '../utils/lineClamp';
import { handleSpotlightMove } from '../utils/spotlight';

export function ProjectCard({ project }: { project: Project }) {
  const { path } = useI18n();
  return (
    <Card
      variant="outlined"
      className="interactive-card"
      onMouseMove={handleSpotlightMove}
      sx={{ height: '100%', minWidth: 0, display: 'flex', flexDirection: 'column' }}
    >
      <CardActionArea
        component={Link}
        to={path(`/projects/${project.id}`)}
        sx={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <CardContent sx={{ flex: 1, width: '100%', display: 'flex', flexDirection: 'column', gap: 1.25, p: 2.25 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Typography variant="h6" sx={{ ...lineClamp(2), fontWeight: 600, fontSize: '1.05rem' }}>
              {project.name}
            </Typography>
            <NorthEastRoundedIcon
              className="hover-arrow"
              sx={{ fontSize: 18, color: 'text.secondary', flexShrink: 0, mt: 0.25 }}
            />
          </Stack>
          {project.summary ? (
            <Typography variant="body2" color="text.secondary" sx={lineClamp(3)}>
              {project.summary}
            </Typography>
          ) : null}
          {project.tags.length > 0 ? (
            <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap', mt: 'auto', pt: 0.5 }}>
              {project.tags.slice(0, 3).map((tag) => (
                <Chip
                  key={tag}
                  size="small"
                  variant="outlined"
                  label={tag}
                  sx={{ height: 22, fontSize: '0.72rem' }}
                />
              ))}
            </Stack>
          ) : null}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
