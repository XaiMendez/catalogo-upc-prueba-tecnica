'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorMessage } from '@/lib/errors';
import type { Product } from '@/lib/types';
import { Alert } from './Alert';
import { useAuth } from './AuthProvider';
import { ConfirmDialog } from './ConfirmDialog';
import { ProductsTable } from './ProductsTable';

const NOTICES: Record<string, string> = {
  created: 'Producto creado correctamente.',
  updated: 'Producto actualizado correctamente.',
};

function matches(product: Product, query: string): boolean {
  const text = `${product.upcDescription ?? ''} ${product.upcCode} ${product.categoryCode} ${product.subCategoryCode}`;
  return text.toLowerCase().includes(query.toLowerCase());
}

export function ProductsView() {
  const { api, user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const canEdit = user?.role === 'admin';

  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(
    () => NOTICES[params.get('saved') ?? ''] ?? null,
  );
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!api) {
      return;
    }
    try {
      setProducts(await api.listProducts());
      setError(null);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  // Quita ?saved=... de la URL para que el aviso no reaparezca al recargar.
  useEffect(() => {
    if (params.get('saved')) {
      router.replace('/products', { scroll: false });
    }
  }, [params, router]);

  const visible = useMemo(
    () => (products ?? []).filter((product) => matches(product, query)),
    [products, query],
  );

  async function confirmDelete() {
    if (!api || !pendingDelete) {
      return;
    }
    setDeleting(true);
    try {
      await api.deleteProduct(pendingDelete.id);
      setNotice('Producto eliminado correctamente.');
      setPendingDelete(null);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section>
      <div className="toolbar">
        <h1>Productos</h1>
        {canEdit && (
          <Link href="/products/new" className="button primary">
            Nuevo producto
          </Link>
        )}
      </div>

      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}

      <div className="field search">
        <label htmlFor="search">Buscar por descripción, UPC, categoría o subcategoría</label>
        <input
          id="search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {products === null && !error && <p role="status">Cargando productos…</p>}
      {products !== null && (
        <>
          <p className="count" role="status">
            {visible.length} de {products.length} productos
          </p>
          <ProductsTable products={visible} canEdit={canEdit} onDelete={setPendingDelete} />
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Eliminar producto"
        message={`¿Seguro que quieres eliminar ${pendingDelete?.upcDescription ?? pendingDelete?.upcCode ?? 'este producto'}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
