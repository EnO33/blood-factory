# 10. Art direction: an industrial diorama, still painted in code

Date: 2027-01-01. Status: accepted.

## Context

The owner asked for the game to look like a big-budget title and offered to change its
style. The first look was a diagram: flat sprites on a flat dark grid. Three constraints
stay: no art files (everything is painted by code), no JavaScript of the project's own,
and a phone's GPU and battery.

A big-budget look is mostly four things the diagram did not have: a ground with
material, objects with volume, light that is consistent, and motion everywhere. None of
them needs drawn art.

## Decision

The game is a **diorama seen from straight above at night**: a small lit table of earth
and moss with a factory built on it.

- **Ground.** Land painted in the fragment shader, from a height and not from shapes.
  Broad swells of noise decide where meadow and bare earth lie. The relief is the sum of
  four sizes of unevenness, from mounds a third of a tile across down to grit, and the
  noise gives its slope with its value, so the ground has a normal at every pixel at the
  price of four lookups. Grass holds where the ground is low, so the border between
  meadow and earth follows every hollow. Grass is blades of two sizes lying two ways,
  olive and straw; earth is dark where it is low and pale and gravelly where it is
  high; here and there a stone lies in it, no two alike. Hollows gather shade. All of
  it is lit like the sprites: by the fixed light, and by the lamps on the side that
  faces them. An earlier version drew tufts and cracks from a scatter of points; the
  owner found it cartoonish, and it was: every tuft was a drawn shape. Seen from far,
  or on the low setting, the two finest sizes are left out. Joints between tiles show
  faintly when zoomed in. The land darkens towards the edge of the map and falls into
  the dark; the corners of the screen fall off like a lens.
- **Deposits are part of the land.** They are not sprites. The renderer sends the
  shader a texture of one pixel per tile saying which ore lies there; the shader bends
  the map a little, blends the four tiles around each pixel, and lets the rock break the
  surface where the ground is high, so an outcrop's edge follows the relief. Inside it
  is bare rock: ridged where it has split, dark in its clefts, rough with the same grit
  as the earth, with the ore showing as broken veins that glint, and lumps of ore lying
  on it from pebbles to boulders, each an uneven shape in loose flat faces. Sand has
  ripples instead. A field of ore reads as one outcrop whose edge follows the tiles
  that carry ore to within a quarter of a tile; the ghost of a miner still says exactly
  where it can go.
- **Light from the viewer.** Every sprite is shaded as if lit from straight above:
  brightest in the middle, darker at its rim (`lit`). A sprite is turned to face four
  ways, and light from the viewer is the only light that stays right when it turns.
- **Cast shadows.** The direction a shadow falls cannot turn with the sprite, so shadows
  are separate sprites: one soft dark square per building, drawn under it and always
  offset to the bottom right. Machines cast further than belts, which lie on the ground.
- **Material.** Machines have a casing, a raised lid and bolts; belts have steel rails
  with a bright line and a rubber bed; items are shaded as balls and plates.
- **Motion.** Conveyors run: their picture slides along itself inside its atlas cell, one
  cell in the time an item takes to cross, so belt and cargo move together. A working
  miner's drill and a working assembler's cog are separate sprites that turn. A working
  furnace gets a flickering glow, a sprite of light that is added to what is under it
  (colour with no cover, under premultiplied blending), and two puffs of smoke that drift
  up the screen. The selection breathes. All of it is a function of game time (tick plus
  the fraction of the tick), so a paused game is still and a game at x4 is four times as
  busy, and a frame can be tested without a GPU.

- **A place that lives.** Shadows of clouds drift slowly over the ground (one more noise
  lookup in the ground shader, moved by game time), and about one bare tile in nine
  carries a tree, a bush or a boulder. A tree's crown is a ring of boughs wider than its
  tile, a bush a few sprigs: leaves in clumps of three sizes, olive, nearly black in the
  gaps between sprays, with a ragged edge and no outline. A boulder is weathered grey
  rock, rough at three sizes, with moss on top. Each
  has a height map, so it is lit like the machines and by the lamps, and each casts a
  round shade to the lower right, longer for a tree. What grows sways a few degrees in
  the wind, with game time. That scenery is decided by the map's seed and the tile
  alone: it is not in the simulation or the save, anything can be built on it, and it
  comes back when the building goes. Buildings are drawn over a crown that reaches
  them, so a tree never hides part of the factory.
- **Readable at a glance.** A machine set to a recipe wears a small picture of what it
  makes in its lower left corner, so a factory can be read without selecting anything.
- **Light and contact.** A machine darkens the ground all round its base (a second,
  centred shadow), so it sits on the ground instead of floating over it. A working
  assembler lights the ground with a pale blue work light and throws sparks; a miner
  raises dust; a storage flashes warm as it takes an item in. Lights are additive
  sprites, like the furnace's glow.
