import { fetch_children } from '../../services/tree_api.js';

export function create_tree_model(on_change = () => {}) {
  const nodes = new Map();
  const open = new Set();
  let root_ids = [];

  function add_node(raw) {
    const existing = nodes.get(raw.id);
    if (existing) return Object.assign(existing, raw);
    const node = { ...raw, children: null, loading: false, failed: false, promise: null };
    nodes.set(raw.id, node);
    return node;
  }

  function load_children(id) {
    const node = nodes.get(id);
    if (node.children || node.child_count === 0) return Promise.resolve();
    if (node.promise) return node.promise;
    node.loading = true;
    node.failed = false;
    on_change();
    node.promise = fetch_children(id)
      .then((list) => {
        node.children = list.map((child) => add_node(child).id);
        node.loading = false;
      })
      .catch((error) => {
        node.loading = false;
        node.failed = true;
        throw error;
      })
      .finally(() => {
        node.promise = null;
        on_change();
      });
    return node.promise;
  }

  function close(id) {
    open.delete(id);
    const node = nodes.get(id);
    node?.children?.forEach(close);
  }

  async function expand(id) {
    const node = nodes.get(id);
    if (!node || node.child_count === 0) return;
    await load_children(id);
    const parent = nodes.get(node.parent_id);
    const siblings = parent ? parent.children : root_ids;
    siblings?.forEach((sibling) => {
      if (sibling !== id) close(sibling);
    });
    open.add(id);
    on_change();
  }

  function collapse(id) {
    close(id);
    on_change();
  }

  function collapse_below(id) {
    nodes.get(id)?.children?.forEach(close);
    open.add(id);
    on_change();
  }

  function collapse_all() {
    open.clear();
    if (root_ids.length > 0) open.add(root_ids[0]);
    on_change();
  }

  function patch_node(raw) {
    const node = nodes.get(raw.id);
    if (node) Object.assign(node, raw);
    return node;
  }

  function reload_children(id) {
    const node = nodes.get(id);
    if (!node) return Promise.resolve();
    const stale = node.children || [];
    stale.forEach((child_id) => {
      open.delete(child_id);
      forget(child_id);
    });
    node.children = null;
    node.promise = null;
    return load_children(id);
  }

  function forget(id) {
    const node = nodes.get(id);
    if (!node) return;
    node.children?.forEach(forget);
    open.delete(id);
    nodes.delete(id);
    root_ids = root_ids.filter((root_id) => root_id !== id);
  }

  function set_roots(list) {
    const next = list.map((raw) => add_node(raw).id);
    root_ids.filter((id) => !next.includes(id)).forEach(forget);
    root_ids = next;
  }

  const get = (id) => nodes.get(id);
  const parent_of = (id) => nodes.get(nodes.get(id)?.parent_id);
  const siblings_of = (id) => parent_of(id)?.children || (root_ids.includes(id) ? root_ids : [id]);

  function path_to(id) {
    const path = [];
    for (let node = nodes.get(id); node; node = nodes.get(node.parent_id)) path.unshift(node);
    return path;
  }

  function layout(metrics) {
    const { w, h, gap_x, gap_y, pad, ruler, levels } = metrics;
    const positions = new Map();
    const order = [];
    const edges = [];
    let rows = 0;
    let deepest = 1;

    function place(id) {
      const node = nodes.get(id);
      order.push(id);
      deepest = Math.max(deepest, node.depth);
      const kids = open.has(id) && node.children ? node.children : [];
      let y;
      if (kids.length === 0) {
        y = rows * (h + gap_y);
        rows += 1;
      } else {
        const ys = kids.map((child) => {
          edges.push([id, child]);
          return place(child);
        });
        y = (ys[0] + ys[ys.length - 1]) / 2;
      }
      positions.set(id, { x: pad + (node.depth - 1) * (w + gap_x), y: pad + ruler + y });
      return y;
    }

    root_ids.forEach(place);
    const width = pad * 2 + levels * w + (levels - 1) * gap_x;
    const height = pad * 2 + ruler + Math.max(rows, 1) * h + Math.max(rows - 1, 0) * gap_y;
    return { positions, order, edges, width, height, deepest };
  }

  return {
    get,
    parent_of,
    siblings_of,
    path_to,
    layout,
    load_children,
    expand,
    collapse,
    collapse_below,
    collapse_all,
    set_roots,
    add_node,
    patch_node,
    reload_children,
    forget,
    is_open: (id) => open.has(id),
    get root_id() {
      return root_ids.length > 0 ? root_ids[0] : null;
    },
    get root_ids() {
      return root_ids;
    }
  };
}
