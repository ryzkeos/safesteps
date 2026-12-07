import { h, text } from '../../shared/dom.js';
import { KINDS, KIND_BLURBS, SEVERITIES, TONES, kind_info } from '../../shared/constants.js';
import { create_node, update_node } from '../../services/admin_api.js';
import { button } from '../common/button.js';
import { open_modal } from '../common/modal.js';
import { select_field, text_field, textarea_field } from '../common/text_field.js';
import { toast } from '../common/toast.js';

const NAME_LABELS = { question: 'Question', answer: 'Answer', contact: 'Contact Name', step: 'Guide Title', summary: 'Summary Title', situation: 'Situation Name', category: 'Category Name', hub: 'Name' };

function body_label(kind) {
  if (kind === 'step') return 'Instructions, One Per Line';
  if (kind === 'summary') return 'Headline Advice';
  if (kind === 'contact') return 'Note (Optional)';
  if (kind === 'question') return 'Hint (Optional)';
  return 'Description (Optional)';
}

export function open_node_form({ mode, parent, node, rules, on_saved }) {
  const editing = mode === 'edit';
  const allowed = editing ? [node.kind] : parent ? rules.child_kinds[parent.kind] || [] : ['hub'];
  let kind = editing ? node.kind : allowed[0];
  const seed = editing ? { name: node.name, body: node.body, meta: node.meta || {} } : { name: '', body: '', meta: {} };
  let fields = {};

  const kind_slot = h('div', { class: 'form_slot' });
  const fields_slot = h('div', { class: 'form_slot' });
  const hint = h('p', { class: 'node_panel_note form_hint' });
  const form = h('form', { novalidate: true, class: 'modal_form' }, kind_slot, hint, fields_slot);
  const cancel = button({ label: 'Cancel', variant: 'secondary' });
  const save = button({ label: editing ? 'Save Changes' : 'Add Item', icon: 'check', variant: 'primary', type: 'submit' });
  const footer = h('div', { class: 'row' }, cancel, save);
  save.setAttribute('form', 'node_form_el');
  form.id = 'node_form_el';

  const remember = () => {
    if (fields.name) seed.name = fields.name.value;
    if (fields.body) seed.body = fields.body.value;
    if (fields.severity) seed.meta.severity = fields.severity.value;
    if (fields.tone) seed.meta.tone = fields.tone.value;
    for (const key of ['phone', 'alt_phone', 'hours']) if (fields[key]) seed.meta[key] = fields[key].value;
  };

  function build() {
    fields = {};
    const list = [];
    fields.name = text_field({ name: 'name', label: NAME_LABELS[kind], value: seed.name, max_length: 90 });
    list.push(fields.name.el);
    if (kind === 'situation') {
      fields.severity = select_field({ name: 'severity', label: 'How Serious', value: seed.meta.severity || 'urgent', options: Object.entries(SEVERITIES).map(([value, info]) => ({ value, label: info.label })) });
      list.push(fields.severity.el);
    }
    if (kind === 'category') {
      fields.tone = select_field({ name: 'tone', label: 'Icon Style', value: seed.meta.tone || 'safety', options: Object.entries(TONES).map(([value, info]) => ({ value, label: info.label })) });
      list.push(fields.tone.el);
    }
    if (kind === 'contact') {
      fields.phone = text_field({ name: 'phone', label: 'Phone Number', type: 'tel', value: seed.meta.phone || '', inputmode: 'tel', max_length: 40 });
      fields.alt_phone = text_field({ name: 'alt_phone', label: 'Other Number (Optional)', type: 'tel', value: seed.meta.alt_phone || '', inputmode: 'tel', max_length: 40 });
      fields.hours = text_field({ name: 'hours', label: 'Hours (Optional)', value: seed.meta.hours || '', max_length: 60 });
      list.push(fields.phone.el, fields.alt_phone.el, fields.hours.el);
    }
    if (kind !== 'answer') {
      fields.body = textarea_field({ name: 'body', label: body_label(kind), value: seed.body, rows: kind === 'step' ? 7 : 4 });
      list.push(fields.body.el);
    }
    hint.textContent = text(KIND_BLURBS[kind] || '');
    fields_slot.replaceChildren(...list);
  }

  if (!editing && allowed.length > 1) {
    const kind_field = select_field({ name: 'kind', label: 'Type of Item', value: kind, options: allowed.map((value) => ({ value, label: KINDS[value].label })) });
    kind_field.input.addEventListener('change', () => {
      remember();
      kind = kind_field.value;
      build();
    });
    kind_slot.append(kind_field.el);
  }
  build();

  const heading = editing ? `Edit ${kind_info(kind).label}` : parent ? `Add Under ${text(parent.name).slice(0, 28)}` : 'Add First Level Item';
  const modal = open_modal({ title: heading, body: form, footer });
  cancel.addEventListener('click', () => modal.close(false));

  let busy = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    Object.values(fields).forEach((field) => field.set_error(''));
    const meta = {};
    for (const key of ['severity', 'tone', 'phone', 'alt_phone', 'hours']) if (fields[key]) meta[key] = fields[key].value;
    const payload = { name: fields.name.value, body: fields.body ? fields.body.value : '', meta };
    busy = true;
    save.set_loading(true);
    try {
      const result = editing ? await update_node(node.id, payload) : await create_node({ ...payload, parent_id: parent ? parent.id : null, kind });
      modal.close(true);
      toast(editing ? 'Your changes were saved.' : 'The item was added to the tree.');
      on_saved(result);
    } catch (error) {
      const entries = error.fields ? Object.entries(error.fields).filter(([name]) => fields[name]) : [];
      if (entries.length > 0) {
        entries.forEach(([name, message]) => fields[name].set_error(message));
        fields[entries[0][0]].input.focus();
      } else toast(error.message, 'error');
    } finally {
      busy = false;
      save.set_loading(false);
    }
  });
}
