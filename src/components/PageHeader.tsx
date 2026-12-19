import Typography from '@mui/material/Typography';

export function PageHeader({ title }: { title: string }) {
  return (
    <Typography
      variant="h4"
      component="h1"
      className="reveal-up"
      sx={{ fontSize: { xs: '1.75rem', sm: '2.1rem' }, mb: 0.5 }}
    >
      {title}
    </Typography>
  );
}
