import request from 'supertest';
import { bearer, createProductsApp, ISO_SECONDS, type ProductsApp } from './support/products-app';

describe('productos y catálogo: consulta y permisos (PostgreSQL real)', () => {
  let context: ProductsApp;
  let admin: string;
  let manager: string;
  const newProduct = { upcCode: '999999999991', categoryCode: 'BEB', subCategoryCode: 'BEB-JUG' };
  const http = (): ReturnType<ProductsApp['http']> => context.http();

  beforeAll(async () => {
    context = await createProductsApp('productos_upc_test_read');
    ({ admin, manager } = context);
  });

  afterAll(async () => {
    await context.close();
  });

  describe('autenticación', () => {
    it.each(['/products', '/products/1', '/categories', '/categories/BEB/subcategories'])(
      '401 sin token en GET %s',
      async (path) => {
        await request(http()).get(path).expect(401);
      },
    );

    it('401 con un token inválido', async () => {
      await request(http())
        .get('/products')
        .set(...bearer('basura'))
        .expect(401);
    });
  });

  describe('consulta (admin y manager)', () => {
    it('lista los 112 productos con el formato de la API', async () => {
      const response = await request(http())
        .get('/products')
        .set(...bearer(manager))
        .expect(200);

      expect(response.body).toHaveLength(112);
      expect(response.body[0]).toEqual({
        id: expect.any(Number),
        sourceId: expect.any(Number),
        upcCode: expect.stringMatching(/^\d{12}$/),
        upcDescription: expect.anything(),
        categoryCode: expect.any(String),
        subCategoryCode: expect.any(String),
        dateAdded: expect.stringMatching(ISO_SECONDS),
        updatedDate: expect.stringMatching(ISO_SECONDS),
        addedBy: expect.any(String),
        modifiedBy: expect.any(String),
      });
    });

    it('expone con 12 dígitos el UPC que empieza con cero', async () => {
      const response = await request(http())
        .get('/products')
        .set(...bearer(admin))
        .expect(200);
      const upcs: string[] = response.body.map((p: { upcCode: string }) => p.upcCode);
      expect(upcs).toContain('010433218194');
    });

    it('devuelve el detalle de un producto', async () => {
      const response = await request(http())
        .get('/products/1')
        .set(...bearer(manager))
        .expect(200);
      expect(response.body.id).toBe(1);
    });

    it('404 con mensaje claro si el id no existe y 400 si no es numérico', async () => {
      const missing = await request(http())
        .get('/products/999999')
        .set(...bearer(admin))
        .expect(404);
      expect(missing.body).toMatchObject({ statusCode: 404, message: 'Product 999999 not found' });
      expect(missing.body.path).toBe('/products/999999');
      await request(http())
        .get('/products/abc')
        .set(...bearer(admin))
        .expect(400);
    });

    it('lista 5 categorías y las subcategorías de una categoría', async () => {
      const categories = await request(http())
        .get('/categories')
        .set(...bearer(manager))
        .expect(200);
      expect(categories.body).toHaveLength(5);

      const subcategories = await request(http())
        .get('/categories/BEB/subcategories')
        .set(...bearer(manager))
        .expect(200);
      expect(subcategories.body.length).toBeGreaterThan(0);
      expect(
        subcategories.body.every((s: { categoryCode: string }) => s.categoryCode === 'BEB'),
      ).toBe(true);
    });

    it('404 si la categoría no existe', async () => {
      await request(http())
        .get('/categories/NOPE/subcategories')
        .set(...bearer(admin))
        .expect(404);
    });
  });

  describe('permisos del manager (403)', () => {
    it('no puede crear, editar ni eliminar', async () => {
      const auth = bearer(manager);
      await request(http())
        .post('/products')
        .set(...auth)
        .send(newProduct)
        .expect(403);
      await request(http())
        .put('/products/1')
        .set(...auth)
        .send(newProduct)
        .expect(403);
      await request(http())
        .patch('/products/1')
        .set(...auth)
        .send(newProduct)
        .expect(403);
      await request(http())
        .delete('/products/1')
        .set(...auth)
        .expect(403);
      await request(http())
        .get('/products/1/delete')
        .set(...auth)
        .expect(403);
      await request(http())
        .post('/products')
        .send({ ...newProduct, token: manager })
        .expect(403);
    });
  });
});
