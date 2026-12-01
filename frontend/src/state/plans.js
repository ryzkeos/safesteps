import { create_plan, delete_plan, fetch_plans } from '../services/plans_api.js';
import { create_store } from './store.js';

export const plans = create_store({ status: 'idle', items: [], saved_node_ids: [], error: null });

export async function load_plans() {
  plans.set((state) => ({ ...state, status: 'loading', error: null }));
  try {
    const data = await fetch_plans();
    plans.set({ status: 'ready', items: data.plans, saved_node_ids: data.saved_node_ids, error: null });
  } catch (error) {
    plans.set((state) => ({ ...state, status: 'error', error: error.message }));
    throw error;
  }
}

export function reset_plans() {
  plans.set({ status: 'idle', items: [], saved_node_ids: [], error: null });
}

export async function save_plan(node_id) {
  const plan = await create_plan(node_id);
  plans.set((state) => ({
    ...state,
    items: [plan, ...state.items.filter((item) => item.id !== plan.id)],
    saved_node_ids: [...new Set([...state.saved_node_ids, node_id])]
  }));
  return plan;
}

export async function remove_plan(id) {
  await delete_plan(id);
  plans.set((state) => {
    const gone = state.items.find((item) => item.id === id);
    return { ...state, items: state.items.filter((item) => item.id !== id), saved_node_ids: state.saved_node_ids.filter((node_id) => node_id !== gone?.node_id) };
  });
}

export const is_saved = (node_id) => plans.get().saved_node_ids.includes(node_id);
