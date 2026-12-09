import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Subcategory } from '../catalog/subcategory.entity';

@Entity({ name: 'products' })
export class Product {
  @PrimaryGeneratedColumn('identity', { name: 'id' })
  id!: number;

  @Column({ name: 'source_id', type: 'int', nullable: true })
  sourceId!: number | null;

  /** bigint llega como string desde pg; la API lo expone con 12 dígitos. */
  @Column({ name: 'upc_code', type: 'bigint' })
  upcCode!: string;

  @Column({ name: 'upc_description', type: 'text', nullable: true })
  upcDescription!: string | null;

  @Column({ name: 'category_code', type: 'varchar', length: 10 })
  categoryCode!: string;

  @Column({ name: 'subcategory_code', type: 'varchar', length: 20 })
  subcategoryCode!: string;

  @Column({ name: 'date_added', type: 'timestamptz' })
  dateAdded!: Date;

  @Column({ name: 'updated_date', type: 'timestamptz' })
  updatedDate!: Date;

  @Column({ name: 'added_by', type: 'varchar', length: 100 })
  addedBy!: string;

  @Column({ name: 'modified_by', type: 'varchar', length: 100 })
  modifiedBy!: string;

  @ManyToOne(() => Subcategory, (subcategory) => subcategory.products, { nullable: false })
  @JoinColumn({ name: 'subcategory_code', referencedColumnName: 'code' })
  subcategory!: Relation<Subcategory>;
}
