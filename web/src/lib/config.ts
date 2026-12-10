// Next solo incrusta las variables escritas literalmente como process.env.NEXT_PUBLIC_*.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
export const JWT_SECRET = process.env.NEXT_PUBLIC_JWT_SECRET ?? '';
