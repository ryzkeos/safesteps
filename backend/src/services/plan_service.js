import { db } from '../db.js';
import { bad_request, not_found } from '../lib/api_error.js';
import { build_journey, get_node, get_path } from './tree_service.js';

function shape_plan(row) {
  return {
    id: row.id,
    node_id: row.node_id,
    title: row.title,
    snapshot: JSON.parse(row.snapshot),
    saved_at: row.created_at,
    in_tree: row.node_id !== null
  };
}

export function list_plans(user_id) {
  return db.prepare('SELECT * FROM saved_plans WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(user_id).map(shape_plan);
}

export function saved_node_ids(user_id) {
  return db.prepare('SELECT node_id FROM saved_plans WHERE user_id = ? AND node_id IS NOT NULL').all(user_id).map((row) => row.node_id);
}

export function save_plan(user_id, node_id) {
  const node = get_node(node_id);
  if (!node) throw not_found('We could not find that summary.');
  if (node.kind !== 'summary') throw bad_request('Only a summary at the end of a path can be saved.');
  const path = get_path(node_id);
  const journey = build_journey(path);
  const snapshot = {
    headline: node.body,
    path: path.map((item) => item.name),
    ...journey
  };
  const title = journey.situation ? `${journey.situation}: ${node.name}` : node.name;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO saved_plans (user_id, node_id, title, snapshot, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, node_id) DO UPDATE SET title = excluded.title, snapshot = excluded.snapshot, created_at = excluded.created_at`
  ).run(user_id, node_id, title, JSON.stringify(snapshot), now);
  return shape_plan(db.prepare('SELECT * FROM saved_plans WHERE user_id = ? AND node_id = ?').get(user_id, node_id));
}

export function remove_plan(user_id, plan_id) {
  const result = db.prepare('DELETE FROM saved_plans WHERE id = ? AND user_id = ?').run(plan_id, user_id);
  if (result.changes === 0) throw not_found('That plan is not in your list.');
}
