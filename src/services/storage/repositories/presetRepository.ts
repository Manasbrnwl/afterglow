import { sanitizeStyle } from '@/services/display/style';
import type { DisplayPreset } from '@/types/display';

import { getDb } from '../db';

interface Row {
  id: string;
  name: string;
  style_json: string;
  created_at: number;
}

function parse(json: string) {
  try {
    return sanitizeStyle(JSON.parse(json));
  } catch {
    return sanitizeStyle(null);
  }
}

export const presetRepository = {
  list(): DisplayPreset[] {
    return getDb()
      .getAllSync<Row>('SELECT * FROM presets ORDER BY created_at ASC')
      .map((r) => ({ id: r.id, name: r.name, style: parse(r.style_json), builtIn: false }));
  },
  insert(p: DisplayPreset, createdAt: number): void {
    getDb().runSync(
      'INSERT INTO presets (id, name, style_json, created_at) VALUES (?, ?, ?, ?)',
      p.id,
      p.name,
      JSON.stringify(p.style),
      createdAt,
    );
  },
  remove(id: string): void {
    getDb().runSync('DELETE FROM presets WHERE id = ?', id);
  },
};
