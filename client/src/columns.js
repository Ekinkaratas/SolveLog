export const COLUMNS = [{ id: 'backlog' }, { id: 'solved' }, { id: 'hinted' }, { id: 'failed' }];

export const COLUMN_IDS = COLUMNS.map(c => c.id);

export function columnTitle(id, t) {
  return t(`col.${id}`);
}

export function groupColumns(problems) {
  const cols = Object.fromEntries(COLUMN_IDS.map(id => [id, []]));
  [...problems]
    .sort((a, b) => a.position - b.position || a.id - b.id)
    .forEach(p => (cols[p.status] || cols.backlog).push(p.id));
  return cols;
}
