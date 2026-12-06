import Typography from '@mui/material/Typography';

export function PageHeader({ title }: { title: string }) {
  return (
    <Typography variant="h4" component="h1" gutterBottom>
      {title}
    </Typography>
  );
}
