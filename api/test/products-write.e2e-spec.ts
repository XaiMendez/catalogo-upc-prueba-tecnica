import request from 'supertest';
import { bearer, createProductsApp, ISO_SECONDS, type ProductsApp } from './support/products-app';

describe('productos: crear, editar y eliminar (PostgreSQL real)', () => {
  let context: ProductsApp;
  let admin: string;
  let created: { id: number; upcCode: string };
  const newProduct = { upcCode: '999999999991', categoryCode: 'BEB', subCategoryCode: 'BEB-JUG' };
  const http = (): ReturnType<ProductsApp['http']> => context.http();

  beforeAll(async () => {
    context = await createProductsApp('productos_upc_test_write');
    ({ admin } = context);
  });

  afterAll(async () => {
    await context.close();
  });

  describe('crear (admin, token en el body)', () => {
    it('201 y registra auditoría por defecto', async () => {
      const response = await request(http())
        .post('/products')
        .send({ ...newProduct, upcDescription: 'Producto de prueba', token: admin })
        .expect(201);

      created = response.body;
      expect(response.body).toMatchObject({
        upcCode: '999999999991',
        upcDescription: 'Producto de prueba',
        addedBy: 'admin@prueba.local',
        modifiedBy: 'admin@prueba.local',
      });
      expect(response.body.dateAdded).toMatch(ISO_SECONDS);
    });

    it('guarda las fechas y usuarios que envía el formulario', async () => {
      const response = await request(http())
        .post('/products')
        .send({
          ...newProduct,
          upcCode: '999999999992',
          dateAdded: '2026-03-01T12:00:00Z',
          updatedDate: '2026-03-02T12:00:00Z',
          addedBy: 'formulario@prueba.local',
          modifiedBy: 'formulario@prueba.local',
          token: admin,
        })
        .expect(201);
      expect(response.body).toMatchObject({
        dateAdded: '2026-03-01T12:00:00Z',
        updatedDate: '2026-03-02T12:00:00Z',
        addedBy: 'formulario@prueba.local',
      });
    });

    it('409 si el UPC ya existe', async () => {
      const response = await request(http())
        .post('/products')
        .send({ ...newProduct, token: admin })
        .expect(409);
      expect(response.body.message).toContain('already exists');
    });

    it('400 indicando qué campo falta', async () => {
      const response = await request(http())
        .post('/products')
        .send({ categoryCode: 'BEB', token: admin })
        .expect(400);
      const messages: string[] = response.body.message;
      expect(messages.join(' ')).toContain('upcCode');
      expect(messages.join(' ')).toContain('subCategoryCode');
    });

    it('400 si la subcategoría no pertenece a la categoría', async () => {
      const response = await request(http())
        .post('/products')
        .send({ ...newProduct, upcCode: '999999999993', categoryCode: 'LAC', token: admin })
        .expect(400);
      expect(response.body.message).toContain('does not belong to category LAC');
    });

    it('400 con una fecha inválida', async () => {
      await request(http())
        .post('/products')
        .send({
          ...newProduct,
          upcCode: '999999999994',
          dateAdded: '2026-02-30T10:00:00Z',
          token: admin,
        })
        .expect(400);
    });

    it('no existe ningún producto parcial tras los rechazos', async () => {
      const response = await request(http())
        .get('/products')
        .set(...bearer(admin))
        .expect(200);
      expect(response.body).toHaveLength(114);
    });
  });

  describe('editar y eliminar (admin)', () => {
    it('PUT actualiza y registra la modificación', async () => {
      const response = await request(http())
        .put(`/products/${created.id}`)
        .send({ ...newProduct, upcDescription: 'Editado', token: admin })
        .expect(200);
      expect(response.body).toMatchObject({ id: created.id, upcDescription: 'Editado' });
      expect(response.body.updatedDate).toMatch(ISO_SECONDS);
    });

    it('PATCH también actualiza', async () => {
      await request(http())
        .patch(`/products/${created.id}`)
        .send({ ...newProduct, upcDescription: 'Editado con PATCH', token: admin })
        .expect(200);
    });

    it('409 al editar con el UPC de otro producto', async () => {
      await request(http())
        .put(`/products/${created.id}`)
        .send({ ...newProduct, upcCode: '999999999992', token: admin })
        .expect(409);
    });

    it('400 al editar sin campos obligatorios y 404 si no existe', async () => {
      await request(http())
        .put(`/products/${created.id}`)
        .send({ upcDescription: 'sin códigos', token: admin })
        .expect(400);
      await request(http())
        .put('/products/999999')
        .send({ ...newProduct, token: admin })
        .expect(404);
    });

    it('DELETE con el token en el body elimina el producto', async () => {
      await request(http()).delete(`/products/${created.id}`).send({ token: admin }).expect(200);
      await request(http())
        .get(`/products/${created.id}`)
        .set(...bearer(admin))
        .expect(404);
    });

    it('GET /products/:id/delete elimina desde un enlace', async () => {
      const list = await request(http())
        .get('/products')
        .set(...bearer(admin))
        .expect(200);
      const last = list.body[list.body.length - 1];

      await request(http())
        .get(`/products/${last.id}/delete`)
        .set(...bearer(admin))
        .expect(200);
      await request(http())
        .get(`/products/${last.id}`)
        .set(...bearer(admin))
        .expect(404);
    });

    it('404 al eliminar un producto que no existe', async () => {
      await request(http()).delete('/products/999999').send({ token: admin }).expect(404);
      await request(http())
        .get('/products/999999/delete')
        .set(...bearer(admin))
        .expect(404);
    });
  });
});
