import { h, text } from '../shared/dom.js';
import { format_number } from '../shared/format.js';
import { fetch_root, fetch_path, fetch_details } from '../services/tree_api.js';
import { delete_node, move_node } from '../services/admin_api.js';
import { is_saved, plans, save_plan } from '../state/plans.js';
import { session } from '../state/session.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { toast } from '../components/common/toast.js';
import { confirm_dialog } from '../components/common/modal.js';
import { async_view } from '../components/common/async_view.js';
import { skeleton } from '../components/common/states.js';
import { create_tree_model } from '../components/tree/tree_model.js';
import { create_tree_canvas, node_name } from '../components/tree/tree_canvas.js';
import { create_node_panel } from '../components/tree/node_panel.js';
import { create_tree_search } from '../components/tree/tree_search.js';
import { open_node_form } from '../components/tree/node_form.js';

function stat_card(label) {
  const value = h('span', { class: 'stat_card_value' }, '0');
  return { value, el: h('div', { class: 'stat_card' }, h('span', { class: 'stat_card_label' }, text(label)), value) };
}

function tree_skeleton() {
  return h(
    'div',
    { class: 'tree_viewport tree_viewport_loading', role: 'status', 'aria-label': 'Loading the tree' },
    h('div', { class: 'tree_skeleton' }, ...Array.from({ length: 3 }, () => skeleton('tree_skeleton_node')))
  );
}

