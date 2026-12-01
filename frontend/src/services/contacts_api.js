import { api } from './api.js';

export const fetch_contacts = () => api('GET', '/api/contacts');
export const create_contact = (values) => api('POST', '/api/contacts', { body: values }).then((data) => data.contact);
export const update_contact = (id, values) => api('PATCH', `/api/contacts/${id}`, { body: values }).then((data) => data.contact);
export const delete_contact = (id) => api('DELETE', `/api/contacts/${id}`);
