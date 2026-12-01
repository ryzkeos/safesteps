import { h, text } from '../shared/dom.js';
import { format_date, format_number, full_name, or_placeholder } from '../shared/format.js';
import { fetch_users, set_user_role } from '../services/admin_api.js';
import { session } from '../state/session.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { confirm_dialog } from '../components/common/modal.js';
import { toast } from '../components/common/toast.js';
import { async_view } from '../components/common/async_view.js';
import { skeleton } from '../components/common/states.js';
import { table_wrapper } from '../components/common/table_wrapper.js';

function cell(value, { align, numeric } = {}) {
  const shown = value === null || value === undefined || value === '' ? 'Not Set' : String(value);
  return h('td', { 'data-align': align, class: numeric ? 'cell_numeric' : null }, h('span', { class: 'cell_text', title: shown }, shown));
}

function stat_card(label, value) {
  return h('div', { class: 'stat_card' }, h('span', { class: 'stat_card_label' }, text(label)), h('span', { class: 'stat_card_value' }, format_number(value)));
}

export function mount_users_page(container) {
  set_title('Manage Users');
  const me = session.get().user;
  const stats = h('div', { class: 'stat_row' });
  const body = h('div', { class: 'users_body' });
  const note = h('span', null);
  let reload = () => {};

  async function change_role(user) {
    const next = user.role === 'admin' ? 'user' : 'admin';
    const confirmed = await confirm_dialog({
      title: next === 'admin' ? 'Make Admin' : 'Make Regular User',
      message: next === 'admin' ? `${full_name(user)} will be able to edit the tree and manage users.` : `${full_name(user)} will no longer be able to edit the tree or manage users.`,
      confirm_label: next === 'admin' ? 'Make Admin' : 'Make User'
    });
    if (!confirmed) return;
    try {
      await set_user_role(user.id, next);
      toast(`${full_name(user)} is now ${next === 'admin' ? 'an admin' : 'a regular user'}.`);
      reload();
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  function show(users) {
    const admins = users.filter((user) => user.role === 'admin').length;
    stats.replaceChildren(stat_card('Total Users', users.length), stat_card('Admins', admins), stat_card('Regular Users', users.length - admins));
    note.textContent = text(users.length === 1 ? '1 user' : `${users.length} users`);
    const heads = [['Name', 'left'], ['Email', 'left'], ['City', 'left'], ['Role', null], ['Plans', null], ['Contacts', null], ['Joined', null], ['Action', null]];
    const head = h('tr', null, ...heads.map(([label, align]) => h('th', { scope: 'col', 'data-align': align }, text(label))));
    const rows = users.map((user) => {
      const self = user.id === me.id;
      const action = button({ label: user.role === 'admin' ? 'Make User' : 'Make Admin', variant: 'secondary', disabled: self, disabled_reason: self ? 'You cannot change your own role.' : undefined, on_click: () => change_role(user) });
      return h(
        'tr',
        null,
        cell(self ? `${full_name(user)} (You)` : full_name(user), { align: 'left' }),
        cell(user.email, { align: 'left' }),
        cell(or_placeholder(user.city), { align: 'left' }),
        h('td', null, h('span', { class: `chip chip_role chip_role_${user.role}` }, user.role === 'admin' ? 'Admin' : 'User')),
        cell(user.plan_count, { numeric: true }),
        cell(user.contact_count, { numeric: true }),
        cell(format_date(user.created_at)),
        h('td', null, h('div', { class: 'cell_actions' }, action))
      );
    });
    return table_wrapper({ label: 'Users', table: h('table', { class: 'data_table' }, h('thead', null, head), h('tbody', null, ...rows)) });
  }

  const view = async_view(body, {
    loader: fetch_users,
    render_loading: () => h('div', { class: 'skeleton_lines', role: 'status', 'aria-label': 'Loading users' }, skeleton(), skeleton(), skeleton(), skeleton('skeleton_short')),
    render: show
  });
  reload = view.reload;
  stats.replaceChildren(stat_card('Total Users', 0), stat_card('Admins', 0), stat_card('Regular Users', 0));

  container.replaceChildren(h('div', { class: 'page_stack' }, page_head({ title: 'Manage Users', subtitle: 'Decide who can edit the tree.' }), stats, h('section', { class: 'card', 'aria-label': 'Users' }, section_head({ title: 'Users', note }), body)));
  return () => view.destroy();
}
