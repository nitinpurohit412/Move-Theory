'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getDueCount, loadStore, PROGRESS_EVENT } from '@/lib/storage';

export default function NavReviewLink() {
  const [due, setDue] = useState(0);

  useEffect(() => {
    const refresh = () => setDue(getDueCount(loadStore()));

    refresh();
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener('storage', refresh);

    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return (
    <Link href="/review" className="nav-link">
      Review
      {due > 0 && <span className="nav-badge">{due}</span>}
    </Link>
  );
}