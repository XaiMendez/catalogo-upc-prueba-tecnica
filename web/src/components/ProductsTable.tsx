import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { Product } from '@/lib/types';

interface Props {
  products: Product[];
  canEdit: boolean;
  onDelete: (product: Product) => void;
}

export function ProductsTable({ products, canEdit, onDelete }: Props) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Productos del catálogo</caption>
        <thead>
          <tr>
            <th scope="col">Descripción</th>
            <th scope="col">UPC</th>
            <th scope="col">Categoría</th>
            <th scope="col">Subcategoría</th>
            <th scope="col">Alta</th>
            <th scope="col">Modificación</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>{product.upcDescription ?? <em>Sin descripción</em>}</td>
              <td className="mono">{product.upcCode}</td>
              <td>{product.categoryCode}</td>
              <td>{product.subCategoryCode}</td>
              <td>{formatDate(product.dateAdded)}</td>
              <td>{formatDate(product.updatedDate)}</td>
              <td>
                <div className="row-actions">
                  <Link href={`/products/${product.id}`}>Ver</Link>
                  {canEdit && (
                    <>
                      <Link href={`/products/${product.id}/edit`}>Editar</Link>
                      <button
                        type="button"
                        className="link danger"
                        onClick={() => onDelete(product)}
                      >
                        Eliminar
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
