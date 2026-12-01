import { db, transaction } from '../db.js';
import { config } from '../config.js';
import { hash_password } from '../services/password_service.js';
import { create_user, find_user_by_email } from '../services/user_service.js';
import { CATEGORIES, CONTACTS, HUB } from './tree_data.js';

export async function seed_admin() {
  if (find_user_by_email(config.seed_admin_email)) return false;
  const user = create_user({
    email: config.seed_admin_email,
    password_hash: await hash_password(config.seed_admin_password),
    first_name: 'John',
    last_name: 'Ruenz',
    role: 'admin'
  });
  return Boolean(user);
}

export function seed_tree() {
  if (db.prepare('SELECT COUNT(*) AS total FROM nodes').get().total > 0) return null;

  const insert = db.prepare('INSERT INTO nodes (parent_id, kind, name, depth, position, body, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const stamp = new Date().toISOString();
  const add = (parent_id, kind, name, depth, position, body = null, meta = {}) =>
    Number(insert.run(parent_id, kind, name, depth, position, body, JSON.stringify(meta), stamp).lastInsertRowid);

  const add_answers = (parent_id, depth, answers, question_text) => {
    answers.forEach((answer, index) => {
      const answer_id = add(parent_id, 'answer', answer.label, depth, index);
      if (answer.question) {
        const question_id = add(answer_id, 'question', answer.question, depth + 1, 0, answer.hint || null);
        add_answers(question_id, depth + 2, answer.answers);
        return;
      }
      const step_id = add(answer_id, 'step', answer.step.title, depth + 1, 0, answer.step.lines.join('\n'));
      let tail = step_id;
      let tail_depth = depth + 1;
      for (const key of answer.calls) {
        const contact = CONTACTS[key];
        const { name, note, ...meta } = contact;
        tail = add(tail, 'contact', name, tail_depth + 1, 0, note, meta);
        tail_depth += 1;
      }
      add(tail, 'summary', `${answer.step.title} Summary`, tail_depth + 1, 0, answer.sum);
    });
  };

  transaction(() => {
    const hub = add(null, 'hub', HUB.name, 1, 0, HUB.body);
    CATEGORIES.forEach((category, category_index) => {
      const category_id = add(hub, 'category', category.name, 2, category_index, category.body, { tone: category.tone });
      category.situations.forEach((situation, situation_index) => {
        const situation_id = add(category_id, 'situation', situation.name, 3, situation_index, situation.body, { severity: situation.severity });
        const question_id = add(situation_id, 'question', situation.question, 4, 0);
        add_answers(question_id, 5, situation.answers);
      });
    });
  });
  return db.prepare('SELECT COUNT(*) AS total FROM nodes').get().total;
}

export async function ensure_seed() {
  await seed_admin();
  seed_tree();
}
