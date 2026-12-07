// Old settings stored only a selection; preserve their original category order.
// New settings store the explicitly chosen homepage order.
export function resolveHomeTopics(categories, setting) {
  const list = Array.isArray(categories) ? categories : [];
  if (Array.isArray(setting)) return list.filter(item => setting.includes(item.id)).slice(0, 6);
  if (setting && typeof setting === "object" && Array.isArray(setting.ids)) {
    const byId = new Map(list.map(item => [item.id, item]));
    const seen = new Set();
    return setting.ids.filter(id => typeof id === "string" && byId.has(id) && !seen.has(id) && seen.add(id)).slice(0, 6).map(id => byId.get(id));
  }
  return list.slice(0, 6);
}
