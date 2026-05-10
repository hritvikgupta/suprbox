import 'drizzle-orm/query-promise';

declare module 'drizzle-orm/query-promise' {
  interface QueryPromise<T> {
    /** SQLite-style alias: returns the array of rows. */
    all(): Promise<T extends Array<infer R> ? R[] : T[]>;
    /** SQLite-style alias: returns the first row or undefined. */
    get(): Promise<T extends Array<infer R> ? R | undefined : T | undefined>;
    /** SQLite-style alias: awaits and discards the result. */
    run(): Promise<T>;
  }
}
