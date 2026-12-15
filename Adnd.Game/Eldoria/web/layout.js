import { bridge } from './bridge.js';

const saved = globalThis.__eldoriaLayout ?? {};

export const layout = {
  get(key) {
    if (typeof saved[key] === 'string') return saved[key];
    try {
      const value = localStorage.getItem(key);
      if (value !== null) {
        saved[key] = value;
        bridge.post({ type: 'panelLayout', key, value });
      }
      return value;
    } catch { return null; }
  },
  set(key, value) {
    if (saved[key] === value) return;
    saved[key] = value;
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
    bridge.post({ type: 'panelLayout', key, value });
  }
};

for (const name of ['hud', 'log', 'fxbar', 'help', 'map'])
  for (const prefix of ['panel', 'pos', 'size']) layout.get(`eldoria.${prefix}.${name}`);
for (const key of ['eldoria.combatLogBox', 'eldoria.combatLogCollapsed']) layout.get(key);
