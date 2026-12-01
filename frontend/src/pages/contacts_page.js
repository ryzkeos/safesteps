import { h, text } from '../shared/dom.js';
import { icon } from '../shared/icons.js';
import { create_contact, delete_contact, fetch_contacts, update_contact } from '../services/contacts_api.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { call_link } from '../components/common/call_link.js';
import { confirm_dialog, open_modal } from '../components/common/modal.js';
import { text_field } from '../components/common/text_field.js';
import { bind_form } from '../components/common/form.js';
import { toast } from '../components/common/toast.js';
import { async_view } from '../components/common/async_view.js';
import { empty_state, skeleton } from '../components/common/states.js';

const PHONE_PATTERN = /^[0-9+()\-\s]{7,30}$/;

function open_contact_form({ contact, on_saved }) {
  const name = text_field({ name: 'name', label: 'Full Name', value: contact?.name || '', autocomplete: 'off', max_length: 60 });
  const relationship = text_field({ name: 'relationship', label: 'Relationship (Optional)', value: contact?.relationship || '', max_length: 40 });
  const phone = text_field({ name: 'phone', label: 'Phone Number', type: 'tel', value: contact?.phone || '', inputmode: 'tel', max_length: 30 });
  const note = text_field({ name: 'note', label: 'Note (Optional)', value: contact?.note || '', max_length: 160 });
  const save = button({ label: contact ? 'Save Changes' : 'Add Contact', icon: 'check', variant: 'primary', type: 'submit' });
  const cancel = button({ label: 'Cancel', variant: 'secondary' });
  const form = h('form', { novalidate: true, class: 'modal_form', id: 'contact_form_el' }, name.el, relationship.el, phone.el, note.el);
  save.setAttribute('form', 'contact_form_el');
  const modal = open_modal({ title: contact ? 'Edit Contact' : 'Add Contact', body: form, footer: h('div', { class: 'row' }, cancel, save) });
  cancel.addEventListener('click', () => modal.close(false));
  bind_form({
    form,
    submit_button: save,
    fields: { name, relationship, phone, note },
    validate: (values) => {
      const problems = {};
      if (!values.name.trim()) problems.name = 'Enter a name.';
      if (!values.phone.trim()) problems.phone = 'Enter a phone number.';
      else if (!PHONE_PATTERN.test(values.phone.trim())) problems.phone = 'Use digits, spaces, plus or dashes.';
      return problems;
    },
    on_submit: async (values) => {
      const payload = { name: values.name, relationship: values.relationship, phone: values.phone.trim(), note: values.note };
      const saved = contact ? await update_contact(contact.id, payload) : await create_contact(payload);
      modal.close(true);
      toast(contact ? 'The contact was updated.' : 'The contact was added.');
      on_saved(saved);
    }
  });
}

function contact_card(contact, { on_edit, on_delete }) {
  const edit = button({ label: `Edit ${contact.name}`, icon: 'edit', variant: 'ghost', icon_only: true, on_click: () => on_edit(contact) });
  const remove = button({ label: `Remove ${contact.name}`, icon: 'trash', variant: 'ghost', icon_only: true, class: 'btn_danger_text', on_click: () => on_delete(contact) });
  return h(
    'article',
    { class: 'person_card', 'aria-label': contact.name },
    h('span', { class: 'person_badge' }, icon('user')),
    h('div', { class: 'person_text' }, h('span', { class: 'person_name', title: contact.name }, contact.name), h('span', { class: 'person_line', title: contact.relationship || contact.phone }, contact.relationship || contact.phone), contact.note ? h('span', { class: 'person_note', title: contact.note }, contact.note) : null),
    h('div', { class: 'person_actions' }, call_link({ phone: contact.phone, label: contact.phone }), h('div', { class: 'row person_tools' }, edit, remove))
  );
}

export function mount_contacts_page(container) {
  set_title('My Contacts');
  const body = h('div', { class: 'contacts_body' });
  const note = h('span', null);
  let items = [];
  let limit = 20;
  let ready = false;

  const add = button({ label: 'Add Contact', icon: 'plus', variant: 'primary', on_click: () => (items.length >= limit ? toast(`You can keep ${limit} contacts. Remove one first.`, 'error') : open_contact_form({ on_saved: () => view.reload() })) });

  function show() {
    note.textContent = `${items.length} of ${limit}`;
    if (items.length === 0) return empty_state({ icon: 'phone', title: 'No Contacts Yet', body: 'Add family, neighbors or a doctor so their numbers are one tap away.', action: button({ label: 'Add Contact', icon: 'plus', variant: 'primary', on_click: () => open_contact_form({ on_saved: () => view.reload() }) }) });
    return h('div', { class: 'person_grid' }, ...items.map((contact) => contact_card(contact, { on_edit: (value) => open_contact_form({ contact: value, on_saved: () => view.reload() }), on_delete: remove_contact })));
  }

  async function remove_contact(contact) {
    const confirmed = await confirm_dialog({ title: 'Remove Contact', message: `${contact.name} will be removed from your contacts.`, confirm_label: 'Remove Contact', danger: true });
    if (!confirmed) return;
    try {
      await delete_contact(contact.id);
      toast('The contact was removed.');
      view.reload();
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  const view = async_view(body, {
    loader: async () => {
      const data = await fetch_contacts();
      items = data.contacts;
      limit = data.limit;
      return data;
    },
    render_loading: () => h('div', { class: 'skeleton_lines', role: 'status', 'aria-label': 'Loading your contacts' }, skeleton(), skeleton(), skeleton('skeleton_short')),
    render: () => {
      ready = true;
      return show();
    }
  });
  void ready;

  container.replaceChildren(
    h('div', { class: 'page_stack' }, page_head({ title: 'My Contacts', subtitle: 'People you trust, one tap away in an emergency.', actions: add }), h('section', { class: 'card', 'aria-label': 'Personal contacts' }, section_head({ title: 'Contacts', note }), body))
  );
  return () => view.destroy();
}
