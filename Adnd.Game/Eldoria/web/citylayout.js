// Where the city of Mythgar sits and how far the ground is levelled around it. Shared by the terrain (which
// flattens itself here) and the city builder, so both agree on the height of the ground.
export const CITY = {
  x: 0,
  z: 0,
  height: 10,
  wall: 60,         // half the side of the walled square
  gateHalf: 7,      // half the width of the south gate
  flatInner: 150,   // ground is perfectly level inside this radius ...
  flatOuter: 210,   // ... and blends back into the wilderness by here
  safe: 150         // no random encounters inside this radius
};

// Where the party appears: on the road outside the south gate, facing it.
export const CITY_START = { x: 0, z: 100 };

// Roads leading out of the gate and to the Training Grounds, as polylines of [x, z] with a width. Used by the city
// builder and drawn on the maps.
const southRoad = [];
for (let z = CITY.wall; z <= 330; z += 4) southRoad.push([z > 170 ? 22 * Math.sin((z - 170) * 0.025) : 0, z]);
export const ROADS = [
  { pts: southRoad, width: 7 },
  { pts: [[0, 108], [24, 106], [48, 98], [66, 86], [78, 76], [80, 75]], width: 5 }
];

// The places that can be entered. (x, z) is the spot at the door that triggers the question.
export const PLACES = [
  { id: 'Temple', name: 'the Temple of Chant', x: 0, z: -21, color: '#e8e8f4' },
  { id: 'Tavern', name: "Gilgamesh's Tavern", x: 22, z: 0, color: '#e8a040' },
  { id: 'AdventuresInn', name: "the Adventurer's Inn", x: -13, z: 38, color: '#6ac0f0' },
  { id: 'Shop', name: "Boltac's Trading Post", x: 14, z: 38, color: '#f0d040' },
  { id: 'TrainingGrounds', name: 'the Training Grounds', x: 78, z: 75, color: '#f07060' }
];

// The way down into the Dungeon of Mythgar, just outside the south gate. (x, z) is the spot in front of the opening
// that triggers the question.
export const DUNGEON_ENTRANCE = { id: 'Dungeon', name: 'the Dungeon of Mythgar', x: 45, z: 131, r: 3.5, color: '#c04040', dungeon: true };

// Dragonfly stations: one by the city gate and one in each corner of the known world. The party can fly between
// them for FLY_COST_GP per traveler. (x, z) is the middle of the landing platform; walking onto it asks about flying.
export const FLY_COST_GP = 10;
export const STATIONS = [
  { id: 'Gate', name: 'Mythgar Gate Roost', x: -34, z: 125, r: 5 },
  { id: 'NorthWest', name: 'Stormwatch Roost', x: -900, z: -900, r: 5 },
  { id: 'NorthEast', name: 'Eaglecrest Roost', x: 900, z: -900, r: 5 },
  { id: 'SouthWest', name: 'Mistmere Roost', x: -900, z: 900, r: 5 },
  { id: 'SouthEast', name: 'Dragonspire Roost', x: 900, z: 900, r: 5 }
];

// A stable beside each dragonfly roost where horses are bought for HORSE_COST_GP each. The party rides them
// afterwards. The barn stands 24 units east and 4 north of its roost with its open front turned toward the city
// centre; (x, z) is the spot 8 units in front of that opening, where standing asks about buying horses.
export const HORSE_COST_GP = 10;
export const STABLES = STATIONS.map(s => {
  const bx = s.x + 24, bz = s.z - 4;
  const len = Math.hypot(CITY.x - bx, CITY.z - bz) || 1;
  const fx = (CITY.x - bx) / len, fz = (CITY.z - bz) / len;
  return {
    id: 'Stable-' + s.id,
    name: s.id === 'Gate' ? 'Mythgar Gate Stable' : s.name.replace(' Roost', ' Stable'),
    bx, bz, facing: Math.atan2(fx, fz), x: bx + fx * 8, z: bz + fz * 8, r: 3.5, station: s.id
  };
});
