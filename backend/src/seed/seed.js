import { config } from '../config.js';
import { db } from '../db.js';
import { seed_admin, seed_tree } from './seed_runner.js';

const admin_created = await seed_admin();
console.log(admin_created ? `Admin created: John Ruenz, ${config.seed_admin_email}` : `Admin ${config.seed_admin_email} is ready.`);

const total = seed_tree();
if (total === null) {
  console.log('The tree is already loaded, nothing was added. Run npm run seed:reset first to start clean.');
} else {
  const levels = db.prepare('SELECT MAX(depth) AS levels FROM nodes').get().levels;
  const situations = db.prepare("SELECT COUNT(*) AS total FROM nodes WHERE kind = 'situation'").get().total;
  console.log(`Tree loaded: ${total} nodes across ${levels} levels, with ${situations} situations.`);
}
console.log(`Sign in with ${config.seed_admin_email} and the password ${config.seed_admin_password}`);
