import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { SEVERITIES } from '../../shared/constants.js';
import { call_link } from '../common/call_link.js';

export function severity_chip(severity) {
  const info = SEVERITIES[severity];
  if (!info) return null;
  return h('span', { class: `chip chip_severity chip_${severity}`, title: info.hint }, icon(severity === 'minor' ? 'info' : 'alert'), info.label);
}

export function checklist(lines, store_key, memory) {
  const done = memory.get(store_key) || new Set();
  memory.set(store_key, done);
  const items = lines.map((line, index) => {
    const mark = h('button', { class: 'check_mark', type: 'button', role: 'checkbox', 'aria-checked': String(done.has(index)), 'aria-labelledby': `${store_key}_${index}` }, icon('check'));
    const label = h('span', { class: 'check_text', id: `${store_key}_${index}` }, line);
    const row = h('li', { class: `check_item${done.has(index) ? ' is_done' : ''}` }, mark, label);
    const toggle = () => {
      if (done.has(index)) done.delete(index);
      else done.add(index);
      mark.setAttribute('aria-checked', String(done.has(index)));
      row.classList.toggle('is_done', done.has(index));
    };
    mark.addEventListener('click', toggle);
    label.addEventListener('click', toggle);
    return row;
  });
  return h('ol', { class: 'plain_list check_list' }, ...items);
}

export function contact_card(contact) {
  return h(
    'div',
    { class: 'contact_card' },
    h('div', { class: 'contact_card_text' }, h('span', { class: 'contact_card_name', title: contact.name }, contact.name), contact.hours ? h('span', { class: 'contact_card_meta' }, contact.hours) : null, contact.note ? h('span', { class: 'contact_card_note' }, contact.note) : null),
    h('div', { class: 'contact_card_calls' }, call_link({ phone: contact.phone }), contact.alt_phone ? call_link({ phone: contact.alt_phone, variant: 'secondary' }) : null)
  );
}

export function journey_view({ journey, headline, memory, key_prefix, final = false }) {
  const blocks = [];
  if (journey.situation) {
    blocks.push(
      h('div', { class: 'journey_head' }, h('span', { class: 'journey_kicker' }, text(journey.category || 'Emergency')), h('span', { class: 'journey_title' }, text(journey.situation)), severity_chip(journey.severity))
    );
  }
  if (final && headline) blocks.push(h('p', { class: 'journey_headline' }, icon('flag'), h('span', null, headline)));
  if (journey.decisions.length > 0) {
    blocks.push(
      h('h3', { class: 'node_panel_subhead' }, text(final ? 'What You Decided' : 'Your Decisions So Far')),
      h('ol', { class: 'plain_list journey_list' }, ...journey.decisions.map((decision) => h('li', { class: 'journey_item' }, h('span', { class: 'journey_q' }, decision.question), decision.answer ? h('span', { class: 'journey_a' }, icon('check'), decision.answer) : h('span', { class: 'journey_a journey_a_open' }, text('Not Answered Yet')))))
    );
  }
  if (journey.steps.length > 0) {
    blocks.push(h('h3', { class: 'node_panel_subhead' }, text(final ? 'What To Do' : 'Guide Steps')));
    journey.steps.forEach((step) => {
      blocks.push(h('div', { class: 'journey_step' }, h('h4', { class: 'journey_step_title' }, text(step.name)), checklist(step.lines, `${key_prefix}_s${step.id}`, memory)));
    });
  }
  if (journey.contacts.length > 0) {
    blocks.push(h('h3', { class: 'node_panel_subhead' }, text(final ? 'Who To Call' : 'Contacts On This Path')), h('div', { class: 'contact_stack' }, ...journey.contacts.map(contact_card)));
  }
  return blocks;
}
