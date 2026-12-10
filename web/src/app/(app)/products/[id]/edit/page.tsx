'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Alert } from '@/components/Alert';
import { useAuth } from '@/components/AuthProvider';
import { ProductForm } from '@/components/ProductForm';
import { useProduct } from '@/lib/use-product';

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { product, error, loading } = useProduct(params.id);

  if (user?.role !== 'admin') {
    return (
      <>
        <Alert kind="error">Tu rol solo permite consultar productos.</Alert>
        <Link href="/products">Volver al listado</Link>
      </>
    );
  }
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
      <h1>Editar producto</h1>
      <ProductForm mode="edit" initial={product} />
    </section>
  );
}
