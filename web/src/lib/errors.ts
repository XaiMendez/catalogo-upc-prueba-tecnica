import { ApiError } from './api';

const TRANSLATIONS: Record<string, string> = {
  'User does not exist': 'El usuario no existe.',
  'Incorrect password': 'La contraseña es incorrecta.',
  'Invalid JWT secret': 'El secreto JWT del Front no coincide con el de la API.',
  'Insufficient role': 'Tu rol no permite esta acción.',
};

/** Mensaje para el usuario; incluye el detalle técnico cuando la API lo envía (HU-02.10). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const message = TRANSLATIONS[error.message] ?? error.message;
    return error.detail ? `${message} Detalle técnico: ${error.detail}` : message;
  }
  return 'Ocurrió un error inesperado.';
}