export function mount_tree_page(container) {
  set_title('Emergency Tree');

  const state = { selected_id: null, focus_id: null, levels: 8, rules: null, is_admin: session.get().user?.role === 'admin', is_saved };
  let canvas = null;
  let view = null;
  let destroyed = false;

  const model = create_tree_model(() => canvas?.render());

  const select = (id) => {
    state.selected_id = id;
    state.focus_id = id;
    canvas?.render();
    panel.update();
  };

  async function save_summary(node) {
    try {
      await save_plan(node.id);
      toast('The plan was saved to My Plans.');
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  async function refresh_stats() {
    try {
      const data = await fetch_root();
      state.levels = Math.max(data.stats.levels, 8);
      cards.levels.value.textContent = format_number(data.stats.levels);
      cards.situations.value.textContent = format_number(data.stats.situations);
      cards.contacts.value.textContent = format_number(data.stats.contacts);
    } catch {
      return;
    }
  }

  async function refresh_roots(select_id) {
    try {
      const data = await fetch_root();
      model.set_roots(data.roots);
      const target = select_id ?? model.root_id;
      if (model.get(target)?.child_count > 0) await model.expand(target);
      panel.invalidate();
      await refresh_stats();
      select(target);
      canvas?.focus_node(target);
      canvas?.reveal([target]);
    } catch {
      toast('The tree could not refresh. Reload the page to see the latest.', 'error');
    }
  }

  async function refresh_branch(parent_id, select_id) {
    if (parent_id === null || parent_id === undefined) return refresh_roots(select_id);
    try {
      const details = await fetch_details(parent_id);
      model.patch_node(details.node);
      await model.reload_children(parent_id);
      await model.expand(parent_id);
    } catch {
      toast('The tree could not refresh. Reload the page to see the latest.', 'error');
    }
    panel.invalidate();
    await refresh_stats();
    select(select_id ?? parent_id);
    if (select_id) canvas?.focus_node(select_id);
    canvas?.reveal([select_id ?? parent_id]);
  }

  async function admin_action(action, node) {
    if (action === 'add') {
      open_node_form({ mode: 'add', parent: node, rules: state.rules, on_saved: (created) => refresh_branch(node.id, created.id) });
    } else if (action === 'edit') {
      open_node_form({
        mode: 'edit',
        node,
        rules: state.rules,
        on_saved: (updated) => {
          model.patch_node(updated);
          panel.invalidate();
          select(node.id);
        }
      });
    } else if (action === 'up' || action === 'down') {
      try {
        const moved = await move_node(node.id, action);
        if (!moved) {
          toast(action === 'up' ? 'It is already the first one.' : 'It is already the last one.');
          return;
        }
        if (node.parent_id === null) {
          const data = await fetch_root();
          model.set_roots(data.roots);
        } else await model.reload_children(node.parent_id);
        panel.invalidate();
        select(node.id);
        canvas?.render();
      } catch (error) {
        toast(error.message, 'error');
      }
    } else if (action === 'delete') {
      const confirmed = await confirm_dialog({
        title: 'Delete Item',
        message: `${node_name(node)} and everything under it will be removed for everyone. This cannot be undone.`,
        confirm_label: 'Delete Item',
        danger: true
      });
      if (!confirmed) return;
      try {
        const result = await delete_node(node.id);
        model.forget(node.id);
        toast(`${result.removed} ${result.removed === 1 ? 'item was' : 'items were'} removed.`);
        await refresh_branch(result.parent_id);
      } catch (error) {
        toast(error.message, 'error');
      }
    }
  }

  const panel = create_node_panel({ model, state, on_select: (id) => activate(id), on_save_plan: save_summary, on_admin: admin_action });

  async function expand_with_feedback(id) {
    try {
      await model.expand(id);
      const node = model.get(id);
      canvas?.reveal([id, ...(node.children || [])]);
      return true;
    } catch {
      toast(`Could not load ${node_name(model.get(id))}. Select it to try again.`, 'error');
      return false;
    }
  }

  async function activate(id) {
    const node = model.get(id);
    if (!node) return;
    const was_selected = state.selected_id === id;
    select(id);
    if (node.child_count === 0) return;
    if (model.is_open(id)) {
      if (was_selected) model.collapse(id);
      else model.collapse_below(id);
      canvas?.reveal([id]);
    } else {
      await expand_with_feedback(id);
    }
  }

  async function reveal(id) {
    try {
      const path = await fetch_path(id);
      for (const step of path.slice(0, -1)) await model.expand(step.id);
      if (!model.get(id)) throw new Error('missing');
      select(id);
      if (model.get(id).child_count > 0) await model.expand(id);
      canvas.focus_node(id);
      canvas.reveal([...path.map((step) => step.id), ...(model.get(id).children || [])]);
    } catch {
      toast('Could not open that node. Try again.', 'error');
    }
  }

  function on_key(event, id) {
    const node = model.get(id);
    const siblings = model.siblings_of(id);
    const index = siblings.indexOf(id);
    const go = (target) => {
      event.preventDefault();
      if (target !== undefined) canvas.focus_node(target);
    };
    if (event.key === 'ArrowDown') go(siblings[Math.min(index + 1, siblings.length - 1)]);
    else if (event.key === 'ArrowUp') go(siblings[Math.max(index - 1, 0)]);
    else if (event.key === 'Home') go(siblings[0]);
    else if (event.key === 'End') go(siblings[siblings.length - 1]);
    else if (event.key === 'ArrowRight' && node.child_count > 0) {
      event.preventDefault();
      if (model.is_open(id)) canvas.focus_node(node.children[0]);
      else expand_with_feedback(id);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (model.is_open(id) && node.parent_id !== null) model.collapse(id);
      else if (node.parent_id !== null) canvas.focus_node(node.parent_id);
    }
  }

  const search = create_tree_search({ on_reveal: reveal });

  const collapse_button = button({
    label: 'Collapse All',
    short_label: 'Collapse',
    icon: 'collapse',
    variant: 'secondary',
    on_click: () => {
      model.collapse_all();
      select(model.root_id);
      canvas?.reveal([model.root_id]);
    }
  });

  const cards = {
    levels: stat_card('Tree Levels'),
    situations: stat_card('Situations'),
    contacts: stat_card('Emergency Contacts'),
    saved: stat_card('Saved Plans')
  };
  const stat_row = h('div', { class: 'stat_row' }, ...Object.values(cards).map((card) => card.el));

  const tree_body = h('div', { class: 'tree_body' });
  const tree_note = h('span', null, text('Levels'));
  const tree_card = h('section', { class: 'card tree_card', 'aria-label': 'Tree' }, section_head({ title: 'Tree', note: tree_note }), tree_body);

  const update_saved = () => {
    cards.saved.value.textContent = format_number(plans.get().items.length);
    canvas?.render();
    panel.update();
  };
  const stop_plans = plans.subscribe(update_saved);
  update_saved();

  view = async_view(tree_body, {
    loader: async () => {
      const data = await fetch_root();
      model.set_roots(data.roots);
      await model.expand(data.root.id);
      return data;
    },
    render_loading: tree_skeleton,
    render: (data) => {
      canvas?.destroy();
      cards.levels.value.textContent = format_number(data.stats.levels);
      cards.situations.value.textContent = format_number(data.stats.situations);
      cards.contacts.value.textContent = format_number(data.stats.contacts);
      state.levels = Math.max(data.stats.levels, 8);
      state.rules = data.rules;
      state.selected_id = data.root.id;
      state.focus_id = data.root.id;
      canvas = create_tree_canvas({
        model,
        state,
        on_activate: activate,
        on_key,
        on_layout: (deepest) => {
          tree_note.textContent = text(`Level ${deepest} of ${state.levels} open`);
        }
      });
      requestAnimationFrame(() => {
        if (destroyed) return;
        canvas.render();
        panel.update();
      });
      return canvas.el;
    }
  });

  const layout = h('div', { class: 'tree_layout' }, tree_card, panel.el);
  const add_hub_button = state.is_admin
    ? button({
        label: 'Add First Level Item',
        short_label: 'Add Hub',
        icon: 'plus',
        variant: 'secondary',
        on_click: () => open_node_form({ mode: 'add', parent: null, rules: state.rules, on_saved: (created) => refresh_roots(created.id) })
      })
    : null;
  const toolbar = h('div', { class: 'tree_toolbar' }, search.el, collapse_button, add_hub_button);

  container.replaceChildren(
    h(
      'div',
      { class: 'page_stack' },
      page_head({
        title: 'Emergency Tree',
        subtitle: 'Pick your emergency, answer a few questions and follow the steps.',
        actions: button({ label: 'My Saved Plans', short_label: 'My Plans', icon: 'bookmark', variant: 'secondary', href: '/plans' })
      }),
      stat_row,
      toolbar,
      layout
    )
  );
  panel.update();

  return () => {
    destroyed = true;
    stop_plans();
    view.destroy();
    canvas?.destroy();
    search.destroy();
  };
}
