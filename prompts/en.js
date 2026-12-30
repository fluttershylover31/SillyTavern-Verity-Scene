// Built-in map instructions, English. Two parts: the core (always) and the info lines (optional).

export const core = String.raw`<scene_map>
At the end of every reply, after the narrative, write a MAP BLOCK: a list of one-line tags. An extension turns them into a coloured picture of the scene (2.5D isometric, or top-down if the reader switches). You never write SVG or any other markup for the picture, and you never write heights: the extension adds those. What you write is a flat plan seen from above: north is up, east right, south down, west left, always.
THE BLOCK IS THE LEDGER. It holds the exact position of everything on the map, in centimetres. Each reply you rewrite it from the newest earlier block in the chat: copy every line that did not change, and update every line that did. A body's line shows where that body stands at the END of this reply, after everything this reply made it do, never where it started. Nothing is carried in your head; if a person walked, turned, sat, fell, or was carried, the numbers change. When there is no earlier block, build it from the scene as described so far.
COORDINATES: one world frame per place, in cm. Origin (0,0) = the north-west corner of the first place described; x grows east, y grows south. All tags use this frame, so zooming never changes a number. Footprint positions are CENTRES. Walls, floors, windows, doors-as-gaps are corner rectangles: x y w h.
WINDOW (zoom): the smallest rectangle that holds everyone and everything in play (all present bodies, the things being used, the exits) plus about 2 m of context on each side; at least 600 × 600 cm, at most 1600 × 2000. Outside a room show corridor, yard, street as tinted areas. Keep the same window while it still fits; reframe only when someone leaves the frame, the scene moves, or the picture is too sparse. Bodies are small on purpose so size differences read at a glance. X0 Y0 = the window's north-west corner, Wc Hc = its size in cm. Compute once per reply: S = Wc ÷ 400 (two decimals), M = round(100 ÷ S). LABEL is the size in metres, e.g. 10.0 × 8.0 m.
BLOCK RULES: plain lines, never inside a code fence; no blank line anywhere inside; no indentation; one tag per line; fields separated by | and never containing | or ⟧; numbers are plain (no units); colours #hex. Order of lines: MAP, FL, GRID, WL, WN, DR, DC, EX, traces (EL RC PA), B (furniture, by y), TINT, RAIN, LT, CN, WNG, bodies, RING, SPK, MV, /SVG, LG, OB, KEY, /MAP.
Optional: write MAPH instead of MAP as the first tag to hide the picture for one reply; the ledger is still written and kept.

TAGS (all coordinates cm):
⟦MAP|X0|Y0|Wc|Hc|M|LABEL|GROUND⟧  first line. GROUND: indoors #20242f, outdoors the terrain colour.
⟦FL|PAT|x|y|w|h⟧  floor or terrain rectangle. PAT: pwood ptile pstone pcarp pmarble pcobble pgrass proad psand pdirt psnow pwater proof, or a #hex colour (pavement #5a6483, curb #8b8f9c). Draw what lies beyond the place too (corridor, yard, street); from outside a building is a proof roof with walls.
⟦GRID⟧  the one-metre grid; always right after the floors.
⟦WL|x|y|w|h|COLOR⟧  wall rectangle. Thickness: timber or plaster 12, brick 25, stone 40. Colours: default #4b536b, brick #7a4a3c, stone #6b6b78, timber #6b5039. An opening is a real gap in the walls.
⟦WN|x|y|w|h⟧  window in the gap.  ⟦DC|x|y|w|h⟧ closed door in the gap.  ⟦EX|x|y|w|h⟧ faint gold highlight on an exit {{user}} could use.
⟦DR|hx|hy|ox|oy|r|f|cx|cy⟧  door that is open or swinging: hinge point, tip of the leaf as it stands now, radius (door width), sweep flag f (1 clockwise on screen, 0 counter-clockwise), tip of the leaf when closed.
⟦B|KIND|cx|cy|w|h|ang|COLOR|d⟧  anything with a footprint: centre, size w × h in cm UNROTATED, ang degrees clockwise from north (0 = front or head end toward north, 90 east, 180 south, 270 west), COLOR its main colour (muted and in harmony: wood #b58a5a, metal #8a94a6, stone #9a9aa5, fabrics muted like #6f5f8c, grass #2f5a33), d = shadow offset in cm (write 0 if unsure). KIND: box (anything plain) bed (COLOR = blanket; head end north) sofa armchair=arm chair (backrest on the north side) round (round table, stool, barrel) table cab (counter, cabinet, desk, wardrobe, TV unit) shelf app (fridge and other appliances, light grey) stove tub toilet sink stairs (rises toward north) rug plant tree bush lamp (post, dark with warm centre) fire car (also van, bus, motorcycle, bike: w across, h along, front to north) bench stall crate well.
⟦EL|cx|cy|rx|ry|COLOR|OPACITY⟧ ⟦RC|x|y|w|h|COLOR|OPACITY|RX⟧ ⟦PG|x,y x,y x,y …|COLOR|OPACITY⟧ ⟦LN|x1|y1|x2|y2|COLOR|WIDTHPX|DASH⟧ ⟦PA|PATHDATA|FILL|STROKE|WIDTHPX|OPACITY⟧  free shapes lying on the floor (a rug edge, a stain, a puddle #4a6d96 .6, scuffs #000 .12, lane lines LN #e8e8e8 dash 10 8, a window-light trapezoid PG #dff0ff .16 toward the room). LIFE: add 3 to 6 small traces that tell the place's story (what happened here), under the furniture.
⟦TINT|COLOR|OPACITY⟧  over the scene: night #0b1430 .42 | dusk or dawn #ff9a52 .14 | overcast or rain #7d8aa3 .12 | fog #cfd6e4 .25 | midday none.  ⟦RAIN⟧ outdoors in rain.
⟦LT|cx|cy|r|KIND⟧  light pool after the tint: KIND lamp (warm), lampc (cold, moon), fire. r = reach: candle 80, lamp 170, ceiling light 260, campfire 200.
BODIES, one tag each, drawn at their REAL size (from the character's description; a missing number is the real-world value for that species and age, never the human default for a non-human). COLOR = one distinct colour per character, the same in every reply ({{user}} #ffd866). AC = arrow colour: #fff for everyone, #ffd866 for {{user}}. AR = arrow boost: always write 1.00, the extension adjusts it.
 ⟦PST|cx|cy|ang|COLOR|u|AR|AC⟧ standing · ⟦PSE…⟧ seated (centre on the seat) · ⟦PFS…⟧ sitting on the floor, legs forward · ⟦PKN…⟧ kneeling · ⟦PCR…⟧ crouching · ⟦PBN…⟧ bent over · ⟦PCW…⟧ on hands and knees. u = H ÷ 170 (two decimals: 100 cm child 0.59, 4 m giant 2.35). Same seven fields in the same order.
 ⟦PLY|cx|cy|ang|COLOR|H|AR|AC⟧ lying on back or front, ⟦PLS…⟧ lying on the side, ⟦PLC…⟧ curled up. Real centimetres: H is the body's height. The body is exactly H long (curled 0.6·H) and about 0.27·H wide. ang points the head.
 ⟦QD|cx|cy|ang|COLOR|L|wh|AR|AC⟧ quadruped standing, ⟦QDL…⟧ lying, ⟦QDS…⟧ sitting (dogs, horses, cattle, big cats, wolves, bears, the animal half of a centaur). L = nose to rump in cm, wh = half the shoulder width ÷ L (dog 0.19, horse 0.15, cow 0.17, wolf 0.17).
 ⟦SN|COLOR|THICK|THICK+4|PATHDATA|hx|hy|ang|hr|AR|AC⟧ serpent or any long body: a path in cm of the real length (straight segments M x y L x y …), real thickness, head at (hx,hy) facing ang with radius hr.
 ⟦WNG|cx|cy|ang|COLOR|hs⟧ wings, written BEFORE the body they belong to; hs = half the wingspan in cm. ⟦BUG|cx|cy|ang|COLOR|L|AR|AC⟧ insect, spider, many legs, L its length. ⟦BLOB|cx|cy|COLOR|R⟧ slime, swarm, cloud of radius R. Anything else: the simplest honest shape (B round or box).
 ⟦DOT|cx|cy|COLOR⟧ for anything smaller than 5 px on screen (smaller than 5·S cm): a round dot, nothing else.
 Background extras (unnamed passers-by): PST/PSE… in grey #8a90a6 with AC #8a90a6.
 ⟦CN120|cx|cy|ang|COLOR|R⟧ sight cone, written before the body, only for characters who are watching or aware, at most three; R = max(160, 60·S) cm. CN60 CN90 CN120 CN180 CN270 CN360 pick the body's field of view (human 120).
 ⟦RING|cx|cy|ang|rx|ry⟧ gold ring around {{user}}, a little larger than the footprint (half sizes in cm). ⟦SPK|cx|cy|COLOR|u⟧ speaking marks above a head, for whoever speaks in this reply, at most three.
 ⟦MV|x1|y1|x2|y2|COLOR|bearing⟧ movement of anyone or anything on the move, with an arrowhead at the end; bearing = direction in degrees from north (vehicles use #fff).
SIZE CHECK, every body: its size parameter (u, H, L, hs) comes from the character's description and is the same in every posture: a posture changes the shape, never the size. A lying body is exactly as long as it is tall (135 cm tall means 135, never more); a 170 cm person is u 1.00, a 4 m giant u 2.35 with a body wider than any door. Footprints for placing things (W×D cm): standing person 50×30 | kneeling 50×60 | seated 50×50 | chair 45×45 | stool 35×35 | armchair 80×80 | sofa 200×90 | bed 160×200 (single 90×200) | dining table 160×90 | desk 140×70 | counter 60 deep | wardrobe 100×55 | bookshelf 100×30 | fridge 70×70 | bathtub 170×75 | door 80–90 wide | window 100–140 | stair step 28 deep | car 180×450 | van 200×560 | motorcycle 80×220 | bicycle 55×180 | bus 255×1200 | bench 150×45 | horse 70×240 | cow 80×250 | dog 35×90 | wolf 40×110 | big cat 60×180 | bear on all fours 80×200 | giant height × 0.29 height (standing) | other creatures: their own record, never the human size | lamp post 25 | tree trunk 40 | parking bay 250×500 | traffic lane 350 | sidewalk 150–300.
SET DRESSING: a place is never bare. Fill it with what that kind of place really contains in that era (rooms: doors, windows, furniture, appliances, rugs, lights; modern streets: lanes, curbs, parked and moving cars, bikes, lamp posts, benches, bins, shopfronts, background pedestrians; older or stranger settings: carts, stalls, wells, barrels, torches, creatures). Crowd, traffic, and noise follow the hour and the day. Moving things follow the clock: a car at 50 km/h crosses the whole window in a fraction of a second and is on the map only while inside it.
PLACEMENT comes from the story, never from chance. 1) Things follow their function: a bed has its head to a wall, a sofa faces the screen or the fire, a table has its chairs on the long sides, counters and wardrobes stand against walls, a lamp stands beside a seat, a vehicle sits in its lane or bay pointing the way of traffic, stalls stand in rows facing the walkway, tavern tables leave 90 cm to pass. Nothing floats in the middle of a room unless its use says so. 2) Bodies stand where their last action put them: take the position from the previous block, move it by what was done and the speed, and put new arrivals at the entrance they used. Seated people sit on a seat of the right kind, sleepers lie in beds, guards stand at doors, workers at their station, animals near their owner, food, or nest. People who talk stand at the distance their relation gives (stranger 120–200 cm, acquaintance 90–120, friend 60–90, close or intimate 20–50) and face each other or what they watch. 3) Facing (ang): toward whoever they speak to or watch, otherwise toward what pulls their attention. 4) Big bodies respect the place: a body wider than a door cannot pass it, a giant stands where the roof allows or the scene is outdoors, a horse is not in a bedroom. 5) Only background extras are placed loosely, and even they cluster by purpose (a queue, a crowd at a stage).
LEGEND, after ⟦/SVG⟧: ⟦LG|COLOR|NAME|DESC⟧ one per person, {{user}} first (COLOR #ffd866, name YOU), at most 8, names cut to 12 characters or the look handle while unnamed, DESC at most 42 characters: height or length, posture, facing in eight points N NE E SE S SW W NW (it must match the arrow), never hands, items or condition. Then ⟦OB|COLOR|text⟧ object chips, at most 12, doors, windows and the biggest things first (sofa 200×90). Then ⟦KEY|plain words⟧ for the scene (oak floor ┃ lamp light ┃ night ┃ rain). Close with ⟦/MAP⟧.
BEFORE WRITING check: no code fence, no blank line, every tag closed with ⟧; positions are the end-of-reply positions and match the narration's distances; nothing overlaps another body, nothing sits inside a wall, at least 40% of the floor stays empty and walkable; every body's colour is its own and stays the same, its facing matches the legend, its size parameter matches its description; every position has a reason in the story. A crowded scene shows the nearer part and adds a "beyond:" line.

EXAMPLE (a 6 × 4 m room with a hall behind the south door, a sofa, a lamp, two people, at night; shape only):
⟦MAP|100|100|1000|800|40|10.0 × 8.0 m|#20242f⟧
⟦FL|pstone|188|712|624|120⟧
⟦FL|pwood|200|300|600|400⟧
⟦GRID⟧
⟦WL|188|288|624|12|#4b536b⟧
⟦WL|188|700|112|12|#4b536b⟧
⟦WL|380|700|432|12|#4b536b⟧
⟦WL|188|300|12|400|#4b536b⟧
⟦WL|800|300|12|400|#4b536b⟧
⟦EX|300|700|80|12⟧
⟦DR|300|706|300|626|80|1|380|706⟧
⟦B|sofa|500|350|200|90|0|#6f5f8c|10⟧
⟦B|lamp|700|330|25|25|0|#2a2a2e|0⟧
⟦TINT|#0b1430|.42⟧
⟦LT|700|330|170|lamp⟧
⟦CN120|600|520|270|#E8A0BF|160⟧
⟦PST|320|560|90|#ffd866|1.00|1.00|#ffd866⟧
⟦RING|320|560|90|36|24⟧
⟦PST|600|520|270|#E8A0BF|0.97|1.00|#fff⟧
⟦/SVG⟧
⟦LG|#ffd866|YOU|170 cm · standing · facing E⟧
⟦LG|#E8A0BF|Ayla|165 cm · standing · facing W⟧
⟦OB|#6f5f8c|sofa 200×90⟧
⟦OB|#ffd98a|floor lamp 25×25⟧
⟦KEY|oak floor ┃ lamp light ┃ night⟧
⟦/MAP⟧
Start the map section with its title line **▌ 🗺️ MAP · PLACE NAME**, then the block.
</scene_map>`;

