import { route } from '../lib/router.js';
import { send_json, read_json } from '../lib/http.js';
import { bad_request, conflict, not_found } from '../lib/api_error.js';
import { clean_text } from '../lib/validate.js';
import { db } from '../db.js';

const MAX_CONTACTS = 20;
const PHONE_PATTERN = /^[0-9+()\-\s]{7,30}$/;

function shape(row) {
  return { id: row.id, name: row.name, relationship: row.relationship || '', phone: row.phone, note: row.note || '', created_at: row.created_at };
}

function read_fields(body) {
  const name = clean_text(body.name, 60);
  const relationship = clean_text(body.relationship, 40);
  const phone = clean_text(body.phone, 30);
  const note = clean_text(body.note, 160);
  const fields = {};
  if (!name) fields.name = 'Enter a name.';
  if (!phone) fields.phone = 'Enter a phone number.';
  else if (!PHONE_PATTERN.test(phone)) fields.phone = 'Use digits, spaces, plus or dashes.';
  if (Object.keys(fields).length > 0) throw bad_request('Check the highlighted fields.', fields);
  return { name, relationship, phone, note };
}

function contact_id(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) throw bad_request('That contact id is not valid.');
  return id;
}

route('GET', '/api/contacts', ({ res, user }) => {
  const rows = db.prepare('SELECT * FROM my_contacts WHERE user_id = ? ORDER BY name COLLATE NOCASE, id').all(user.id);
  send_json(res, 200, { contacts: rows.map(shape), limit: MAX_CONTACTS });
});

route('POST', '/api/contacts', async ({ req, res, user }) => {
  const fields = read_fields(await read_json(req));
  const total = db.prepare('SELECT COUNT(*) AS total FROM my_contacts WHERE user_id = ?').get(user.id).total;
  if (total >= MAX_CONTACTS) throw conflict(`You can keep ${MAX_CONTACTS} contacts. Remove one first.`);
  const result = db
    .prepare('INSERT INTO my_contacts (user_id, name, relationship, phone, note, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(user.id, fields.name, fields.relationship || null, fields.phone, fields.note || null, new Date().toISOString());
  send_json(res, 201, { contact: shape(db.prepare('SELECT * FROM my_contacts WHERE id = ?').get(Number(result.lastInsertRowid))) });
});

route('PATCH', '/api/contacts/:id', async ({ req, res, user, params }) => {
  const id = contact_id(params);
  const fields = read_fields(await read_json(req));
  const result = db
    .prepare('UPDATE my_contacts SET name = ?, relationship = ?, phone = ?, note = ? WHERE id = ? AND user_id = ?')
    .run(fields.name, fields.relationship || null, fields.phone, fields.note || null, id, user.id);
  if (result.changes === 0) throw not_found('We could not find that contact.');
  send_json(res, 200, { contact: shape(db.prepare('SELECT * FROM my_contacts WHERE id = ?').get(id)) });
});

route('DELETE', '/api/contacts/:id', ({ res, user, params }) => {
  const result = db.prepare('DELETE FROM my_contacts WHERE id = ? AND user_id = ?').run(contact_id(params), user.id);
  if (result.changes === 0) throw not_found('We could not find that contact.');
  send_json(res, 200, { ok: true });
});
