'use client';

import { Suspense } from 'react';
import { ProductsView } from '@/components/ProductsView';

export default function ProductsPage() {
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <ProductsView />
    </Suspense>
  );
}
