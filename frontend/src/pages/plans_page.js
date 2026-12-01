import { h, text } from '../shared/dom.js';
import { icon } from '../shared/icons.js';
import { format_date, format_number } from '../shared/format.js';
import { load_plans, plans, remove_plan } from '../state/plans.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { confirm_dialog } from '../components/common/modal.js';
import { toast } from '../components/common/toast.js';
import { async_view } from '../components/common/async_view.js';
import { empty_state, skeleton } from '../components/common/states.js';
import { journey_view, severity_chip } from '../components/tree/journey_view.js';

function plan_card(plan, memory) {
  const snap = plan.snapshot;
  const detail_id = `plan_detail_${plan.id}`;
  const detail = h('div', { class: 'plan_detail', id: detail_id, hidden: true }, ...journey_view({ journey: snap, headline: snap.headline, memory, key_prefix: `p${plan.id}`, final: true }));
  const toggle = button({ label: 'Show Plan', icon: 'chevron_down', variant: 'primary', attrs: { 'aria-expanded': 'false', 'aria-controls': detail_id } });
  toggle.addEventListener('click', () => {
    const open = detail.hidden;
    detail.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.btn_label').textContent = text(open ? 'Hide Plan' : 'Show Plan');
    toggle.classList.toggle('is_flipped', open);
  });
  const remove = button({ label: `Remove ${plan.title}`, icon: 'trash', variant: 'ghost', icon_only: true, class: 'btn_danger_text' });
  remove.addEventListener('click', async () => {
    const confirmed = await confirm_dialog({ title: 'Remove Plan', message: `${plan.title} will be removed from My Plans.`, confirm_label: 'Remove Plan', danger: true });
    if (!confirmed) return;
    try {
      await remove_plan(plan.id);
      toast('The plan was removed.');
    } catch (error) {
      toast(error.message, 'error');
    }
  });
  return h(
    'article',
    { class: 'card plan_card', 'aria-label': plan.title },
    h('div', { class: 'plan_card_head' }, h('div', { class: 'plan_card_text' }, h('span', { class: 'journey_kicker' }, text(snap.category || 'Emergency')), h('h3', { class: 'plan_card_title', title: plan.title }, snap.situation ? text(snap.situation) : text(plan.title)), h('span', { class: 'plan_card_meta' }, `Saved ${format_date(plan.saved_at)}`)), h('div', { class: 'plan_card_side' }, severity_chip(snap.severity), remove)),
    h('p', { class: 'plan_card_headline' }, snap.headline),
    h('div', { class: 'row' }, toggle),
    detail
  );
}

export function mount_plans_page(container) {
  set_title('My Plans');
  const memory = new Map();
  const body = h('div', { class: 'plan_grid' });
  const note = h('span', null);
  let ready = false;

  function show(items) {
    note.textContent = text(items.length === 1 ? '1 plan' : `${format_number(items.length)} plans`);
    if (items.length === 0) {
      return empty_state({ icon: 'bookmark', title: 'No Saved Plans Yet', body: 'Walk through the tree to a summary, then save the plan to keep it here.', action: button({ label: 'Open Tree', icon: 'tree', variant: 'primary', href: '/' }) });
    }
    return h('div', { class: 'plan_grid' }, ...items.map((plan) => plan_card(plan, memory)));
  }

  const view = async_view(body, {
    loader: async () => {
      await load_plans();
      return plans.get().items;
    },
    render_loading: () => h('div', { class: 'skeleton_lines', role: 'status', 'aria-label': 'Loading your plans' }, skeleton(), skeleton(), skeleton('skeleton_short')),
    render: (items) => {
      ready = true;
      return show(items);
    }
  });

  const stop = plans.subscribe((state) => {
    if (ready && state.status === 'ready') body.replaceChildren(show(state.items));
  });

  container.replaceChildren(
    h('div', { class: 'page_stack' }, page_head({ title: 'My Plans', subtitle: 'Plans you saved from the tree, ready when you need them.', actions: button({ label: 'Open Tree', icon: 'tree', variant: 'secondary', href: '/' }) }), h('section', { class: 'card', 'aria-label': 'Saved plans' }, section_head({ title: 'Saved Plans', note }), body))
  );
  return () => {
    view.destroy();
    stop();
  };
}
