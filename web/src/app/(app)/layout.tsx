'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { useAuth } from '@/components/AuthProvider';

/** Todo lo que cuelga de este grupo exige sesión; sin ella se vuelve al login. */
export default function AppLayout({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) {
      router.replace('/login');
    }
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <p className="status" role="status">
        Cargando…
      </p>
    );
  }
  return (
    <>
      <AppHeader />
      <main className="container">{children}</main>
    </>
  );
}
