import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { migrations } from './migrations';

const DB_NAME = 'afterglow.db';

let instance: SQLiteDatabase | null = null;

/** Opens the database once and brings the schema up to date. */
export function getDb(): SQLiteDatabase {
  if (instance) return instance;
  const db = openDatabaseSync(DB_NAME);
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  migrate(db);
  instance = db;
  return db;
}

function migrate(db: SQLiteDatabase): void {
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let v = current; v < migrations.length; v++) {
    const sql = migrations[v];
    if (sql === undefined) break;
    db.withTransactionSync(() => {
      db.execSync(sql);
      db.execSync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
