import type { SessionUser } from './types';

const TOKEN_KEY = 'catalogo.token';

// El token vive en localStorage porque así lo pide la prueba (mantiene la sesión al recargar).
export function loadToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Sin almacenamiento disponible la sesión dura solo mientras la pestaña siga abierta.
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nada que limpiar.
  }
}

/**
 * Lee usuario y rol del payload solo para adaptar la interfaz. No es una verificación:
 * la API valida la firma y el rol en cada petición.
 */
export function decodeUser(token: string): SessionUser | null {
  try {
    const payload = token.split('.')[1];
    const binary = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes)) as {
      username?: unknown;
      role?: unknown;
    };
    if (typeof data.username === 'string' && (data.role === 'admin' || data.role === 'manager')) {
      return { username: data.username, role: data.role };
    }
  } catch {
    // Token con formato inesperado: se trata como sesión inválida.
  }
  return null;
}
