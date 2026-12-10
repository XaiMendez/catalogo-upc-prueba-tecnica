import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ProductInputDto } from './product-input.dto';

const valid = { upcCode: '012345678905', categoryCode: 'BEB', subCategoryCode: 'BEB-JUG' };

function invalidFields(body: Record<string, unknown>): string[] {
  const dto = plainToInstance(ProductInputDto, body);
  return validateSync(dto).map((error) => error.property);
}

describe('ProductInputDto', () => {
  it('acepta lo mínimo obligatorio', () => {
    expect(invalidFields(valid)).toEqual([]);
  });

  it('acepta todos los campos que envía el formulario', () => {
    expect(
      invalidFields({
        ...valid,
        upcDescription: 'Jugo de naranja 1L',
        dateAdded: '2026-01-15T14:30:00Z',
        updatedDate: '2026-02-01T08:00:00Z',
        addedBy: 'admin@prueba.local',
        modifiedBy: 'admin@prueba.local',
      }),
    ).toEqual([]);
  });

  it.each(['upcCode', 'categoryCode', 'subCategoryCode'])('exige %s', (field) => {
    const body: Record<string, unknown> = { ...valid };
    delete body[field];
    expect(invalidFields(body)).toEqual([field]);
  });

  it.each(['', '123', '12345678901', '1234567890123', '12345678901a', ' 12345678901'])(
    'rechaza el UPC "%s"',
    (upcCode) => {
      expect(invalidFields({ ...valid, upcCode })).toEqual(['upcCode']);
    },
  );

  it('acepta un UPC enviado como número de 12 dígitos', () => {
    expect(invalidFields({ ...valid, upcCode: 123456789012 })).toEqual([]);
  });

  it('rechaza códigos vacíos', () => {
    expect(invalidFields({ ...valid, categoryCode: '', subCategoryCode: '' }).sort()).toEqual([
      'categoryCode',
      'subCategoryCode',
    ]);
  });

  it.each(['2026-02-30T10:00:00Z', 'ayer', '2026-01-15', '2026-01-15 14:30:00'])(
    'rechaza la fecha "%s"',
    (dateAdded) => {
      expect(invalidFields({ ...valid, dateAdded })).toEqual(['dateAdded']);
    },
  );
});
