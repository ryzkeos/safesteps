import { h, replace_children, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { SEVERITIES, kind_info, level_class } from '../../shared/constants.js';
import { format_number, or_placeholder } from '../../shared/format.js';
import { fetch_details } from '../../services/tree_api.js';
import { button } from '../common/button.js';
import { call_link } from '../common/call_link.js';
import { empty_state, skeleton } from '../common/states.js';
import { node_icon, node_name } from './tree_canvas.js';
import { checklist, contact_card, journey_view, severity_chip } from './journey_view.js';

const HINTS = {
  hub: 'Open a category that matches your emergency.',
  category: 'Open the situation that is closest to what is happening.',
  situation: 'Answer the questions to get to the right guide.',
  question: 'Open the answer that fits best.',
  answer: 'Keep going to reach the safety guide.',
  step: 'Tick each instruction as you finish it.',
  contact: 'Tap a number to call right from your phone.',
  summary: 'This is the last stop. Save the plan to keep it.'
};

function fact_row(label, value) {
  const content = value instanceof Node ? value : or_placeholder(value);
  return h('div', { class: 'fact_row' }, h('dt', { class: 'fact_key' }, text(label)), h('dd', { class: 'fact_value', title: value instanceof Node ? null : or_placeholder(value) }, content));
}

export function create_node_panel({ model, state, on_select, on_save_plan, on_admin }) {
  const el = h('section', { class: 'card node_panel', 'aria-label': 'Node details' });
  const cache = new Map();
  const memory = new Map();
  let request = 0;

  function path_nav(node) {
    const items = model.path_to(node.id).map((step, index, all) => {
      const last = index === all.length - 1;
      const label = node_name(step);
      const content = last
        ? h('span', { class: 'path_current', 'aria-current': 'location' }, label)
        : h('button', { type: 'button', class: 'path_link', title: label, on: { click: () => on_select(step.id) } }, label);
      return h('li', { class: 'path_item' }, content, last ? null : icon('chevron_right'));
    });
    return h('nav', { class: 'path_nav', 'aria-label': 'Path from the root' }, h('ol', { class: 'plain_list path_list' }, ...items));
  }

  function facts_block(node, details, failed, retry) {
    const parent = model.parent_of(node.id);
    const waiting = h('span', { class: 'fact_wait' }, skeleton('skeleton_inline'));
    const unavailable = 'Unavailable';
    const rows = [
      fact_row('Level', `${node.depth} of ${Math.max(state.levels, node.depth)}`),
      fact_row('Parent', parent ? node_name(parent) : 'None, this is the root'),
      fact_row('Next Options', format_number(node.child_count)),
      fact_row('Everything Below', details ? format_number(details.subtree_size - 1) : failed ? unavailable : waiting.cloneNode(true)),
      fact_row('Levels Below', details ? format_number(details.height) : failed ? unavailable : waiting)
    ];
    const block = h('div', { class: 'node_panel_block node_panel_facts' }, h('h3', { class: 'node_panel_subhead' }, text('Tree Facts')), h('dl', { class: 'fact_list' }, ...rows));
    if (failed) block.append(button({ label: 'Try Again', icon: 'refresh', variant: 'secondary', on_click: retry }));
    return block;
  }

  function body_block(node) {
    if (!node.body || node.kind === 'step' || node.kind === 'summary') return null;
    return h('p', { class: node.kind === 'contact' ? 'node_panel_lead node_panel_lead_plain' : 'node_panel_lead' }, node.body);
  }

  function step_block(node) {
    const lines = node.body.split('\n').map((line) => line.trim()).filter(Boolean);
    return h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text('Safety Guide')), checklist(lines, `n${node.id}`, memory));
  }

  function contact_block(node) {
    const meta = node.meta || {};
    return h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text('Call Now')), contact_card({ name: node.name, phone: meta.phone || '', alt_phone: meta.alt_phone || '', hours: meta.hours || '', note: '' }));
  }

  function summary_block(node, details, failed) {
    if (!details) return h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text('Summary of Your Decisions')), failed ? h('p', { class: 'node_panel_note' }, text('The summary could not load. Try again below.')) : h('div', { class: 'skeleton_lines', role: 'status', 'aria-label': 'Loading the summary' }, skeleton(), skeleton(), skeleton('skeleton_short')));
    const saved = state.is_saved(node.id);
    const save = saved
      ? button({ label: 'Saved In My Plans', icon: 'check', variant: 'secondary', href: '/plans' })
      : button({ label: 'Save This Plan', icon: 'bookmark', variant: 'primary' });
    if (!saved) {
      save.addEventListener('click', async () => {
        save.set_loading(true);
        try {
          await on_save_plan(node);
        } finally {
          save.set_loading(false);
        }
      });
    }
    return h(
      'div',
      { class: 'node_panel_block node_panel_summary' },
      h('h3', { class: 'node_panel_subhead' }, text('Summary of Your Decisions')),
      ...journey_view({ journey: details.journey, headline: node.body, memory, key_prefix: `n${node.id}`, final: true }),
      h('div', { class: 'row' }, save)
    );
  }

  function path_journey_block(node, details) {
    if (!details || details.journey.decisions.length + details.journey.steps.length + details.journey.contacts.length === 0) return null;
    return h('div', { class: 'node_panel_block' }, ...journey_view({ journey: details.journey, memory, key_prefix: `n${node.id}` }));
  }

  function admin_block(node) {
    if (!state.is_admin) return null;
    const allowed = state.rules?.child_kinds?.[node.kind] || [];
    const act = (action) => () => on_admin(action, node);
    const root = node.parent_id === null;
    const buttons = [
      button({ label: 'Add Child', icon: 'plus', variant: 'primary', disabled: allowed.length === 0, disabled_reason: allowed.length === 0 ? 'A summary is the last stop, nothing can go under it.' : undefined, on_click: act('add') }),
      button({ label: 'Edit', icon: 'edit', variant: 'secondary', on_click: act('edit') })
    ];
    const extra = [];
    if (!root) {
      extra.push(
        button({ label: 'Move Up', icon: 'arrow_up', variant: 'secondary', on_click: act('up') }),
        button({ label: 'Move Down', icon: 'arrow_down', variant: 'secondary', on_click: act('down') }),
        button({ label: 'Delete', icon: 'trash', variant: 'danger', on_click: act('delete') })
      );
    }
    return h('div', { class: 'node_panel_block node_panel_admin' }, h('h3', { class: 'node_panel_subhead' }, text('Admin Tools')), h('div', { class: 'admin_actions' }, ...buttons, ...extra));
  }

  function update() {
    const node = model.get(state.selected_id);
    if (!node) {
      replace_children(el, empty_state({ icon: 'tree', title: 'Select A Step', body: 'Pick any item in the tree to read it.' }));
      return;
    }
    const info = kind_info(node.kind);
    const token = ++request;
    const cached = cache.get(node.id);

    const render_all = (details, failed) => {
      replace_children(
        el,
        h(
          'div',
          { class: 'node_panel_head' },
          h('span', { class: `node_panel_badge ${level_class(info.level)}` }, icon(node_icon(node))),
          h('div', { class: 'node_panel_title' }, h('h2', { class: 'node_panel_name', title: node_name(node) }, node_name(node)), h('div', { class: 'node_panel_chips' }, h('span', { class: 'chip' }, text(info.label)), h('span', { class: 'chip' }, `Level ${node.depth}`), node.kind === 'situation' ? severity_chip(node.meta?.severity) : null))
        ),
        path_nav(node),
        body_block(node),
        node.kind === 'step' ? step_block(node) : null,
        node.kind === 'contact' ? contact_block(node) : null,
        node.kind === 'summary' ? summary_block(node, details, failed) : path_journey_block(node, details),
        h('p', { class: 'node_panel_hint' }, text(HINTS[node.kind])),
        node.kind === 'hub' ? h('p', { class: 'node_panel_note' }, text('SafeSteps gives general guidance and does not replace professional help. In a life threatening emergency, call 911 first.')) : null,
        facts_block(node, details, failed, () => load()),
        admin_block(node)
      );
    };

    async function load() {
      render_all(null, false);
      try {
        const details = await fetch_details(node.id);
        cache.set(node.id, details);
        if (token === request) render_all(details, false);
      } catch {
        if (token === request) render_all(null, true);
      }
    }

    if (cached) render_all(cached, false);
    else load();
  }

  return { el, update, invalidate: () => cache.clear() };
}
