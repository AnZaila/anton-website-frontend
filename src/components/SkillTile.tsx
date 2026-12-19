import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { mediaSrc } from '../api/client';
import type { Skill } from '../api/types';
import { handleSpotlightMove } from '../utils/spotlight';

export function SkillTile({ skill }: { skill: Skill }) {
  const body = (
    <Stack direction="row" spacing={1.5} sx={{ p: 1.35, alignItems: 'center', minWidth: 0, height: '100%' }}>
      <Box
        sx={{
          width: 40,
          height: 40,
          flexShrink: 0,
          borderRadius: 2.25,
          bgcolor: 'action.hover',
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          transition: 'transform 260ms var(--ease-out-expo)',
          '.interactive-card:hover &': { transform: 'scale(1.07)' },
        }}
      >
        {skill.iconUrl ? (
          <Box
            component="img"
            src={mediaSrc(skill.iconUrl)}
            alt=""
            sx={{ width: 26, height: 26, objectFit: 'contain' }}
          />
        ) : (
          <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 700 }}>
            {skill.name.slice(0, 1)}
          </Typography>
        )}
      </Box>
      <Stack spacing={0.15} sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            lineHeight: 1.3,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {skill.name}
        </Typography>
        {skill.category ? (
          <Typography
            variant="caption"
            color="text.disabled"
            sx={{
              lineHeight: 1.25,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {skill.category}
          </Typography>
        ) : null}
      </Stack>
      {skill.url ? (
        <NorthEastRoundedIcon
          className="hover-arrow"
          sx={{ fontSize: 15, color: 'text.secondary', flexShrink: 0 }}
        />
      ) : null}
    </Stack>
  );

  return (
    <Card
      variant="outlined"
      className="interactive-card"
      onMouseMove={handleSpotlightMove}
      sx={{ height: '100%' }}
    >
      {skill.url ? (
        <CardActionArea
          component="a"
          href={skill.url}
          target="_blank"
          rel="noreferrer"
          sx={{ height: '100%', display: 'block' }}
        >
          {body}
        </CardActionArea>
      ) : (
        body
      )}
    </Card>
  );
}
