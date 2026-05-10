import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { QueryPromise } from 'drizzle-orm/query-promise';
import * as schema from './schema';

// SQLite-style  / .then((__r) => __r[0]) shims so the existing call sites keep working
// against the Postgres driver. drizzle-orm/pg-core query builders all extend
// QueryPromise, so these prototype additions cover select/insert/update/delete.
type AnyProto = Record<string, unknown>;
const proto = QueryPromise.prototype as unknown as AnyProto;
if (typeof proto.all !== 'function') {
  proto.all = function (this: Promise<unknown[]>) {
    return this;
  };
}
if (typeof proto.get !== 'function') {
  proto.get = function <T>(this: Promise<T[]>): Promise<T | undefined> {
    return this.then((rows) => rows[0]);
  };
}
if (typeof proto.run !== 'function') {
  proto.run = function (this: Promise<unknown>) {
    return this;
  };
}

let dbInstance: ReturnType<typeof drizzle> | null = null;

export function getDb() {
  if (!dbInstance) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error('DATABASE_URL is not set. Add it to .env.local');
    }
    const sql = neon(url);
    dbInstance = drizzle(sql, { schema });
  }
  return dbInstance;
}
