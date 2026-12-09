import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Product } from '../products/product.entity';
import { Category } from './category.entity';

@Entity({ name: 'subcategories' })
export class Subcategory {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code!: string;

  @Column({ name: 'category_code', type: 'varchar', length: 10 })
  categoryCode!: string;

  @ManyToOne(() => Category, (category) => category.subcategories, { nullable: false })
  @JoinColumn({ name: 'category_code', referencedColumnName: 'code' })
  category!: Relation<Category>;

  @OneToMany(() => Product, (product) => product.subcategory)
  products!: Product[];
}
