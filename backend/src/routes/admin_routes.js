import { route } from '../lib/router.js';
import { send_json, read_json } from '../lib/http.js';
import { bad_request, conflict, not_found } from '../lib/api_error.js';
import { db } from '../db.js';
import { create_node, delete_node, move_node, update_node } from '../services/tree_service.js';
import { find_user_by_id, public_user } from '../services/user_service.js';

const ADMIN = { role: 'admin' };

function node_id(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) throw bad_request('That item id is not valid.');
  return id;
}

route('POST', '/api/admin/nodes', async ({ req, res }) => {
  const body = await read_json(req);
  send_json(res, 201, { node: create_node(body) });
}, ADMIN);

route('PATCH', '/api/admin/nodes/:id', async ({ req, res, params }) => {
  const body = await read_json(req);
  send_json(res, 200, { node: update_node(node_id(params), body) });
}, ADMIN);

route('DELETE', '/api/admin/nodes/:id', ({ res, params }) => {
  send_json(res, 200, delete_node(node_id(params)));
}, ADMIN);

route('POST', '/api/admin/nodes/:id/move', async ({ req, res, params }) => {
  const body = await read_json(req);
  send_json(res, 200, { moved: move_node(node_id(params), body.direction) });
}, ADMIN);

route('GET', '/api/admin/users', ({ res }) => {
  const rows = db
    .prepare(
      `SELECT u.*, (SELECT COUNT(*) FROM saved_plans p WHERE p.user_id = u.id) AS plan_count,
              (SELECT COUNT(*) FROM my_contacts c WHERE c.user_id = u.id) AS contact_count
       FROM users u ORDER BY u.role, u.created_at`
    )
    .all();
  send_json(res, 200, { users: rows.map((row) => ({ ...public_user(row), plan_count: row.plan_count, contact_count: row.contact_count })) });
}, ADMIN);

route('PATCH', '/api/admin/users/:id', async ({ req, res, params, user }) => {
  const id = node_id(params);
  const body = await read_json(req);
  if (body.role !== 'admin' && body.role !== 'user') throw bad_request('Pick admin or user.', { role: 'Pick admin or user.' });
  const target = find_user_by_id(id);
  if (!target) throw not_found('We could not find that account.');
  if (target.id === user.id) throw conflict('You cannot change your own role.');
  if (target.role === 'admin' && body.role === 'user') {
    const admins = db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'").get().total;
    if (admins <= 1) throw conflict('At least one admin must remain.');
  }
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(body.role, id);
  send_json(res, 200, { user: public_user(find_user_by_id(id)) });
}, ADMIN);
