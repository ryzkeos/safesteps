export const KINDS = {
  hub: { label: 'Emergency Hub', plural: 'Hubs', icon: 'tree', level: 1 },
  category: { label: 'Category', plural: 'Categories', icon: 'layers', level: 2 },
  situation: { label: 'Situation', plural: 'Situations', icon: 'alert', level: 3 },
  question: { label: 'Question', plural: 'Questions', icon: 'help', level: 4 },
  answer: { label: 'Answer', plural: 'Answers', icon: 'check_circle', level: 5 },
  step: { label: 'Safety Guide', plural: 'Safety Guides', icon: 'list_check', level: 6 },
  contact: { label: 'Emergency Contact', plural: 'Emergency Contacts', icon: 'phone', level: 7 },
  summary: { label: 'Summary', plural: 'Summaries', icon: 'flag', level: 8 }
};

export const RULER_LEVELS = Object.values(KINDS).map((kind, index) => ({ depth: index + 1, label: kind.label, short: kind.plural }));
export const MAX_DEPTH = 14;

export const kind_info = (kind) => KINDS[kind] || KINDS.hub;
export const ruler_label = (depth) => (depth <= RULER_LEVELS.length ? RULER_LEVELS[depth - 1].label : 'Follow Up');
export const level_class = (depth) => `level_${Math.min(Math.max(depth, 1), 8)}`;

export const SEVERITIES = {
  critical: { label: 'Critical', hint: 'Life threatening, call 911 first.' },
  urgent: { label: 'Urgent', hint: 'Needs quick action.' },
  minor: { label: 'Minor', hint: 'Handle with care, no rush.' }
};

export const TONES = {
  medical: { label: 'Medical', icon: 'heart' },
  fire: { label: 'Fire', icon: 'flame' },
  disaster: { label: 'Disaster', icon: 'wave' },
  safety: { label: 'Safety', icon: 'shield' },
  road: { label: 'Road', icon: 'car' },
  home: { label: 'Home', icon: 'home' }
};

export const KIND_BLURBS = {
  hub: 'A first level group of the tree, like the Emergency Hub.',
  category: 'A kind of emergency, like Fire or Medical.',
  situation: 'A specific problem inside a category.',
  question: 'A question that splits the path in two or more.',
  answer: 'One possible reply to a question.',
  step: 'A safety guide. Write one instruction per line.',
  contact: 'A phone number someone can call.',
  summary: 'The last stop, with a short headline of advice.'
};

export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const EMERGENCY_NUMBER = '911';
