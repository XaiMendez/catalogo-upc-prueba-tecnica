'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from './api';
import { errorMessage } from './errors';
import { parseId } from './format';
import type { Product } from './types';

interface ProductState {
  product: Product | null;
  error: string | null;
  loading: boolean;
}

/** Carga un producto por id; un id inexistente o inválido produce un mensaje claro (404). */
export function useProduct(rawId: string | undefined): ProductState {
  const { api } = useAuth();
  const [state, setState] = useState<ProductState>({ product: null, error: null, loading: true });

  useEffect(() => {
    if (!api) {
      return;
    }
    const id = parseId(rawId);
    if (id === null) {
      setState({ product: null, error: `El producto ${rawId} no existe.`, loading: false });
      return;
    }
    let active = true;
    api
      .getProduct(id)
      .then((product) => {
        if (active) {
          setState({ product, error: null, loading: false });
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          const error =
            caught instanceof ApiError && caught.status === 404
              ? `El producto ${id} no existe.`
              : errorMessage(caught);
          setState({ product: null, error, loading: false });
        }
      });
    return () => {
      active = false;
    };
  }, [api, rawId]);

  return state;
}
