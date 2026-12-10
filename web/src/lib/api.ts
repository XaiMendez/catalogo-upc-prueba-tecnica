import { API_URL, JWT_SECRET } from './config';
import type { Category, Product, ProductInput, Subcategory } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detail?: string,
  ) {
    super(message);
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: Method;
  token?: string;
  body?: object;
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as { message?: string | string[]; detail?: string };
    const message = Array.isArray(data.message) ? data.message.join('; ') : data.message;
    return new ApiError(response.status, message ?? response.statusText, data.detail);
  } catch {
    return new ApiError(response.status, response.statusText || 'Error inesperado de la API');
  }
}

/**
 * Único punto de salida hacia la API. Siempre envía X-Jwt-Secret. El token va en
 * Authorization en las consultas (GET) y en el body (campo token) al crear, editar y eliminar.
 */
async function request<T>(path: string, { method = 'GET', token, body }: RequestOptions = {}) {
  const headers: Record<string, string> = {};
  if (JWT_SECRET) {
    headers['X-Jwt-Secret'] = JWT_SECRET;
  }
  let payload: string | undefined;
  if (method === 'GET') {
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } else {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify({ ...body, token });
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: payload,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con la API. Verifica que esté en marcha.');
  }
  if (!response.ok) {
    throw await toApiError(response);
  }
  return (await response.json()) as T;
}

export async function requestLogin(username: string, password: string): Promise<string> {
  const query = new URLSearchParams({ username, password }).toString();
  const { accessToken } = await request<{ accessToken: string }>(`/auth/login?${query}`);
  return accessToken;
}

export interface Api {
  listProducts: () => Promise<Product[]>;
  getProduct: (id: number) => Promise<Product>;
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: number, input: ProductInput) => Promise<Product>;
  deleteProduct: (id: number) => Promise<void>;
  listCategories: () => Promise<Category[]>;
  listSubcategories: (categoryCode: string) => Promise<Subcategory[]>;
}

/** Cliente con la sesión ya aplicada; ante un 401 avisa para cerrar la sesión. */
export function createApi(token: string, onUnauthorized: () => void): Api {
  async function call<T>(path: string, options: RequestOptions = {}): Promise<T> {
    try {
      return await request<T>(path, { ...options, token });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
      }
      throw error;
    }
  }

  return {
    listProducts: () => call<Product[]>('/products'),
    getProduct: (id) => call<Product>(`/products/${id}`),
    createProduct: (input) => call<Product>('/products', { method: 'POST', body: input }),
    updateProduct: (id, input) => call<Product>(`/products/${id}`, { method: 'PUT', body: input }),
    deleteProduct: async (id) => {
      await call<unknown>(`/products/${id}`, { method: 'DELETE' });
    },
    listCategories: () => call<Category[]>('/categories'),
    listSubcategories: (categoryCode) =>
      call<Subcategory[]>(`/categories/${encodeURIComponent(categoryCode)}/subcategories`),
  };
}
