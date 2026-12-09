// Read-only access to the demo shop's SQLite database, for checks the UI and
// API do not expose, such as "the order row was written with this email".
// Only works with ENV=local, where the shop runs on this machine.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface OrderItemRecord {
  readonly productId: number;
  readonly name: string;
  readonly unitPriceCents: number;
  readonly quantity: number;
}

export interface OrderRecord {
  readonly number: string;
  readonly email: string;
  readonly userId: number | null;
  readonly shippingMethod: string;
  readonly subtotalCents: number;
  readonly shippingCents: number;
  readonly totalCents: number;
  readonly cardBrand: string;
  readonly cardLast4: string;
  readonly status: string;
  readonly items: readonly OrderItemRecord[];
}

export interface UserRecord {
  readonly id: number;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly city: string;
  readonly zip: string;
}

type Row = Record<string, unknown>;

const num = (value: unknown): number => Number(value);
const str = (value: unknown): string => String(value);

export const defaultDatabasePath = (): string =>
  resolve(process.env.SHOP_DB_PATH?.trim() || 'demo-shop/.data/shop.db');

export class DBHelper {
  private readonly db: DatabaseSync;

  constructor(file: string = defaultDatabasePath()) {
    if (!existsSync(file)) {
      throw new Error(
        `Shop database not found at ${file}. DBHelper needs the local demo shop (ENV=local).`
      );
    }
    this.db = new DatabaseSync(file, { readOnly: true });
  }

  findOrder(number: string): OrderRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM orders WHERE number = ?')
      .get(number) as Row | undefined;
    return row && this.toOrder(row);
  }

  ordersByEmail(email: string): readonly OrderRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM orders WHERE email = ? COLLATE NOCASE ORDER BY id')
      .all(email) as Row[];
    return rows.map(row => this.toOrder(row));
  }

  countOrdersByEmail(email: string): number {
    const row = this.db
      .prepare('SELECT COUNT(*) AS n FROM orders WHERE email = ? COLLATE NOCASE')
      .get(email) as Row;
    return num(row.n);
  }

  findUser(email: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as Row | undefined;
    return (
      row && {
        id: num(row.id),
        email: str(row.email),
        firstName: str(row.first_name),
        lastName: str(row.last_name),
        city: str(row.city),
        zip: str(row.zip)
      }
    );
  }

  productStock(slug: string): number | undefined {
    const row = this.db
      .prepare('SELECT stock FROM products WHERE slug = ?')
      .get(slug) as Row | undefined;
    return row && num(row.stock);
  }

  close(): void {
    this.db.close();
  }

  private toOrder(row: Row): OrderRecord {
    const items = this.db
      .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid')
      .all(num(row.id)) as Row[];
    return {
      number: str(row.number),
      email: str(row.email),
      userId: row.user_id == null ? null : num(row.user_id),
      shippingMethod: str(row.shipping_method),
      subtotalCents: num(row.subtotal_cents),
      shippingCents: num(row.shipping_cents),
      totalCents: num(row.total_cents),
      cardBrand: str(row.card_brand),
      cardLast4: str(row.card_last4),
      status: str(row.status),
      items: items.map(item => ({
        productId: num(item.product_id),
        name: str(item.name),
        unitPriceCents: num(item.unit_price_cents),
        quantity: num(item.quantity)
      }))
    };
  }
}