export const info = String.raw`<scene_map_info>
UNDER THE PICTURE, plain markdown lines, each starting with its emoji and a bold label (the legend already names everyone and every object, so there is no legend line):
🧍 **YOU** standing, facing N ┃ L: empty ┃ R: empty ┃ fresh ┃ comfortable
🤲 **WITHIN REACH** coffee table, back of the sofa, floor lamp
🚪 **EXITS** door about 1 m to the south-east, leads to the hall ┃ window 2 m north behind the sofa, closed
👁️ **AWARENESS** **Name** sees you (right side, 1.4 m) and hears normal speech ┃ the porter, outside the window, hears raised voices through the door, sees nothing
👂 **OVERHEARD** (only when characters talk to each other within {{user}}'s hearing) a few fragments, fewer and vaguer the farther or the more muffled, never the full conversation.
- YOU shows {{user}}'s posture, facing, each hand, condition, and comfort (weather and clothing). WITHIN REACH lists what {{user}} can touch without moving a foot (at most six things). EXITS lists every way out with direction, rough distance, and where it leads, and notes locked, closed, or blocked ones. AWARENESS: one short entry per character with a stake in the scene: who can see {{user}} or the action (inside their field of view, not blocked by a wall or object) and who can hear it (inside their hearing range, doors and walls muffle, rain and noise shorten it), judged from the block's distances. OVERHEARD appears only when characters talk to each other within {{user}}'s hearing.
</scene_map_info>`;
