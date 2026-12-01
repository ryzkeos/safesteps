import { config } from '../config.js';
import { db } from '../db.js';

const count = (sql) => db.prepare(sql).get().total;
console.log(`Database: ${config.db_path}`);
console.log(`Users: ${count('SELECT COUNT(*) AS total FROM users')} (admins ${count("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'")})`);
console.log(`Tree nodes: ${count('SELECT COUNT(*) AS total FROM nodes')}, deepest level ${db.prepare('SELECT MAX(depth) AS d FROM nodes').get().d ?? 0}`);
console.log(`Saved plans: ${count('SELECT COUNT(*) AS total FROM saved_plans')}, personal contacts: ${count('SELECT COUNT(*) AS total FROM my_contacts')}`);
