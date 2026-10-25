// Every picture in Minibar Panic, drawn by Codex CLI's built-in image_gen (scripts/gen.mjs).
// The concept comes first and sets the look; everything else is drawn with it attached.
// refs: images attached to the run: other raw images by name, or `ref:<name>` for a reference sheet in
// assets-src/art/ref (contact sheets of hotel minibar photos found on Google Images; kept local, never committed).

export const STYLE = `STYLE: frantic, chaotic cartoon party-game art, like a hand-drawn microgame from a hyperactive Nintendo party game. Thick, confident, slightly wobbly dark ink outlines; chunky exaggerated rounded shapes that are a little squashed and bouncy; flat cel shading with ONE shadow tone and crisp white highlights; a little halftone dot texture inside the shadows. Saturated candy colours. The light is the cold glow of a fridge: icy white, mint and pale cyan, set against warm amber liquor, gold foil and hot alarm red. No text, no letters, no numbers, no logos, no brand names, no watermark, no UI, no speech bubbles, no frame or border. Any label is abstract: stripes, crests, dots and swirls, never writing.`

export const CUTOUT = `Isolated on a genuinely TRANSPARENT background (real alpha channel): no backdrop, no shelf, no floor, no cast shadow, no drop shadow, no glow, no outline halo. Everything is fully inside the canvas with a clear empty margin on all four sides: nothing touches an edge and nothing is cropped.`

const ITEM = (what) =>
  `A single minibar item for a game sprite, standing perfectly upright and seen straight on from the front at eye level (no tilt, no perspective from above), centred: ${what}. Drawn in the same style as the concept (the first attached image), as one clean sprite. It looks frosty-cold: a few tiny condensation droplets and a crisp white rim highlight.`

const item = (name, what, size = '1024x1536 (portrait)') => ({
  name,
  size,
  transparent: true,
  refs: ['concept'],
  prompt: ITEM(what),
})

