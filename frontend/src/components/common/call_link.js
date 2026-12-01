import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';

export const dial_digits = (phone) => String(phone || '').replace(/[^0-9+]/g, '');

export function call_link({ phone, label, variant = 'primary', class: extra = '' }) {
  const digits = dial_digits(phone);
  const shown = label || phone;
  return h(
    'a',
    { class: `btn btn_${variant} call_link ${extra}`.trim(), href: `tel:${digits}`, 'aria-label': `Call ${text(shown)} at ${phone}`, title: `Call ${phone}` },
    icon('phone'),
    h('span', { class: 'btn_label' }, label ? `${label}` : phone)
  );
}
