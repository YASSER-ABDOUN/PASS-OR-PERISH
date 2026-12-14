// Positions are native pixels on the original floor artwork.
const flames = (positions, radius = 66) => positions.map(([x, y]) => ({x, y, radius, kind: "flame"}));
const screens = (xs, y) => xs.map(x => ({x, y, radius: 36, kind: "screen"}));

export const floorLights = [
  [
    ...flames([[225, 1075], [338, 1147], [541, 1288], [830, 1287], [599, 714], [806, 714], [1023, 811], [1927, 674]]),
    ...screens([1499, 1558, 1618, 1682, 1741, 2115, 2166, 2218, 2282, 2347, 2414], 650),
    ...screens([1604, 1726, 1781, 2139, 2187, 2307, 2357], 982),
    ...screens([1527, 1603, 1739, 1801, 2070, 2119, 2180, 2352, 2421, 2496], 1131)
  ],
  [
    ...flames([[610, 702], [806, 703], [358, 809], [1024, 806], [474, 880], [603, 804],
      [709, 786], [821, 804], [936, 880], [465, 987], [935, 987], [577, 1084], [820, 1084]], 57),
    ...screens([1451, 1514, 1564, 1613, 1673, 1724, 2127, 2186, 2235, 2290, 2344, 2403], 698)
  ],
  [
    ...flames([[565, 680], [790, 681], [314, 774], [985, 773], [453, 857], [563, 807],
      [677, 784], [798, 807], [899, 856], [426, 972], [926, 970], [674, 1076]], 57),
    ...flames([[1444, 763], [1551, 763], [1656, 762], [2067, 764], [2190, 763],
      [2300, 763], [1206, 1065]], 42)
  ]
];

export const pointsOfInterest = [
  [
    {x: 695, y: 1000, label: "Department crest",
      detail: "The blue mosaic marks the center of the ground floor. The upper galleries look down onto this same spot."},
    {x: 471, y: 226, label: "Lecture board",
      detail: "The front desk faces two rows of seats. A small lamp sits beneath the board."},
    {x: 1495, y: 737, label: "Computer workstation",
      detail: "The monitors are still on. Chairs are tucked beneath the shared workbench."},
    {x: 2486, y: 1082, label: "Lab bookshelf",
      detail: "Binders and manuals fill the shelves beside the computer benches."}
  ],
  [
    {x: 702, y: 787, label: "Atrium railing",
      detail: "Look over the ironwork and you can see the blue crest on the ground floor."},
    {x: 504, y: 230, label: "First-floor whiteboard",
      detail: "The board has been wiped for the next class. The clock hangs to its left."},
    {x: 1515, y: 770, label: "Computer lab bench",
      detail: "A row of workstations faces the wall, with a shared table for group work behind it."},
    {x: 1577, y: 1088, label: "Classroom whiteboard",
      detail: "Four columns of desks face the whiteboard. Reference books are kept on the shelf by the wall."}
  ],
  [
    {x: 487, y: 233, label: "Library shelves",
      detail: "The tall shelves frame the reading room. The narrow aisles on either side lead back to the entrance."},
    {x: 675, y: 606, label: "Reading table",
      detail: "Readers have left two open books on the table nearest the double doors."},
    {x: 1710, y: 784, label: "Candlelit reading room",
      detail: "Small lamps light the long reading table. Reference volumes line the wall behind it."},
    {x: 1271, y: 1139, label: "Librarian's desk",
      detail: "A globe stands beside the shelves. The desk faces the reading hall through a side door."}
  ]
];

const glowCache = new Map();

const sceneLights = new WeakMap();
export function lightsFor(data) {
  if (!data.lights) return floorLights[data.floor] ?? [];
  const cached = sceneLights.get(data);
  if (cached?.source === data.lights) return cached.lights;
  const lights = data.lights.map(({points: [[x,y]], radius, kind}) => ({x,y,radius,kind}));
  sceneLights.set(data, {source: data.lights, lights});
  return lights;
}

export function invalidateLights(data) { sceneLights.delete(data); }

function glowSprite({radius, kind}) {
  const key = `${kind}:${radius}`;
  if (glowCache.has(key)) return glowCache.get(key);
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = radius * 2;
  const context = sprite.getContext("2d");
  const glow = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
  const rgb = kind === "flame" ? "255, 165, 75" : "103, 176, 255";
  glow.addColorStop(0, `rgba(${rgb}, .24)`);
  glow.addColorStop(.28, `rgba(${rgb}, .13)`);
  glow.addColorStop(.7, `rgba(${rgb}, .036)`);
  glow.addColorStop(1, `rgba(${rgb}, 0)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, sprite.width, sprite.height);
  glowCache.set(key, sprite);
  return sprite;
}

export function drawLights(ctx, lights, view, time, reducedMotion) {
  const width = view.width / view.scale;
  const height = view.height / view.scale;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const light of lights) {
    const {x, y, radius, kind} = light;
    if (x + radius < view.x || x - radius > view.x + width ||
        y + radius < view.y || y - radius > view.y + height) continue;
    // Keep the source fixed on the painted bulb while varying its intensity.
    const level = kind === "flame" ? .26 : .19;
    ctx.globalAlpha = reducedMotion ? level :
      level + .04 * Math.sin(time * (kind === "flame" ? 5.4 : 2.1) + x) + .018 * Math.sin(time * 12.7 + y);
    ctx.drawImage(glowSprite(light), x - radius, y - radius);
  }
  ctx.restore();
}

export function drawContactShadow(ctx, x, y, lights) {
  let nearest, distance = 144 ** 2;
  for (const light of lights) {
    if (light.kind !== "flame") continue;
    const d = (light.x - x) ** 2 + (light.y - y) ** 2;
    if (d < distance) { nearest = light; distance = d; }
  }
  ctx.save();
  ctx.translate(x, y - 1);
  if (nearest) {
    const dx = (x - nearest.x) / 144;
    const dy = (y - nearest.y) / 144;
    ctx.fillStyle = "rgba(15, 17, 31, .15)";
    ctx.beginPath();
    ctx.ellipse(dx * 11, dy * 5, 13, 4, dx * .4, 0, Math.PI * 2);
    ctx.fill();
  }
  const contact = ctx.createRadialGradient(0, 0, 1, 0, 0, 11);
  contact.addColorStop(0, "rgba(12, 13, 26, .58)");
  contact.addColorStop(.55, "rgba(12, 13, 26, .30)");
  contact.addColorStop(1, "rgba(12, 13, 26, 0)");
  ctx.scale(1, .43);
  ctx.fillStyle = contact;
  ctx.fillRect(-11, -11, 22, 22);
  ctx.restore();
}

export function footSurface(floor, area, x, y) {
  if (floor === 0 && x < 340 && y >= 1200) return "stone";
  if (floor === 2 && /office/i.test(area)) return "rug";
  if (floor === 2 && /reading room/i.test(area)) return "wood";
  return "tile";
}