export const ASSETS = [
  {
    name: 'concept',
    size: '1024x1536 (portrait)',
    refs: ['ref:sheet-fridges', 'ref:sheet-sensors'],
    prompt: `Concept art for a chaotic mobile game called Minibar Panic. The attached images are contact sheets of real hotel minibar photographs: the first shows open minibar fridges, the second shows the sensor trays and warning cards that charge guests when an item is lifted. Use them for what a hotel minibar really looks like; make a new cartoon picture, do not copy them.

We look straight into an open hotel minibar fridge from the front, so close that its opening fills the whole picture. Cool white plastic walls glowing with fridge light, a bright LED strip at the top. Three shelves, each with a chunky matte black sensor rail along its front edge, each rail dotted with small glowing green sensor lights, one under every item. On the top shelf four miniature liquor bottles (clear vodka with a red cap, amber whisky, pale-blue gin, a little cola bottle); on the middle shelf a split of champagne with gold foil, a tall square premium water bottle, a brown beer bottle and a slim neon-green energy drink can; on the floor of the fridge a triangular chocolate bar standing upright, a tube of crisps, a bag of gummy bears and a small jar of mixed nuts. One gummy-bear bag is being lifted by a cartoon hand, and the green light under it has turned alarm red; red sensor beams and little motion lines make it feel tense and funny.`,
  },
  {
    name: 'interior',
    size: '1024x1536 (portrait)',
    refs: ['concept', 'ref:sheet-fridges'],
    prompt: `The EMPTY inside of the same open hotel minibar fridge as the concept (the first attached image), seen straight on from the front so that the opening fills the whole canvas edge to edge. The second attached image is a contact sheet of real minibar photographs, for reference only.

One-point perspective with the vanishing point in the centre: the smooth white-grey moulded plastic back wall fills most of the middle of the picture; the side walls, ceiling and floor of the fridge recede towards it. A bright cool-white LED light strip glows across the ceiling and its light falls down the back wall, fading to a soft pale cyan towards the bottom. Small moulded ridges run along the side walls where shelves would slot in. A little frost in the back corners. The black rubber door seal frames the outer edges of the canvas.

COMPLETELY EMPTY: NO shelves, NO bottles, NO items, NO hands, NO sensor rails, nothing in front of the back wall. The middle of the picture must be calm and plain so that game sprites can be placed over it.`,
  },
  {
    name: 'door',
    size: '1024x1536 (portrait)',
    refs: ['concept', 'ref:sheet-fridges'],
    prompt: `The CLOSED door of the same hotel minibar fridge as the concept (the first attached image), seen straight on from the front so that the door fills the whole canvas edge to edge. The second attached image is a contact sheet of real minibar photographs, for reference only.

A glossy black door with softly rounded corners, a slim brushed-chrome vertical bar handle near the RIGHT edge, a tiny glowing green status light near the top right corner, and big soft diagonal reflections of a warm amber hotel bedside lamp sweeping across the gloss. A thin silver rim around the edge. The middle of the door is a calm, mostly plain glossy black area (game text will be printed over it later). No stickers, no text, no logos.`,
  },
  {
    name: 'shelf',
    size: '1536x1024 (landscape)',
    transparent: true,
    refs: ['concept'],
    prompt: `ONE single long, flat, horizontal minibar fridge shelf, drawn in the same style as the concept (the first attached image), seen from the front and very slightly from above. It is a slab of thick frosted glass with a little icy-cyan edge glow; along its whole front edge runs a chunky matte black plastic sensor rail with a slightly rounded top. The rail is plain: no lights, no dots, no buttons, no stickers.

The shelf is very wide and thin: it spans almost the full width of the canvas and is only about one fifth of the canvas height, centred vertically. Nothing on top of it.`,
  },
  item('vodka', 'a miniature 50 ml vodka "nip" bottle: short, clear glass with chunky shoulders, crystal-clear liquid, a bright red screw cap, and a white label with an abstract red crest'),
  item('whisky', 'a miniature 50 ml whisky bottle: a squat rounded flask shape, glowing amber-brown liquid, a black screw cap, and a cream label with a little gold stag-antler shape'),
  item('gin', 'a miniature 50 ml gin bottle: a tall-ish square bottle tinted pale icy blue, clear liquid, a silver screw cap, and a juniper-green label with a botanical leaf pattern'),
  item('cola', 'a small classic curvy glass soda bottle full of dark cola with tiny bubbles, a red crimped metal cap and a plain red ribbon label band around the waist'),
  item('champagne', 'a small split bottle of champagne: dark bottle-green glass, a fat gold foil wrapper over the cork and neck, a cream oval label with a gold crown shape'),
  item('water', 'a tall premium mineral water bottle: a squarish rounded-rectangle bottle of clear blue-tinted plastic, a bright blue screw cap, a label showing an abstract hibiscus flower and a tropical palm shape'),
  item('beer', 'a short stubby brown glass beer bottle with a gold crimped cap, a green oval label with a little hop-cone shape, beads of condensation'),
  item('energy', 'a slim tall energy drink can: black with a neon lime-green lightning-bolt stripe and a silver ring-pull top'),
  item('chocolate', 'a long triangular-prism chocolate bar box standing upright on its end: a golden yellow carton with a red stripe and a little mountain-peak shape, one end torn to show triangular chocolate peaks'),
  item('chips', 'a tall cylindrical tube of potato crisps: a bright orange can with a wavy yellow crisp pattern and a silver peel-off lid with a little tab'),
  item('gummies', 'a small stand-up clear plastic bag of gummy bears: you can see red, green, yellow and orange gummy bears through the window, with a purple top band and a little hanging hole at the top', '1024x1024 (square)'),
  item('nuts', 'a small squat glass jar of fancy mixed nuts (cashews, almonds, pecans) with a shiny gold screw lid and a little black ribbon tag', '1024x1024 (square)'),
  {
    name: 'sensor',
    size: '1024x1024 (square)',
    transparent: true,
    refs: ['concept'],
    prompt: `The minibar's sensor, as a character, drawn in the same style as the concept (the first attached image): a small glossy black ceiling-mounted dome like a tiny security camera, hanging from a short black stalk at the top, with ONE big glowing alarm-red lens in the middle that looks like a single suspicious eye, a tiny antenna and two little blinking side lights. Menacing but cute. Seen straight on from the front.`,
  },
  {
    name: 'housekeeper',
    size: '1024x1536 (portrait)',
    transparent: true,
    plain: false,
    refs: ['concept'],
    cutout: `Isolated on a genuinely TRANSPARENT background (real alpha channel): no backdrop, no wall, no door, no cast shadow, no glow. The ONE exception to empty margins: the figure is cut off by the RIGHT edge of the canvas, because they are leaning in from off-screen on the right. The top, left and bottom edges stay clear.`,
    prompt: `A cartoon hotel housekeeper peeking in sideways from the RIGHT edge of the picture, drawn in the same style as the concept (the first attached image): we see their head, one shoulder and one hand gripping an imaginary edge, leaning in from the right and staring to the LEFT with deeply suspicious narrowed eyes and one eyebrow raised sky-high. A crisp grey-and-white housekeeping tunic with a white collar, a little white cap, hair pulled back in a tight bun, a fluffy feather duster tucked behind one ear. Funny, nosy and dramatic.`,
  },
  {
    name: 'paw',
    size: '1536x1024 (landscape)',
    transparent: true,
    refs: ['concept'],
    cutout: `Isolated on a genuinely TRANSPARENT background (real alpha channel): no backdrop, no cast shadow, no glow. The ONE exception to empty margins: the arm is cut off by the LEFT edge of the canvas, because it reaches in from off-screen on the left. The top, right and bottom edges stay clear.`,
    prompt: `A mischievous cartoon raccoon arm reaching in horizontally from the LEFT edge of the picture towards the right, drawn in the same style as the concept (the first attached image): a furry grey forearm with black-and-grey rings, ending in a small black hand with five nimble little fingers spread open, ready to snatch something. Sneaky and fast, with a couple of speed lines.`,
  },
  {
    name: 'hero',
    size: '1024x1024 (square)',
    transparent: true,
    refs: ['concept'],
    prompt: `The player: a panicking hotel guest drawn in the same style as the concept (the first attached image), full body, tiptoeing in a sneaky crouch. A fluffy white hotel bathrobe with the belt half-undone, white hotel slippers, messy short dark hair, huge guilty wide eyes, a nervous toothy grin, big sweat drops flying off their head. They hug a miniature vodka bottle, a miniature whisky bottle and a bag of gummy bears against their chest.`,
  },
  {
    name: 'room',
    size: '1536x1024 (landscape)',
    refs: ['concept', 'ref:sheet-rooms'],
    prompt: `A hotel room late at night, drawn in the same style as the concept (the first attached image). The second attached image is a contact sheet of real hotel rooms and minibar cabinets, for reference only. Warm amber light from one bedside lamp, the rest of the room in deep plum and navy shadow, a patterned hotel carpet, the corner of a big bed with crisp white sheets, heavy curtains with a sliver of city lights. In the middle, a dark wooden cabinet with its little minibar fridge door wide open, spilling a cold white-blue glow across the carpet. Nobody in the room. Cosy, sneaky, a little ominous.`,
  },
]
