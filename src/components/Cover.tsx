import { mediaSrc } from '../api/client';

export function Cover({
  src,
  title,
  wide = false,
}: {
  src: string;
  title: string;
  wide?: boolean;
}) {
  const shape = wide ? 'cover cover-wide' : 'cover cover-poster';
  if (!src) {
    return (
      <div className={`${shape} cover-empty`} aria-hidden="true">
        <span>{title.slice(0, 1) || '空'}</span>
      </div>
    );
  }
  return <img className={shape} src={mediaSrc(src)} alt="" />;
}
