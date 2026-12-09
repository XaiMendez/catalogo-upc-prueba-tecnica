import { hashPassword, verifyPassword } from './password-hasher';

describe('password hasher', () => {
  it('verifica la contraseña correcta', async () => {
    const stored = await hashPassword('Admin123!');
    await expect(verifyPassword('Admin123!', stored)).resolves.toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    const stored = await hashPassword('Admin123!');
    await expect(verifyPassword('admin123!', stored)).resolves.toBe(false);
  });

  it('genera un hash distinto en cada llamada (sal aleatoria)', async () => {
    expect(await hashPassword('Admin123!')).not.toBe(await hashPassword('Admin123!'));
  });

  it('no guarda la contraseña en claro y cabe en varchar(100)', async () => {
    const stored = await hashPassword('Manager123!');
    expect(stored).not.toContain('Manager123!');
    expect(stored.length).toBeLessThanOrEqual(100);
  });

  it('rechaza un valor almacenado con formato desconocido', async () => {
    await expect(verifyPassword('x', 'no-es-un-hash')).resolves.toBe(false);
    await expect(verifyPassword('x', 'bcrypt:a:b')).resolves.toBe(false);
  });
});
