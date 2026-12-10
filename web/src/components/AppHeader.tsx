'use client';

import Link from 'next/link';
import { useAuth } from './AuthProvider';

export function AppHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <Link href="/products" className="brand">
        Catálogo UPC
      </Link>
      <div className="session">
        {user && (
          <span>
            {user.username} <span className="badge">{user.role}</span>
          </span>
        )}
        <button type="button" className="button" onClick={logout}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
