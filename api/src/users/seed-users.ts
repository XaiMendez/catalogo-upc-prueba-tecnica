import type { UserRole } from './user.entity';

/** Usuarios de prueba definidos por el enunciado de la prueba técnica. */
export const SEED_USERS: ReadonlyArray<{ username: string; password: string; role: UserRole }> = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: 'admin' },
  { username: 'manager@prueba.local', password: 'Manager123!', role: 'manager' },
];
