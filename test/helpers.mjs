import fs from "node:fs";
import vm from "node:vm";

const source = (name) => fs.readFileSync(new URL(`../extension/${name}`, import.meta.url), "utf8");

// Roda os scripts da extensão, que não são módulos, num contexto isolado.
export function loadScripts(names, globals = {}) {
  const context = vm.createContext({ URL, AbortSignal, setTimeout, clearTimeout, ...globals });
  for (const name of names) vm.runInContext(source(name), context, { filename: name });
  return context;
}

export function fakeChrome(initial = {}, { granted = true } = {}) {
  const store = structuredClone(initial);
  const alarms = new Map();
  const listeners = { storage: [], message: [], permission: [] };
  const event = (list = []) => ({ addListener: (fn) => list.push(fn) });
  const chrome = {
    storage: {
      local: {
        get: async (keys) => {
          const out = {};
          for (const k of [keys].flat()) if (k in store) out[k] = structuredClone(store[k]);
          return out;
        },
        set: async (patch) => {
          const changes = {};
          for (const [k, v] of Object.entries(patch)) {
            changes[k] = { oldValue: store[k], newValue: structuredClone(v) };
            store[k] = structuredClone(v);
          }
          for (const fn of listeners.storage) fn(changes, "local");
        },
      },
      onChanged: event(listeners.storage),
    },
    alarms: {
      get: async (name) => alarms.get(name),
      create: async (name, opts) => void alarms.set(name, opts),
      clear: async (name) => alarms.delete(name),
      onAlarm: event(),
    },
    permissions: { contains: async () => granted, onAdded: event(listeners.permission) },
    runtime: { onInstalled: event(), onStartup: event(), onMessage: event(listeners.message) },
  };
  const syncNow = () => new Promise((done) => listeners.message[0]({ type: "syncNow" }, null, done));
  return { chrome, store, alarms, syncNow };
}
