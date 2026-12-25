import * as demons from './monsters_demons.js';
import * as devils from './monsters_devils.js';
import * as people from './monsters_people.js';
import * as beasts from './monsters_beasts.js';
import * as ambush from './monsters_ambush.js';

const GROUPS = [demons, devils, people, beasts, ambush];
export const EXTRA_BUILDERS = Object.assign({}, ...GROUPS.map(g => g.builders));
export function classifyExtra(n) {
  for (const g of GROUPS) {
    const spec = g.classify(n);
    if (spec) return spec;
  }
  return null;
}