- **Sharper, with more relief.** Sprites are painted at 128 pixels a cell. Machine
  casings have a lit edge and a shaded edge, cooling slots, and light from the top left
  to agree with the shadows. A deposit is bare rock that fills its tile, with rocks of
  several sizes and specks of ore, and is drawn a little over a tile so that a field of
  them reads as one outcrop instead of a grid of tokens.
- **Turns.** A conveyor that takes from its side is drawn as a quarter circle. There is
  no second picture for it: the fragment shader bends the straight belt round a corner
  of the cell (across the belt is the distance from the corner, along it the angle), so
  rails, bed and running chevrons all follow, and a turn joins the belts before and
  after it exactly. Items follow the same quarter circle.
- **Feel.** A building pops into place (small, a little too large, then its size) with
  four puffs of dust, and leaves dust behind when it is removed. These run on real time,
  not game time, so building while paused feels the same.
- **A camera with weight.** The map glides on after a push and slows down by itself;
  a touch catches it.
- **A way in.** The page opens on a title screen laid over the game, which is already
  running behind it, blurred: the name in gold, a turning cog, one large button (Play, or
  Continue when a saved game was found, with the level it is at) and the languages. The
  first touch of a session is therefore on a button, which is also what lets the browser
  start the sound.
- **Interface with depth.** Panels and buttons carry a highlight along their top edge and
  a shadow under them, like the machines; what is selected glows in the accent colour.

## Materials, relief, light, grading: a plan in four steps

The owner asked for believable materials and more relief, keeping the night diorama,
everything painted by code and no JavaScript added, in four steps with pictures before
and after each (`docs/shots/`, taken by `blood run factory.tools.main -- shots`):

1. **Materials in the atlas.** One material per kind of surface, from deterministic
   noise (`packages/render/materials.blood`): brushed steel, rust that starts at the
   edges, scratches down to bright metal, dirt along rims, ribbed rubber, flaked paint,
   firebrick, soot, veined wood, chipped paint, faceted rock. Every material repeats
   from the top of its cell to the bottom, because a conveyor's picture slides along
   itself. *Done: the furnace and the conveyors first, which the owner approved, then
   the miner and the assembler (worn casings), the storage and the dispenser (planks
   bound with iron straps), the plates of the splitter and the merger (chipped paint),
   the turning cog (brushed brass), and the items that are mined (lumps broken into
   faces) or rolled (brushed plates).*
2. **Relief.** An atlas of normals made from height maps, lit in the sprite shader by
   one fixed light, the normals turned with the sprite. *Done.* Each sprite with relief
   has a height map (`packages/render/relief.blood`): a casing with a raised lid, bolts
   and a well or a mouth sunk into it; rails over a ribbed bed; a crate's planks, gaps
   and straps; domes and plates for items. The normal at a pixel is the slope between
   its neighbours, stored cell for cell like the colour atlas, with how shiny the
   surface is in the alpha. The shader turns the normal with the sprite (and through the
   bend of a belt that turns), lights it with the light that lights the land, and adds a
   glint on what shines. A surface that faces the viewer keeps exactly the tone it was
   painted in, so flat sprites are unchanged. `Renderer.relief` turns it off.
   Both atlases are uploaded at three sizes and the frame binds the one that suits how
   large a tile is on the screen: the answer to the missing mipmaps.
3. **Dynamic lights.** Furnaces and assemblers light the ground and the machines next
   to them. *Done.* `lamps` lists what is at work in and just round the view: a working
   furnace is a warm lamp that flickers and reaches a little over three tiles, a
   working assembler a cooler, smaller one. At most eight go to the shaders, the nearest
   to the middle of the view, as two uniform arrays. The ground shader adds each lamp's
   colour to the land by distance; the sprite shader lights each pixel by its normal
   and the direction of the lamp, so a crate beside a furnace is warm on that side and
   a belt's rails catch it. The additive glow sprites stay: they are the source seen
   through the air, the lamps are what it does to surfaces. The low setting has no
   lamps.
4. **Post-processing.** Bloom on light sources only, tone mapping, colour grading (cold
   shadows, warm lights). *Done.* On the fine setting the scene is drawn into a texture
   the size of the canvas. The sprites are then drawn once more at a quarter of the
   size with everything but light put out: light is what was painted with colour and no
   cover, so the shader can tell it apart without a second list. That picture is
   blurred across and down (nine samples each way) and is the glare. A last pass puts
   scene and glare on the screen through a film curve, which lets lights roll off to
   white instead of clipping, and grades the result: blue in the shadows, warm where it
   is lit, a little more colour. The exposure is set low, to keep the night. The
   targets are eight bits a channel, which is why the glare is built from the lights
   alone and not from whatever is brightest. The low setting draws straight to the
   screen as before.

