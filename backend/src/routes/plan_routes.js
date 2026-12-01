import { route } from '../lib/router.js';
import { send_json, read_json } from '../lib/http.js';
import { bad_request } from '../lib/api_error.js';
import { list_plans, remove_plan, save_plan, saved_node_ids } from '../services/plan_service.js';

route('GET', '/api/plans', ({ res, user }) => {
  send_json(res, 200, { plans: list_plans(user.id), saved_node_ids: saved_node_ids(user.id) });
});

route('POST', '/api/plans', async ({ req, res, user }) => {
  const body = await read_json(req);
  const node_id = Number(body.node_id);
  if (!Number.isInteger(node_id) || node_id < 1) throw bad_request('Open a summary in the tree first.');
  send_json(res, 201, { plan: save_plan(user.id, node_id) });
});

route('DELETE', '/api/plans/:id', ({ res, user, params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) throw bad_request('That plan id is not valid.');
  remove_plan(user.id, id);
  send_json(res, 200, { ok: true });
});
