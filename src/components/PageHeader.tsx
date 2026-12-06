import Typography from '@mui/material/Typography';

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header>
      <Typography variant="h4" component="h1" gutterBottom>
        {title}
      </Typography>
      {description ? (
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {description}
        </Typography>
      ) : null}
    </header>
  );
}
