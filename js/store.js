// localStorage that never throws. Some browsers (Safari with cookies blocked,
// strict privacy modes, some in-app webviews) throw on *any* storage access,
// which would otherwise stop the whole app from loading. Falls back to memory.

const memory = new Map();

export const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return memory.has(key) ? memory.get(key) : null;
    }
  },
  set(key, value) {
    const v = String(value);
    try {
      localStorage.setItem(key, v);
    } catch {
      memory.set(key, v);
    }
  },
};
