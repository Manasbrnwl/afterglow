import { migrations } from '../migrations';

describe('migrations', () => {
  it('creates the images table in v1', () => {
    expect(migrations[0]).toMatch(/CREATE TABLE IF NOT EXISTS images/);
  });

  it('contains no empty migration steps', () => {
    for (const sql of migrations) expect(sql.trim().length).toBeGreaterThan(0);
  });
});
