import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { QueryFailedError } from 'typeorm';
import type { Subcategory } from '../catalog/subcategory.entity';
import type { ProductInputDto } from './product-input.dto';
import { formatUpc } from './product-response';
import type { Product } from './product.entity';
import { ProductsService } from './products.service';

const SUBCATEGORIES = [
  { code: 'BEB-JUG', categoryCode: 'BEB' },
  { code: 'LAC-LEC', categoryCode: 'LAC' },
] as Subcategory[];

const BASE: ProductInputDto = {
  upcCode: '000000000111',
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-JUG',
};

function build(initial: Partial<Product>[] = []): {
  service: ProductsService;
  rows: Product[];
  saveError: { current?: Error };
} {
  const rows = initial.map((row, index) => ({ id: index + 1, ...row }) as Product);
  const saveError: { current?: Error } = {};
  const products = {
    find: async () => [...rows],
    findOne: async ({ where }: { where: { id?: number; upcCode?: string } }) =>
      rows.find((row) =>
        where.id !== undefined
          ? row.id === where.id
          : formatUpc(String(row.upcCode)) === formatUpc(String(where.upcCode)),
      ) ?? null,
    create: (data: Partial<Product>) => ({ ...data }) as Product,
    save: async (product: Product) => {
      if (saveError.current) {
        throw saveError.current;
      }
      if (!product.id) {
        product.id = rows.length + 1;
        rows.push(product);
      }
      return product;
    },
    remove: async (product: Product) => {
      rows.splice(rows.indexOf(product), 1);
      return product;
    },
  } as unknown as Repository<Product>;
  const subcategories = {
    findOne: async ({ where }: { where: { code: string } }) =>
      SUBCATEGORIES.find((subcategory) => subcategory.code === where.code) ?? null,
  } as unknown as Repository<Subcategory>;
  return { service: new ProductsService(products, subcategories), rows, saveError };
}

const existing = (overrides: Partial<Product> = {}): Partial<Product> => ({
  sourceId: 5,
  upcCode: '222',
  upcDescription: 'Jugo',
  categoryCode: 'BEB',
  subcategoryCode: 'BEB-JUG',
  dateAdded: new Date('2026-01-15T14:30:00Z'),
  updatedDate: new Date('2026-01-16T10:00:00Z'),
  addedBy: 'carga@prueba.local',
  modifiedBy: 'carga@prueba.local',
  ...overrides,
});

describe('ProductsService', () => {
  describe('create', () => {
    it('crea el producto con fechas y usuario por defecto y lo expone con formato', async () => {
      const { service } = build();
      const created = await service.create(BASE, 'admin@prueba.local');

      expect(created).toMatchObject({
        upcCode: '000000000111',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-JUG',
        addedBy: 'admin@prueba.local',
        modifiedBy: 'admin@prueba.local',
        upcDescription: null,
      });
      expect(created.dateAdded).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    });

    it('respeta las fechas y usuarios que envía el formulario', async () => {
      const { service } = build();
      const created = await service.create(
        {
          ...BASE,
          dateAdded: '2026-01-15T14:30:00Z',
          updatedDate: '2026-01-16T10:00:00Z',
          addedBy: 'otro@prueba.local',
          modifiedBy: 'otro@prueba.local',
        },
        'admin@prueba.local',
      );

      expect(created).toMatchObject({
        dateAdded: '2026-01-15T14:30:00Z',
        updatedDate: '2026-01-16T10:00:00Z',
        addedBy: 'otro@prueba.local',
      });
    });

    it('rechaza una subcategoría que no pertenece a la categoría (400)', async () => {
      const { service } = build();
      await expect(
        service.create({ ...BASE, categoryCode: 'BEB', subCategoryCode: 'LAC-LEC' }, 'a'),
      ).rejects.toThrow('does not belong to category BEB');
    });

    it('rechaza una subcategoría inexistente (400)', async () => {
      const { service } = build();
      await expect(
        service.create({ ...BASE, subCategoryCode: 'NOPE' }, 'a'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rechaza un UPC repetido (409), también con ceros a la izquierda', async () => {
      const { service } = build([existing({ upcCode: '10433218194' })]);
      await expect(service.create({ ...BASE, upcCode: '010433218194' }, 'a')).rejects.toThrow(
        'UPC code 010433218194 already exists',
      );
    });

    it('convierte la violación UNIQUE de la base de datos en 409', async () => {
      const { service, saveError } = build();
      const error = new QueryFailedError('INSERT', [], new Error('duplicate'));
      (error as unknown as { driverError: { code: string } }).driverError = { code: '23505' };
      saveError.current = error;

      await expect(service.create(BASE, 'a')).rejects.toBeInstanceOf(ConflictException);
    });

    it('no oculta otros errores de la base de datos', async () => {
      const { service, saveError } = build();
      saveError.current = new Error('conexión perdida');
      await expect(service.create(BASE, 'a')).rejects.toThrow('conexión perdida');
    });
  });

  describe('update', () => {
    it('actualiza, conserva alta y autor y registra quién y cuándo modificó', async () => {
      const { service } = build([existing()]);
      const updated = await service.update(
        1,
        { ...BASE, upcCode: '000000000222', upcDescription: 'Jugo 1L' },
        'manager-admin@prueba.local',
      );

      expect(updated).toMatchObject({
        upcDescription: 'Jugo 1L',
        dateAdded: '2026-01-15T14:30:00Z',
        addedBy: 'carga@prueba.local',
        modifiedBy: 'manager-admin@prueba.local',
      });
      expect(updated.updatedDate).not.toBe('2026-01-16T10:00:00Z');
    });

    it('conserva la descripción si no se envía', async () => {
      const { service } = build([existing()]);
      const updated = await service.update(1, { ...BASE, upcCode: '000000000222' }, 'a');
      expect(updated.upcDescription).toBe('Jugo');
    });

    it('permite guardar con su mismo UPC', async () => {
      const { service } = build([existing()]);
      await expect(
        service.update(1, { ...BASE, upcCode: '000000000222' }, 'a'),
      ).resolves.toBeDefined();
    });

    it('rechaza el UPC de otro producto (409)', async () => {
      const { service } = build([existing(), existing({ upcCode: '333' })]);
      await expect(
        service.update(1, { ...BASE, upcCode: '000000000333' }, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('responde 404 si el producto no existe', async () => {
      const { service } = build();
      await expect(service.update(99, BASE, 'a')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findOne y remove', () => {
    it('devuelve el UPC con 12 dígitos', async () => {
      const { service } = build([existing({ upcCode: '10433218194' })]);
      expect((await service.findOne(1)).upcCode).toBe('010433218194');
    });

    it.each([99, 0, -1, 3_000_000_000])('responde 404 para el id %d', async (id) => {
      const { service } = build([existing()]);
      await expect(service.findOne(id)).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.remove(id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('elimina el producto', async () => {
      const { service, rows } = build([existing()]);
      await expect(service.remove(1)).resolves.toEqual({ id: 1, deleted: true });
      expect(rows).toHaveLength(0);
    });
  });
});
