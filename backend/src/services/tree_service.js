import { db, transaction } from '../db.js';
import { bad_request, conflict, not_found } from '../lib/api_error.js';
import { clean_text } from '../lib/validate.js';

export const KINDS = ['hub', 'category', 'situation', 'question', 'answer', 'step', 'contact', 'summary'];

export const CHILD_RULES = {
  hub: ['category'],
  category: ['situation', 'question', 'step', 'contact'],
  situation: ['question', 'step', 'contact', 'summary'],
  question: ['answer'],
  answer: ['question', 'step', 'contact', 'summary'],
  step: ['step', 'question', 'contact', 'summary'],
  contact: ['contact', 'step', 'summary'],
  summary: []
};

export const SEVERITIES = ['critical', 'urgent', 'minor'];
export const TONES = ['medical', 'fire', 'disaster', 'safety', 'road', 'home'];
const MAX_DEPTH = 14;
const PHONE_PATTERN = /^[0-9+()\-\s/,.A-Za-z]{2,40}$/;

const COLUMNS = `n.id, n.parent_id, n.kind, n.name, n.depth, n.position, n.body, n.meta, n.updated_at,
  (SELECT COUNT(*) FROM nodes c WHERE c.parent_id = n.id) AS child_count`;

export function shape_node(row) {
  return {
    id: row.id,
    parent_id: row.parent_id,
    kind: row.kind,
    name: row.name,
    depth: row.depth,
    position: row.position,
    body: row.body || '',
    child_count: row.child_count,
    updated_at: row.updated_at,
    meta: row.meta ? JSON.parse(row.meta) : {}
  };
}

export function get_root() {
  return get_roots()[0] || null;
}

export function get_roots() {
  return db
    .prepare(`SELECT ${COLUMNS} FROM nodes n WHERE n.parent_id IS NULL ORDER BY n.position, n.id`)
    .all()
    .map(shape_node);
}