What was checked before starting, because the later steps depend on it:

- **The WebGL adapter makes no mipmaps** (it sets `LINEAR` or `NEAREST` and never calls
  `generateMipmap`). A 128-pixel cell drawn at 20 pixels is therefore sampled one texel
  in six, and fine detail such as the rubber's ribs can shimmer when zoomed out. The
  ribs are kept faint for that reason. The fix that needs no JavaScript is to upload the
  atlas at several sizes (`halved` already makes them) and bind the one that suits the
  zoom for the whole frame, since every tile is drawn at the same scale. Step 2 did
  this (`atlas_level`). Whether it is enough to stop the shimmer can only be judged on
  a moving picture, which the still screenshots of the tests are not.
- **Render targets exist** (`create_fbo`, `bind_fbo`), so step 4 is possible; they are
  eight bits a channel, so bloom has to be built from a buffer that holds only lights.
- **Uniform arrays exist** (`uniform_4fv`), which step 3 needs for a list of lights.
- **A low quality setting** exists since step 2 (menu, "Graphics"): it turns off the
  lighting by normals, and whatever steps 3 and 4 add, and draws the map at no more
  than one and a half device pixels per CSS pixel, which on a phone is a quarter of the
  pixels the ground shader has to fill. The choice is stored with the other
  preferences.

## A second plan: what the owner asked for next, and what each can be here

The owner asked for detailed models, PBR materials, planar reflections, rim lighting,
volumetric light and impact effects. These are terms from 3D rendering, and this game is
flat sprites seen from straight above, painted by code. Each is done as far as that
allows, and this section says what each one really is here.

- **Detailed models.** *Done as more to see on each sprite; there are no models.* A
  casing now carries a steel pipe down one side with two flanges, a grille of five
  slots on the other, seams between the plates of its lid, a green status lamp and
  warning stripes on its front edge. A furnace has a flue; an assembler an arm with two
  joints reaching over its well. The pipe and the lamp are in the height map too, so
  they catch the light.
- **Impact effects.** *Done.* Building or removing sends a shock ring out from the
  tile, with the dust. Every ore a miner extracts comes out with a blow: a flash in the
  shaft and three chips thrown out of it, bright just after the bit strikes and gone
  before the next. (A storage already flashed as it took an item in.)
- **PBR materials.** *Done, in the sense that matters: a surface is described by what it
  is, not by how bright to draw it.* The second atlas now holds, for every pixel, the
  normal's x and y, how rough the surface is and how much of a metal (`surface` in
  `relief.blood`); the normal's z follows from x and y. The sprite shader lights from
  that: a rough surface scatters the light by how squarely it faces it; a metal has no
  colour of its own and shows the sky above it, tinted; the highlight is tight on a
  smooth surface and absent on a rough one, white on paint and glass and the metal's
  own colour on metal. It is not a measured BRDF and nothing is energy-conserving: the
  painted colour still carries the shading that was painted into it, and a flat matte
  surface is returned exactly as painted.
- **Planar reflections.** *Done as what a flat mirror seen from straight above can
  show.* A planar reflection mirrors the scene in a plane; looking straight down at
  still water, the mirror image is of what is straight above it, which in this game is
  the sky, not the machines beside it. So water gathers in the lowest hollows of damp
  ground (the ground shader, fine setting) and mirrors the night sky with its drifting
  clouds and its stars, bent by a breath of wind, and throws the lamps back whole. No
  machine is ever seen upside down in a puddle, and none should be.
- **Volumetric light.** *Done as lit haze, not as marched volume.* The last pass knows
  the lamps and where each pixel is on the map: round every lamp it adds light in the
  air, over everything, thicker where a slow noise of dust drifts, and in shafts that
  turn about the lamp. Nothing is occluded: a machine does not cast a shadow into the
  haze.
- **Rim lighting.** *Done.* A cold light from behind, opposite the fixed one, catches
  the edges that turn away from the viewer, strongest on what is smooth.

## What this is not

It is not a AAA game, and no amount of shader work will make it one: those have art
teams. It is the most that code-painted art in this architecture can honestly reach, and
the word the project uses for the goal is "diorama", not "AAA".

## Consequences

- The ground shader does about eight noise lookups per pixel instead of none, four
  texture reads for the deposits, and inside a deposit a search of nine cells. On the
  software renderer of the headless test the game page takes about four times as long
  to test as it did with a flat ground.
  On a phone's GPU this is small, but it is new work on every pixel of every frame and
  its cost on a real device is unmeasured; the debug overlay shows the frame rate.
- One more sprite per building (its shadow).
- The HUD's icons come from the same atlas, so they changed with it.
- Screenshots of textured ground are several megabytes; the test driver's WebSocket limits
  were raised for them.
