import { api } from './api.js';

export const fetch_plans = () => api('GET', '/api/plans');
export const create_plan = (node_id) => api('POST', '/api/plans', { body: { node_id } }).then((data) => data.plan);
export const delete_plan = (id) => api('DELETE', `/api/plans/${id}`);
