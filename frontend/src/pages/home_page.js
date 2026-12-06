import { h } from '../shared/dom.js';
import { icon } from '../shared/icons.js';
import { RULER_LEVELS, EMERGENCY_NUMBER, TONES } from '../shared/constants.js';
import { get_theme, toggle_theme } from '../state/theme.js';
import { set_title } from '../router.js';
import { button } from '../components/common/button.js';
import { call_link } from '../components/common/call_link.js';
import { checklist } from '../components/tree/journey_view.js';

const DEMO = {
  hub: 'Emergency Help',
  category: 'Fire Emergencies',
  situation: 'Kitchen Fire',
  question: 'Is the fire small and inside a pan or pot?',
  answers: [
    {
      label: 'Yes',
      guide: 'Smother It',
      lines: ['Turn off the heat if it is safe to reach.', 'Slide a lid over the pan to cut off the air.', 'Never use water on a grease fire.', 'Leave the lid on until the pan is cool.'],
      contacts: [{ name: 'Bureau of Fire Protection', phone: '(02) 8426-0219' }],
      summary: 'Turn off the heat, cover the pan with a lid and never use water.'
    },
    {
      label: 'No, it is spreading',
      guide: 'Leave and Call',
      lines: ['Get everyone out right away.', 'Close the kitchen door behind you.', 'Call 911 from outside.', 'Do not try to carry the pan outside.'],
      contacts: [
        { name: 'National Emergency Hotline', phone: '911' },
        { name: 'Bureau of Fire Protection', phone: '(02) 8426-0219' }
      ],
      summary: 'Leave, close the door and call 911 from outside.'
    }
  ]
};

const CATEGORIES = [
  { name: 'Medical Emergencies', tone: 'medical', level: 1, items: 'Choking, unresponsive person, severe bleeding, burns, stroke signs, seizure, heat stroke' },
  { name: 'Fire Emergencies', tone: 'fire', level: 2, items: 'House fire, kitchen fire, LPG gas leak' },
  { name: 'Natural Disasters', tone: 'disaster', level: 4, items: 'Earthquake, typhoon, flood' },
  { name: 'Personal Safety', tone: 'safety', level: 5, items: 'Being followed, theft or robbery, abuse or violence at home, mental health crisis' },
  { name: 'Road and Transport', tone: 'road', level: 6, items: 'Road accident, breakdown on the highway' },
  { name: 'Home Hazards', tone: 'home', level: 7, items: 'Electric shock, poisoning or overdose, snake or animal bite' }
];

const PROMISES = [
  { icon: 'list_check', title: 'Guides you can tick off', body: 'Each safety guide is a short checklist, one instruction per line, so you never lose your place.' },
  { icon: 'phone', title: 'One tap to call', body: `Every contact is a call button, and ${EMERGENCY_NUMBER} stays at the top of every page.` },
  { icon: 'clipboard', title: 'A summary of your path', body: 'The end of every path lists what you decided, what to do and who to call. Save it as a plan.' },
  { icon: 'users', title: 'Your own contacts', body: 'Add family and friends to My Contacts, so the people you trust are one tap away too.' }
];

function top_bar() {
  const theme_button = h('button', { class: 'btn btn_ghost btn_icon', type: 'button' });
  const refresh_theme = () => {
    const dark = get_theme() === 'dark';
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    theme_button.setAttribute('aria-label', label);
    theme_button.title = label;
    theme_button.replaceChildren(icon(dark ? 'sun' : 'moon'));
  };
  theme_button.addEventListener('click', () => {
    toggle_theme();
    refresh_theme();
  });
  refresh_theme();

  return h(
    'header',
    { class: 'home_bar' },
    h('a', { class: 'brand', href: '/', data_link: true, 'aria-label': 'SafeSteps home' }, icon('tree'), h('span', { class: 'brand_name' }, 'SafeSteps')),
    h(
      'div',
      { class: 'home_bar_tools' },
      call_link({ phone: EMERGENCY_NUMBER, label: `Call ${EMERGENCY_NUMBER}`, variant: 'danger', class: 'sos_link' }),
      theme_button,
      button({ label: 'Log In', variant: 'ghost', href: '/login' }),
      button({ label: 'Sign Up', variant: 'secondary', href: '/signup', class: 'home_bar_signup' })
    )
  );
}

