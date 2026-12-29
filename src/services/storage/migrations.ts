/**
 * Ordered, append-only schema migrations. Never edit a shipped migration;
 * add a new one. Index + 1 === the `user_version` it upgrades to.
 */
export const migrations: readonly string[] = [
  // v1: image library
  `CREATE TABLE IF NOT EXISTS images (
     id             TEXT PRIMARY KEY NOT NULL,
     original_name  TEXT,
     file_uri       TEXT NOT NULL,
     thumb_uri      TEXT NOT NULL,
     blur_uri       TEXT NOT NULL,
     width          INTEGER NOT NULL,
     height         INTEGER NOT NULL,
     fit            TEXT NOT NULL DEFAULT 'cover',
     transform_json TEXT NOT NULL DEFAULT '{"scale":1,"tx":0,"ty":0}',
     last_used_at   INTEGER NOT NULL,
     created_at     INTEGER NOT NULL
   );
   CREATE INDEX IF NOT EXISTS idx_images_last_used ON images(last_used_at DESC);`,
  // v2: local music library + lyrics library
  `CREATE TABLE IF NOT EXISTS tracks (
     id          TEXT PRIMARY KEY NOT NULL,
     title       TEXT NOT NULL,
     artist      TEXT,
     file_uri    TEXT NOT NULL,
     duration_ms INTEGER,
     created_at  INTEGER NOT NULL
   );
   CREATE TABLE IF NOT EXISTS lyrics (
     id             TEXT PRIMARY KEY NOT NULL,
     track_key      TEXT NOT NULL UNIQUE,
     title          TEXT NOT NULL,
     artist         TEXT,
     raw            TEXT NOT NULL,
     user_offset_ms INTEGER NOT NULL DEFAULT 0,
     created_at     INTEGER NOT NULL
   );`,
  // v3: saved display presets
  `CREATE TABLE IF NOT EXISTS presets (
     id          TEXT PRIMARY KEY NOT NULL,
     name        TEXT NOT NULL,
     style_json  TEXT NOT NULL,
     created_at  INTEGER NOT NULL
   );`,
];
