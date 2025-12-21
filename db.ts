import Dexie, { type EntityTable } from 'dexie';
import { Customer, Product, Receipt, Settings } from './types';

const db = new Dexie('AVAdminDB') as Dexie & {
  customers: EntityTable<Customer, 'id'>;
  products: EntityTable<Product, 'sku'>;
  sales: EntityTable<Receipt, 'id'>;
  settings: EntityTable<Settings & { id: string }, 'id'>;
};

db.version(2).stores({
  customers: 'id, name',
  products: 'sku, baseName, deleted',
  sales: '++id, receiptNumber, customerId, date, salesmanId',
  settings: 'id'
});

export { db };