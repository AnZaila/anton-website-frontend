import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import type { Project } from '../api/types';
import { useI18n } from '../i18n';
import { lineClamp } from '../utils/lineClamp';

export function ProjectCard({ project }: { project: Project }) {
  const { path } = useI18n();
  return (
    <Card variant="outlined" sx={{ height: '100%', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <CardActionArea
        component={Link}
        to={path(`/projects/${project.id}`)}
        sx={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <CardContent>
          <Typography variant="h6" sx={{ ...lineClamp(2), fontWeight: 600 }}>
            {project.name}
          </Typography>
          {project.summary ? (
            <Typography variant="body2" color="text.secondary" sx={lineClamp(3)}>
              {project.summary}
            </Typography>
          ) : null}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
