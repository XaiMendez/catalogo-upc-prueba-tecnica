'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { Alert } from '@/components/Alert';
import { useAuth } from '@/components/AuthProvider';
import { Field } from '@/components/Field';
import { errorMessage } from '@/lib/errors';

export default function LoginPage() {
  const { ready, user, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user) {
      router.replace('/products');
    }
  }, [ready, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(username.trim(), password);
      router.replace('/products');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <h1>Catálogo de productos UPC</h1>
      <p>Inicia sesión para consultar el catálogo.</p>
      <form onSubmit={(event) => void handleSubmit(event)} className="form">
        {error && <Alert kind="error">{error}</Alert>}
        <Field id="username" label="Usuario">
          <input
            id="username"
            type="email"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </Field>
        <Field id="password" label="Contraseña">
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </Field>
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>
    </main>
  );
}
