import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { mediaSrc } from '../api/client';
import type { Skill } from '../api/types';

export function SkillTile({ skill }: { skill: Skill }) {
  const body = (
    <>
      <Box
        sx={{
          aspectRatio: '1 / 1',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {skill.iconUrl ? (
          <Box
            component="img"
            src={mediaSrc(skill.iconUrl)}
            alt=""
            sx={{ width: '72%', height: '72%', objectFit: 'contain' }}
          />
        ) : (
          <Typography variant="h5" color="text.secondary">
            {skill.name.slice(0, 1)}
          </Typography>
        )}
      </Box>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'center', px: 1, pb: 1.5 }}>
        <Typography variant="body2">{skill.name}</Typography>
        {skill.url ? (
          <OpenInNewOutlinedIcon
            sx={{
              fontSize: 14,
              color: 'text.secondary',
              opacity: 0,
              transition: 'opacity 150ms ease',
              '.MuiCard-root:hover &, .MuiCard-root:focus-within &': { opacity: 1 },
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }}
          />
        ) : null}
      </Stack>
    </>
  );
  return (
    <Card variant="outlined" sx={{ height: '100%', bgcolor: skill.iconUrl ? 'transparent' : 'background.paper' }}>
      {skill.url ? (
        <CardActionArea component="a" href={skill.url} target="_blank" rel="noreferrer" sx={{ height: '100%' }}>
          {body}
        </CardActionArea>
      ) : (
        body
      )}
    </Card>
  );
}
