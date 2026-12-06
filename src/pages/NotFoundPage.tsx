import { Link } from 'react-router';

import { useTitle } from '../utils/format';

export function NotFoundPage() {
  useTitle('没有这一页');
  return (
    <div className="wrap page-intro">
      <h1>没有这一页</h1>
      <p>
        <Link className="back-link" to="/">
          回主页
        </Link>
      </p>
    </div>
  );
}
