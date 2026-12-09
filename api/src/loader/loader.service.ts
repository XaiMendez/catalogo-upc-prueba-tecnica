import { readFile } from 'node:fs/promises';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { hashPassword } from '../users/password-hasher';
import { SEED_USERS } from '../users/seed-users';
import type { LoadSummary } from './load-summary';
import {
  insertCategories,
  insertSubcategories,
  insertUsers,
  upsertProducts,
} from './loader.queries';
import { prepareLoad } from './prepare-load';

@Injectable()
export class LoaderService {
  constructor(private readonly dataSource: DataSource) {}

  async loadFile(csvPath: string): Promise<LoadSummary> {
    return this.load(await readFile(csvPath, 'utf-8'));
  }

  /** Toda la carga corre en una transacción y se puede repetir sin duplicar datos. */
  async load(csvText: string): Promise<LoadSummary> {
    const plan = prepareLoad(csvText);
    const users = await Promise.all(
      SEED_USERS.map(async ({ username, password, role }) => ({
        username,
        role,
        passwordHash: await hashPassword(password),
      })),
    );
    const categoryCodes = [...new Set(plan.products.map((p) => p.categoryCode))];
    const subcategories = [
      ...new Map(
        plan.products.map((p) => [
          p.subcategoryCode,
          { code: p.subcategoryCode, categoryCode: p.categoryCode },
        ]),
      ).values(),
    ];

    return this.dataSource.transaction(async (manager) => ({
      totalRows: plan.totalRows,
      categories: { created: await insertCategories(manager, categoryCodes) },
      subcategories: { created: await insertSubcategories(manager, subcategories) },
      products: await upsertProducts(manager, plan.products),
      users: { created: await insertUsers(manager, users) },
      rejected: plan.rejected,
      duplicates: plan.duplicates,
      warnings: plan.products.flatMap((p) =>
        p.warnings.map((message) => ({ sourceId: p.sourceId, message })),
      ),
    }));
  }
}
