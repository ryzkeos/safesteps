import { api } from './api.js';

export const create_node = (values) => api('POST', '/api/admin/nodes', { body: values }).then((data) => data.node);
export const update_node = (id, values) => api('PATCH', `/api/admin/nodes/${id}`, { body: values }).then((data) => data.node);
export const delete_node = (id) => api('DELETE', `/api/admin/nodes/${id}`);
export const move_node = (id, direction) => api('POST', `/api/admin/nodes/${id}/move`, { body: { direction } }).then((data) => data.moved);
export const fetch_users = () => api('GET', '/api/admin/users').then((data) => data.users);
export const set_user_role = (id, role) => api('PATCH', `/api/admin/users/${id}`, { body: { role } }).then((data) => data.user);