export function get_node(id) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM nodes n WHERE n.id = ?`).get(id);
  return row ? shape_node(row) : null;
}

export function get_children(parent_id) {
  return db
    .prepare(`SELECT ${COLUMNS} FROM nodes n WHERE n.parent_id = ? ORDER BY n.position, n.id`)
    .all(parent_id)
    .map(shape_node);
}

export function get_path(id) {
  return db
    .prepare(
      `WITH RECURSIVE up(id, parent_id, kind, name, depth, body, meta) AS (
         SELECT id, parent_id, kind, name, depth, body, meta FROM nodes WHERE id = ?
         UNION ALL
         SELECT n.id, n.parent_id, n.kind, n.name, n.depth, n.body, n.meta FROM nodes n JOIN up u ON n.id = u.parent_id
       )
       SELECT id, kind, name, depth, body, meta FROM up ORDER BY depth`
    )
    .all(id)
    .map((row) => ({ id: row.id, kind: row.kind, name: row.name, depth: row.depth, body: row.body || '', meta: row.meta ? JSON.parse(row.meta) : {} }));
}

/** The decisions taken on the way down: questions with their answers, steps and contacts in order. */
export function build_journey(path) {
  const journey = { category: null, situation: null, severity: null, decisions: [], steps: [], contacts: [] };
  for (let index = 0; index < path.length; index += 1) {
    const item = path[index];
    if (item.kind === 'category') journey.category = item.name;
    if (item.kind === 'situation') {
      journey.situation = item.name;
      journey.severity = item.meta.severity || null;
    }
    if (item.kind === 'question') {
      const next = path[index + 1];
      journey.decisions.push({ question: item.name, answer: next && next.kind === 'answer' ? next.name : null });
    }
    if (item.kind === 'step') {
      journey.steps.push({ id: item.id, name: item.name, lines: item.body.split('\n').map((line) => line.trim()).filter(Boolean) });
    }
    if (item.kind === 'contact') {
      journey.contacts.push({
        id: item.id,
        name: item.name,
        phone: item.meta.phone || '',
        alt_phone: item.meta.alt_phone || '',
        hours: item.meta.hours || '',
        note: item.body
      });
    }
  }
  return journey;
}

export function get_node_details(id) {
  const node = get_node(id);
  if (!node) return null;
  const path = get_path(id);
  const sub = db
    .prepare(
      `WITH RECURSIVE sub(id, depth) AS (
         SELECT id, depth FROM nodes WHERE id = ?
         UNION ALL
         SELECT n.id, n.depth FROM nodes n JOIN sub s ON n.parent_id = s.id
       )
       SELECT COUNT(*) AS size, MAX(depth) AS deepest FROM sub`
    )
    .get(id);
  const siblings = db.prepare('SELECT COUNT(*) AS total FROM nodes WHERE parent_id IS ?').get(node.parent_id).total - 1;
  return {
    node,
    path: path.map(({ id: item_id, kind, name, depth }) => ({ id: item_id, kind, name, depth })),
    journey: build_journey(path),
    siblings,
    subtree_size: sub.size,
    height: sub.deepest - node.depth
  };
}

export function search_nodes(term, limit = 14) {
  const escaped = term.replace(/[\\%_]/g, (char) => `\\${char}`);
  const rows = db
    .prepare(
      `SELECT ${COLUMNS} FROM nodes n
       WHERE n.kind <> 'hub' AND n.kind <> 'summary' AND (n.name LIKE ? ESCAPE '\\' OR n.body LIKE ? ESCAPE '\\')
       ORDER BY CASE WHEN n.name LIKE ? ESCAPE '\\' THEN 0 ELSE 1 END, n.depth, n.name
       LIMIT ?`
    )
    .all(`%${escaped}%`, `%${escaped}%`, `${escaped}%`, limit)
    .map(shape_node);
  return rows.map((node) => ({ node, path: get_path(node.id).slice(0, -1).map((item) => item.name) }));
}

export function tree_stats() {
  const totals = db
    .prepare(
      `SELECT COUNT(*) AS nodes, MAX(depth) AS levels,
              SUM(CASE WHEN kind = 'category' THEN 1 ELSE 0 END) AS categories,
              SUM(CASE WHEN kind = 'situation' THEN 1 ELSE 0 END) AS situations,
              SUM(CASE WHEN kind = 'contact' THEN 1 ELSE 0 END) AS contacts,
              SUM(CASE WHEN kind = 'summary' THEN 1 ELSE 0 END) AS summaries
       FROM nodes`
    )
    .get();
  return {
    nodes: totals.nodes,
    levels: totals.levels || 0,
    categories: totals.categories || 0,
    situations: totals.situations || 0,
    contacts: totals.contacts || 0,
    summaries: totals.summaries || 0
  };
}

function clean_meta(kind, meta = {}) {
  const out = {};
  if (kind === 'category' && TONES.includes(meta.tone)) out.tone = meta.tone;
  if (kind === 'situation' && SEVERITIES.includes(meta.severity)) out.severity = meta.severity;
  if (kind === 'contact') {
    const phone = clean_text(meta.phone, 40);
    const alt_phone = clean_text(meta.alt_phone, 40);
    const hours = clean_text(meta.hours, 60);
    if (phone) out.phone = phone;
    if (alt_phone) out.alt_phone = alt_phone;
    if (hours) out.hours = hours;
  }
  return out;
}

function check_fields(kind, name, body, meta) {
  const fields = {};
  if (!name) fields.name = 'Enter a name for this item.';
  if (kind === 'contact') {
    if (!meta.phone) fields.phone = 'Enter a phone number.';
    else if (!PHONE_PATTERN.test(meta.phone)) fields.phone = 'Use digits, spaces, plus or dashes.';
    if (meta.alt_phone && !PHONE_PATTERN.test(meta.alt_phone)) fields.alt_phone = 'Use digits, spaces, plus or dashes.';
  }
  if ((kind === 'step' || kind === 'summary') && !body) fields.body = kind === 'step' ? 'Write at least one instruction.' : 'Write the summary advice.';
  if (Object.keys(fields).length > 0) throw bad_request('Check the highlighted fields.', fields);
}

export function create_node({ parent_id, kind, name, body, meta }) {
  const is_root = parent_id === null || parent_id === undefined || parent_id === '';
  const parent = is_root ? null : get_node(Number(parent_id));
  if (!is_root && !parent) throw not_found('We could not find the parent item.');
  if (!KINDS.includes(kind)) throw bad_request('Pick a valid type of item.', { kind: 'Pick a valid type.' });
  if (is_root) {
    if (kind !== 'hub') throw bad_request('Only a hub can go on the first level.', { kind: 'Only a hub can go on the first level.' });
  } else {
    if (kind === 'hub') throw bad_request('A hub can only go on the first level.', { kind: 'A hub can only go on the first level.' });
    if (!CHILD_RULES[parent.kind].includes(kind)) {
      throw bad_request(`A ${kind} cannot go under a ${parent.kind}.`, { kind: `A ${kind} cannot go under a ${parent.kind}.` });
    }
    if (parent.depth + 1 > MAX_DEPTH) throw bad_request(`The tree can be ${MAX_DEPTH} levels deep at most.`);
  }

  const clean_name = clean_text(name, 90);
  const clean_body = typeof body === 'string' ? body.replace(/\r/g, '').trim().slice(0, 1500) : '';
  const clean_meta_value = clean_meta(kind, meta);
  check_fields(kind, clean_name, clean_body, clean_meta_value);

  const parent_key = parent ? parent.id : null;
  const position = db
    .prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM nodes WHERE parent_id IS ?')
    .get(parent_key).next;
  const result = db
    .prepare('INSERT INTO nodes (parent_id, kind, name, depth, position, body, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(parent_key, kind, clean_name, parent ? parent.depth + 1 : 1, position, clean_body || null, JSON.stringify(clean_meta_value), new Date().toISOString());
  return get_node(Number(result.lastInsertRowid));
}

export function update_node(id, { name, body, meta }) {
  const node = get_node(id);
  if (!node) throw not_found();
  const clean_name = clean_text(name, 90);
  const clean_body = typeof body === 'string' ? body.replace(/\r/g, '').trim().slice(0, 1500) : '';
  const clean_meta_value = node.kind === 'hub' ? node.meta : clean_meta(node.kind, meta);
  check_fields(node.kind, clean_name, clean_body, clean_meta_value);
  db.prepare('UPDATE nodes SET name = ?, body = ?, meta = ?, updated_at = ? WHERE id = ?').run(
    clean_name,
    clean_body || null,
    JSON.stringify(clean_meta_value),
    new Date().toISOString(),
    id
  );
  return get_node(id);
}

export function delete_node(id) {
  const node = get_node(id);
  if (!node) throw not_found();
  if (node.kind === 'hub' && get_roots().length <= 1) throw conflict('The last first level item of the tree cannot be removed.');
  const removed = db
    .prepare(
      `WITH RECURSIVE sub(id) AS (SELECT id FROM nodes WHERE id = ? UNION ALL SELECT n.id FROM nodes n JOIN sub s ON n.parent_id = s.id)
       SELECT COUNT(*) AS total FROM sub`
    )
    .get(id).total;
  db.prepare('DELETE FROM nodes WHERE id = ?').run(id);
  return { removed, parent_id: node.parent_id };
}

export function move_node(id, direction) {
  const node = get_node(id);
  if (!node) throw not_found();
  if (direction !== 'up' && direction !== 'down') throw bad_request('Move up or down.');
  const siblings = db.prepare('SELECT id FROM nodes WHERE parent_id IS ? ORDER BY position, id').all(node.parent_id).map((row) => row.id);
  const index = siblings.indexOf(id);
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= siblings.length) return false;
  [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
  transaction(() => {
    siblings.forEach((sibling_id, position) => db.prepare('UPDATE nodes SET position = ? WHERE id = ?').run(position, sibling_id));
  });
  return true;
}