function path_demo() {
  const state = { answer: null };
  const memory = new Map();
  const list = h('ol', { class: 'plain_list path_rail', 'aria-live': 'polite' });
  const heading_id = 'path_demo_title';

  function stage(depth, detail, { reached, extra }) {
    const level = RULER_LEVELS[depth - 1];
    return h(
      'li',
      { class: `path_stage stage_l${depth}${reached ? ' is_reached' : ''}` },
      h('span', { class: 'path_dot', 'aria-hidden': 'true' }),
      h('div', { class: 'path_body' }, h('span', { class: 'path_kind' }, level.label), reached && detail ? h('span', { class: 'path_detail' }, detail) : null, reached ? extra : null)
    );
  }

  function render() {
    const picked = state.answer;
    const answer = picked === null ? null : DEMO.answers[picked];
    const choices = h(
      'div',
      { class: 'path_choices', role: 'group', 'aria-label': DEMO.question },
      ...DEMO.answers.map((item, index) =>
        h('button', { class: `btn ${picked === index ? 'btn_primary' : 'btn_secondary'}`, type: 'button', 'aria-pressed': String(picked === index), on: { click: () => choose(index) } }, item.label)
      )
    );
    const contacts = answer
      ? h('div', { class: 'path_calls' }, ...answer.contacts.map((contact) => call_link({ phone: contact.phone, label: contact.name, variant: contact.phone === EMERGENCY_NUMBER ? 'danger' : 'secondary' })))
      : null;

    list.replaceChildren(
      stage(1, DEMO.hub, { reached: true }),
      stage(2, DEMO.category, { reached: true }),
      stage(3, DEMO.situation, { reached: true }),
      stage(4, DEMO.question, { reached: true, extra: choices }),
      stage(5, answer?.label, { reached: Boolean(answer) }),
      stage(6, answer?.guide, { reached: Boolean(answer), extra: answer ? checklist(answer.lines, `home_demo_${picked}`, memory) : null }),
      stage(7, null, { reached: Boolean(answer), extra: contacts }),
      stage(8, answer?.summary, { reached: Boolean(answer) })
    );
  }

  function choose(index) {
    state.answer = state.answer === index ? null : index;
    render();
    list.querySelectorAll('.path_choices .btn')[index]?.focus();
  }

  render();
  return h(
    'section',
    { class: 'path_demo', 'aria-labelledby': heading_id },
    h('div', { class: 'path_demo_head' }, h('h2', { id: heading_id, class: 'path_demo_title' }, 'Try a Real Path'), h('p', { class: 'path_demo_hint' }, 'This is one of the 22 situations. Answer the question to follow it to the end.')),
    list
  );
}

function hero() {
  return h(
    'section',
    { class: 'home_hero', 'aria-labelledby': 'home_title' },
    h(
      'div',
      { class: 'home_hero_copy' },
      h('h1', { id: 'home_title', class: 'home_title' }, 'Know your next safe step in any emergency.'),
      h('p', { class: 'home_lead' }, 'Pick the kind of emergency, answer a few short questions and follow a safety guide that ends with who to call.'),
      h('div', { class: 'home_actions' }, button({ label: 'Create Account', variant: 'primary', href: '/signup', class: 'home_cta' }), button({ label: 'Log In', variant: 'secondary', href: '/login', class: 'home_cta' })),
      h('p', { class: 'home_urgent' }, icon('alert'), h('span', null, `For any life threatening emergency, call ${EMERGENCY_NUMBER} first.`))
    ),
    path_demo()
  );
}

function categories() {
  return h(
    'section',
    { class: 'home_section', 'aria-labelledby': 'home_kinds' },
    h('h2', { id: 'home_kinds', class: 'home_heading' }, 'Six Kinds of Emergency'),
    h(
      'ul',
      { class: 'plain_list kind_list' },
      ...CATEGORIES.map((item) =>
        h(
          'li',
          { class: `kind_item stage_l${item.level}` },
          h('span', { class: 'kind_icon', 'aria-hidden': 'true' }, icon(TONES[item.tone].icon)),
          h('div', { class: 'kind_text' }, h('h3', { class: 'kind_name' }, item.name), h('p', { class: 'kind_items' }, item.items))
        )
      )
    )
  );
}

function promises() {
  return h(
    'section',
    { class: 'home_section', 'aria-labelledby': 'home_promises' },
    h('h2', { id: 'home_promises', class: 'home_heading' }, 'Built for the Moment You Need It'),
    h('ul', { class: 'plain_list promise_list' }, ...PROMISES.map((item) => h('li', { class: 'promise_item' }, icon(item.icon), h('div', null, h('h3', { class: 'promise_title' }, item.title), h('p', { class: 'promise_body' }, item.body)))))
  );
}

function closing() {
  return h(
    'section',
    { class: 'home_closing', 'aria-labelledby': 'home_closing_title' },
    h('div', null, h('h2', { id: 'home_closing_title', class: 'home_heading' }, 'Set Up Before You Need It'), h('p', { class: 'home_lead' }, 'Make an account to save plans and add the people you would call.')),
    h('div', { class: 'home_actions' }, button({ label: 'Create Account', variant: 'primary', href: '/signup', class: 'home_cta' }), button({ label: 'Log In', variant: 'secondary', href: '/login', class: 'home_cta' }))
  );
}

export function mount_home_page(container) {
  set_title('');
  container.classList.add('app_main_home');
  container.replaceChildren(
    h('a', { class: 'skip_link', href: '#home_content' }, 'Skip to Content'),
    top_bar(),
    h('div', { id: 'home_content', class: 'home_content' }, hero(), categories(), promises(), closing()),
    h('footer', { class: 'home_footer' }, 'SafeSteps gives general guidance and does not replace professional help. Hotline numbers shown are for the Philippines and can change, so confirm them with your local officials.')
  );
  return () => container.classList.remove('app_main_home');
}
