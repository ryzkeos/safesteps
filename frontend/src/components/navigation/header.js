import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { get_theme, toggle_theme } from '../../state/theme.js';
import { session, logout } from '../../state/session.js';
import { plans, reset_plans } from '../../state/plans.js';
import { call_link } from '../common/call_link.js';
import { EMERGENCY_NUMBER } from '../../shared/constants.js';
import { toast } from '../common/toast.js';
import { profile_menu } from './profile_menu.js';

export function create_header() {
  const brand = h('a', { class: 'brand', href: '/', data_link: true, 'aria-label': 'SafeSteps home' }, icon('tree'), h('span', { class: 'brand_name' }, 'SafeSteps'));

  const theme_button = h('button', { class: 'btn btn_ghost btn_icon', type: 'button' });
  const refresh_theme = () => {
    const dark = get_theme() === 'dark';
    const label = text(dark ? 'Switch To Light Theme' : 'Switch To Dark Theme');
    theme_button.setAttribute('aria-label', label);
    theme_button.title = label;
    theme_button.replaceChildren(icon(dark ? 'sun' : 'moon'));
  };
  theme_button.addEventListener('click', () => {
    toggle_theme();
    refresh_theme();
  });
  refresh_theme();

  const count_badge = h('span', { class: 'header_count', 'aria-hidden': 'true', hidden: true });
  const roster_link = h('a', { class: 'btn btn_ghost btn_icon header_count_link', href: '/plans', data_link: true }, icon('bookmark'), count_badge);

  const menu = profile_menu({
    on_logout: async () => {
      try {
        await logout();
        reset_plans();
      } catch (error) {
        toast(error.message, 'error');
      }
    }
  });

  const sos = call_link({ phone: EMERGENCY_NUMBER, label: `Call ${EMERGENCY_NUMBER}`, variant: 'danger', class: 'sos_link' });
  const tools = h('div', { class: 'header_tools' }, sos, theme_button, roster_link, menu.el);
  const el = h('header', { class: 'app_header' }, brand, tools);

  function update_user() {
    const { user } = session.get();
    if (user) menu.update(user);
  }

  function update_count() {
    const total = plans.get().items.length;
    const label = text(total === 1 ? 'My Plans, 1 Saved' : `My Plans, ${total} Saved`);
    roster_link.setAttribute('aria-label', label);
    roster_link.title = label;
    count_badge.hidden = total === 0;
    count_badge.textContent = String(total);
  }

  update_user();
  update_count();
  const unsubscribe = [session.subscribe(update_user), plans.subscribe(update_count)];

  return {
    el,
    destroy() {
      unsubscribe.forEach((stop) => stop());
      menu.destroy();
    }
  };
}
