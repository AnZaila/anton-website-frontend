import Pagination from '@mui/material/Pagination';

import { useI18n } from '../i18n';

export function Pager({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const { t } = useI18n();
  const count = Math.ceil(total / pageSize);
  if (count <= 1) return null;
  return (
    <Pagination
      count={count}
      page={Math.min(page, count)}
      color="primary"
      onChange={(_event, next) => onChange(next)}
      getItemAriaLabel={(type, pageNumber) => {
        if (type === 'previous') return t.prev;
        if (type === 'next') return t.next;
        return t.pageN(pageNumber ?? page);
      }}
    />
  );
}
