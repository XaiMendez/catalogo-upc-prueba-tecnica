import { parseCsv } from './csv-parser';

describe('parseCsv', () => {
  it('separa filas y columnas', () => {
    expect(parseCsv('a,b\n1,2\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('respeta las comas dentro de comillas', () => {
    expect(parseCsv('1,"Galletas de Avena, Pasas y Miel 300g",x')).toEqual([
      ['1', 'Galletas de Avena, Pasas y Miel 300g', 'x'],
    ]);
  });

  it('interpreta las comillas escapadas', () => {
    expect(parseCsv('1,"Agua ""Premium"" Alcalina 600ml"')).toEqual([
      ['1', 'Agua "Premium" Alcalina 600ml'],
    ]);
  });

  it('acepta saltos de línea de Windows y omite líneas vacías', () => {
    expect(parseCsv('a,b\r\n\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('ignora la marca BOM al inicio', () => {
    expect(parseCsv('﻿Id,Name\n1,x')).toEqual([
      ['Id', 'Name'],
      ['1', 'x'],
    ]);
  });

  it('conserva los campos vacíos', () => {
    expect(parseCsv('1,,3')).toEqual([['1', '', '3']]);
  });

  it('falla si quedan comillas sin cerrar', () => {
    expect(() => parseCsv('1,"abierta')).toThrow('comillas sin cerrar');
  });
});
