'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Alert } from '@/components/Alert';
import { useAuth } from '@/components/AuthProvider';
import { formatDate } from '@/lib/format';
import { useProduct } from '@/lib/use-product';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { product, error, loading } = useProduct(params.id);

  if (loading) {
    return <p role="status">Cargando producto…</p>;
  }
  if (!product) {
    return (
      <>
        <Alert kind="error">{error}</Alert>
        <Link href="/products">Volver al listado</Link>
      </>
    );
  }
  return (
    <section>
      <div className="toolbar">
        <h1>{product.upcDescription ?? `Producto ${product.id}`}</h1>
        {user?.role === 'admin' && (
          <Link href={`/products/${product.id}/edit`} className="button primary">
            Editar
          </Link>
        )}
      </div>
      <dl className="details">
        <dt>Código UPC</dt>
        <dd className="mono">{product.upcCode}</dd>
        <dt>Categoría</dt>
        <dd>{product.categoryCode}</dd>
        <dt>Subcategoría</dt>
        <dd>{product.subCategoryCode}</dd>
        <dt>Fecha de alta</dt>
        <dd>{formatDate(product.dateAdded)}</dd>
        <dt>Creado por</dt>
        <dd>{product.addedBy}</dd>
        <dt>Fecha de modificación</dt>
        <dd>{formatDate(product.updatedDate)}</dd>
        <dt>Modificado por</dt>
        <dd>{product.modifiedBy}</dd>
      </dl>
      <Link href="/products">Volver al listado</Link>
    </section>
  );
}
