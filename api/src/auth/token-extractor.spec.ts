import { extractToken, secretsMatch, stripBodyToken } from './token-extractor';

describe('extractToken', () => {
  it('lee el token del encabezado Authorization Bearer', () => {
    expect(extractToken({ headers: { authorization: 'Bearer abc.def.ghi' } })).toBe('abc.def.ghi');
  });

  it('acepta "bearer" en minúsculas y espacios alrededor', () => {
    expect(extractToken({ headers: { authorization: '  bearer   tok  ' } })).toBe('tok');
  });

  it('lee el token de body.token cuando no hay encabezado', () => {
    expect(extractToken({ headers: {}, body: { token: 'del-body', name: 'x' } })).toBe('del-body');
  });

  it('da prioridad al encabezado sobre el cuerpo', () => {
    expect(
      extractToken({ headers: { authorization: 'Bearer cabecera' }, body: { token: 'cuerpo' } }),
    ).toBe('cabecera');
  });

  it('usa el cuerpo si Authorization no es de tipo Bearer', () => {
    expect(
      extractToken({ headers: { authorization: 'Basic abc' }, body: { token: 'cuerpo' } }),
    ).toBe('cuerpo');
  });

  it.each([
    ['sin nada', { headers: {} }],
    ['cuerpo vacío', { headers: {}, body: {} }],
    ['body.token vacío', { headers: {}, body: { token: '' } }],
    ['body.token no es texto', { headers: {}, body: { token: 123 } }],
    ['Bearer sin valor', { headers: { authorization: 'Bearer ' } }],
    ['cuerpo que no es objeto', { headers: {}, body: 'texto' }],
  ])('devuelve undefined %s', (_name, source) => {
    expect(extractToken(source)).toBeUndefined();
  });
});

describe('stripBodyToken', () => {
  it('elimina token del cuerpo y conserva el resto', () => {
    const body = { token: 'x', name: 'Leche' };
    stripBodyToken(body);
    expect(body).toEqual({ name: 'Leche' });
  });

  it('no falla con cuerpos que no son objetos', () => {
    expect(() => stripBodyToken(undefined)).not.toThrow();
    expect(() => stripBodyToken('texto')).not.toThrow();
  });
});

describe('secretsMatch', () => {
  it('es verdadero solo cuando los valores son idénticos', () => {
    expect(secretsMatch('secreto-largo-123', 'secreto-largo-123')).toBe(true);
    expect(secretsMatch('secreto-largo-124', 'secreto-largo-123')).toBe(false);
    expect(secretsMatch('', 'secreto-largo-123')).toBe(false);
    expect(secretsMatch('secreto-largo-123-extra', 'secreto-largo-123')).toBe(false);
  });
});
