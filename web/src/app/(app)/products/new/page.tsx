'use client';

import Link from 'next/link';
import { Alert } from '@/components/Alert';
import { useAuth } from '@/components/AuthProvider';
import { ProductForm } from '@/components/ProductForm';

export default function NewProductPage() {
  const { user } = useAuth();

  if (user?.role !== 'admin') {
    return (
      <>
        <Alert kind="error">Tu rol solo permite consultar productos.</Alert>
        <Link href="/products">Volver al listado</Link>
      </>
    );
  }
  return (
    <section>
      <h1>Nuevo producto</h1>
      <ProductForm mode="create" />
    </section>
  );
}
