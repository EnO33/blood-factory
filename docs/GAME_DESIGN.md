# Game design

Rules, recipes and balance of Blood Factory. Every number here is data in
`packages/content`; when the two disagree, the code is right and this file is stale.

## The loop

Mine ore, carry it on conveyors, smelt it into plates, assemble plates into parts, and deliver
what each level asks for to a storage. Delivered items also become your stock, which pays for
more buildings.

## Map

A square grid, 64 x 64 tiles by default. The size is a parameter (up to 1024 per side), not a
constant. Some tiles carry an ore deposit: iron, copper, coal, stone, sand or sulfur. Deposits never run
out. The map is generated from a seed, so the same seed always gives the same map.

A new game can be started on a map of 48, 64, 96 or 128 tiles per side (the menu offers
these; the simulation takes any size from 16 to 1024). It opens centred and zoomed out
just enough to show the starting deposits.

Stone was added after the first version. It is laid down after the other ores and never
replaces one, so a seed still gives the iron, copper and coal it always gave and miners in
older saves still stand on their ore. Its starting deposit goes on the free ground nearest
to a point north of the centre.

Sand and sulfur came later still and follow the same rule. Their starting deposits go
south-west and south-east of the centre, the two corners the first ores left empty.

## Items

| Item | Comes from |
| --- | --- |
| Iron ore, Copper ore, Coal, Stone, Sand, Sulfur | a miner on the matching deposit |
| Iron plate, Copper plate, Brick, Glass | a furnace |
| Wire, Gear, Circuit, Steel, Motor, Frame, Module, Robot | an assembler |
| Concrete, Processor, Battery, Solar panel, Fuel, Engine, Hull, Booster, Capsule, Satellite, Rocket | an assembler |
| Pipe, Cable, Lens, Laser, Generator, Antenna, Habitat, Station, Probe | an assembler |

## Recipes

Time is in simulation ticks; there are 20 ticks per second at speed x1.

| Recipe | Machine | Inputs | Output | Ticks | Per minute |
| --- | --- | --- | --- | ---: | ---: |
| Iron plate | Furnace | 2 iron ore + 1 coal | 2 iron plates | 40 | 60 plates |
| Copper plate | Furnace | 2 copper ore + 1 coal | 2 copper plates | 40 | 60 plates |
| Wire | Assembler | 1 copper plate | 2 wires | 20 | 120 wires |
| Gear | Assembler | 2 iron plates | 1 gear | 40 | 30 gears |
| Circuit | Assembler | 1 iron plate + 3 wires | 1 circuit | 60 | 20 circuits |
| Brick | Furnace | 2 stone + 1 coal | 2 bricks | 40 | 60 bricks |
| Steel | Assembler | 2 iron plates + 1 coal | 1 steel | 60 | 20 steel |
| Motor | Assembler | 1 gear + 2 wires | 1 motor | 60 | 20 motors |
| Frame | Assembler | 2 steel + 1 brick | 1 frame | 80 | 15 frames |
| Module | Assembler | 2 circuits + 1 motor | 1 module | 80 | 15 modules |
| Robot | Assembler | 1 frame + 1 module | 1 robot | 120 | 10 robots |
| Glass | Furnace | 2 sand + 1 coal | 2 glass | 40 | 60 glass |
| Concrete | Assembler | 1 brick + 1 sand | 1 concrete | 40 | 30 concrete |
| Processor | Assembler | 2 circuits + 1 glass | 1 processor | 80 | 15 processors |
| Battery | Assembler | 1 copper plate + 1 sulfur | 1 battery | 60 | 20 batteries |
| Solar panel | Assembler | 2 glass + 1 battery | 1 solar panel | 80 | 15 panels |
| Fuel | Assembler | 1 coal + 1 sulfur | 1 fuel | 40 | 30 fuel |
| Engine | Assembler | 2 motors + 1 steel | 1 engine | 100 | 12 engines |
| Hull | Assembler | 2 frames + 1 concrete | 1 hull | 100 | 12 hulls |
| Booster | Assembler | 1 engine + 2 fuel | 1 booster | 120 | 10 boosters |
| Capsule | Assembler | 1 hull + 1 processor | 1 capsule | 120 | 10 capsules |
| Satellite | Assembler | 1 solar panel + 1 processor | 1 satellite | 120 | 10 satellites |
| Rocket | Assembler | 1 capsule + 1 booster | 1 rocket | 160 | 7.5 rockets |
| Pipe | Assembler | 1 steel | 2 pipes | 40 | 60 pipes |
| Cable | Assembler | 3 wires + 1 glass | 1 cable | 60 | 20 cables |
| Lens | Assembler | 2 glass | 1 lens | 60 | 20 lenses |
| Laser | Assembler | 1 lens + 1 battery | 1 laser | 80 | 15 lasers |
| Generator | Assembler | 1 engine + 2 pipes | 1 generator | 120 | 10 generators |
| Antenna | Assembler | 2 cables + 1 frame | 1 antenna | 100 | 12 antennas |
| Habitat | Assembler | 1 capsule + 1 solar panel | 1 habitat | 160 | 7.5 habitats |
| Station | Assembler | 1 habitat + 1 generator | 1 station | 200 | 6 stations |
| Probe | Assembler | 1 satellite + 1 antenna | 1 probe | 160 | 7.5 probes |

A furnace picks its recipe from what it holds. An assembler runs the recipe the player
chose (gear by default).

Steel is an assembler recipe although it is smelted: a furnace sends out anything a
furnace can make, so one that was fed iron plates would send them straight out again. Only
recipes whose inputs are raw (ore, stone, coal) can be furnace recipes.

A robot takes 8 iron ore, 4 copper ore, 1 stone and 8.5 coal.

The second half of the tree is a space programme. A rocket is a capsule (a hull and a
processor) on a booster (an engine and fuel); a satellite is a solar panel and a
processor. Nothing uses more than two inputs, so every step is one assembler fed from
two sides.

## Buildings

Every building occupies one tile and faces one of four directions. The cost is paid from the
stock when the building is placed and **refunded in full** when it is removed, so a layout
mistake never costs anything but time.

| Building | Cost | What it does |
| --- | --- | --- |
| Miner | 10 iron plates | Extracts one ore per second from the deposit it stands on and pushes it forward. |
| Conveyor | 1 iron plate | Carries one item per tile, forward, at 4 tiles per second. Takes from one side only. |
| Splitter | 6 iron plates | Takes from the back and shares between the front, left and right. |
| Merger | 6 iron plates | Takes from the back, left and right in turn and pushes forward. |
| Furnace | 12 iron plates | Smelts ore into plates and stone into bricks, burning coal. Takes from any side but its front. |
| Assembler | 20 iron plates + 5 copper plates | Crafts the recipe the player chose. Takes from any side but its front. |
| Storage | 8 iron plates | Takes anything from any side and delivers it to the stock. |
| Express conveyor | 1 iron plate + 1 steel | A conveyor that carries 10 tiles per second instead of 4. Dragging it over conveyors replaces them, and the other way round. |
| Sorter | 6 iron plates + 1 circuit | Takes from its back. The item the player chose (anything a recipe makes) goes straight on; everything else leaves by its right side, or its left if the right is full. With no side to send the rest to, it holds it and the belt stops. |
| Drill | 4 steel + 1 motor | A miner that extracts two ores per second instead of one. |
| Excavator | 4 frames + 2 engines | A miner that extracts four ores per second. |
| Foundry | 8 steel + 8 bricks | A furnace twice as fast. |
| Smelter | 10 concrete + 2 engines | A furnace four times as fast. |
| Factory | 8 steel + 4 motors | An assembler twice as fast. |
| Complex | 4 processors + 2 engines | An assembler four times as fast. |
| Turbo conveyor | 1 steel + 1 circuit | A conveyor that carries 20 tiles per second. |
| Dispenser | 8 iron plates | Puts one item per second from the stock onto the tile in front of it. The player chooses which item: anything a recipe makes. |

A building that has stopped shows why. A mark in its corner on the map: amber with an
exclamation mark when it is waiting for something (a machine without its inputs, a
dispenser whose item is not in stock), red with a bar when it cannot hand over what it
holds. Selecting it shows the same in a sentence, with what it holds and, for an assembler,
its recipe written out.

**Storage and dispenser together** let a factory be built in separate parts: one plant
fills the stock with steel, and a dispenser somewhere else feeds that steel to another
machine, with no belt between the two. The stock is one shared warehouse.

An item that leaves the stock through a dispenser is no longer counted as delivered for
the current level, so sending stock round to a storage again earns nothing. A dispenser
cannot give out raw ore, stone or coal: only what a recipe makes.

A new game starts with 100 iron plates: two miners, a furnace, a storage and twenty conveyors
cost 60.

### Tiers

Miners, furnaces, assemblers and conveyors come in three tiers. A better tier is the same
building, only faster (`Kind.base`, `Kind.tier`, `Kind.speed`): it takes the same inputs,
runs the same recipes and obeys the same rules.

| | Tier 1 | Tier 2 (twice as fast) | Tier 3 (four times) |
| --- | --- | --- | --- |
| Mining | Miner | Drill | Excavator |
| Smelting | Furnace | Foundry | Smelter |
| Assembling | Assembler | Factory | Complex |
| Carrying | Conveyor (4 tiles/s) | Express (10) | Turbo (20) |

Building a tier over another of the same family replaces it where it stands, with the
same facing and, for an assembler, the same recipe: the old one is refunded, the new one
paid, in one undoable step, and nothing is removed if the new one cannot be paid.
Conveyors are upgraded the same way by dragging. On the map a second tier has a dark
steel casing with amber trim and two studs, a third a black casing with red trim and
three; in the build bar the tiers of a machine sit side by side.

## Commands

Everything the player does is one of four commands. A command either succeeds and yields the
command that undoes it, or is rejected with a reason and changes nothing.

| Command | Effect | Undone by | Rejected when |
| --- | --- | --- | --- |
| Place | puts a building on an empty tile and pays its cost | Remove | off the map; tile occupied; miner without a deposit; cost not in stock; recipe given to a non-assembler; furnace recipe given to an assembler |
| Remove | takes the building away; its cost and contents go to the stock | Place (same kind, facing and recipe) | off the map; tile empty |
| Turn | faces the building another way | Turn back | off the map; tile empty; already facing that way |
| Set recipe | changes what an assembler makes; its contents go to the stock | Set the previous recipe | off the map; tile empty; not an assembler; not an assembler recipe; already that recipe |

One player gesture can carry several commands, for example every conveyor of a dragged line.
They are applied together and **undone together**; commands that are rejected are skipped.
The last 64 gestures can be undone. Undo restores buildings, their facing and their recipe;
it does not bring back the items a removed building was carrying (they went to the stock),
and it can be refused if the stock can no longer pay for a building it must put back.

Every command that changed the world is also written to a journal with its tick. Replaying
a journal on the world it started from reproduces the session exactly, undo included.

A conveyor takes items from **one** side: the first of back, left, right that has a building
pushing into it. To join two lines, use a merger.

## How a tick works

The simulation advances in fixed steps, 20 per second of game time. Each tick has three
phases, each a pass over all buildings:

1. **Work.** A conveyor, splitter or merger moves its item one step along (5 steps per
   tile). A miner mines (one ore every 20 ticks, held until it can be handed over). A furnace
   or assembler advances its craft, or starts one when it holds the inputs and has room for
   the output.
2. **Offer.** Every building with an item ready to leave chooses the neighbour it offers it
   to, looking only at the state left by phase 1. A splitter tries its three outputs in
   rotation, starting after the one it served last.
3. **Accept.** Every building takes what was offered to it. A conveyor or splitter holds one
   item, so it accepts only when empty. A merger serves its three inputs in rotation. A
   machine takes an input until it holds two crafts' worth of it. A storage takes
   everything.

Because offers are fixed before anything moves, the outcome does not depend on the order in
which buildings are visited: a line behaves the same facing north, east, south or west (a
test runs the four side by side). An item moves into a tile only if that tile was empty at
the start of the phase, so a full line advances like a real queue, one gap at a time.

Details that matter when building:

- A building hands an item over on the same tick it becomes ready, if the neighbour accepts.
- A furnace or assembler never takes items through its front, and only takes items its
  recipe uses. A craft's inputs stay inside the machine until the craft ends, so removing a
  machine mid-craft returns them.
- **Mixed lines can jam.** A conveyor carrying ore and coal into one furnace side stops for
  good when the item at its head is one the furnace is full of. Feed each input from its own
  side instead.
- A level completes at the end of the tick in which its last goal is met. The reward goes
  to the stock and the delivery counters restart for the next level.
- The delivery rate shown per item is the number delivered to storage over the last 60
  seconds of game time.

## Conservation

For every item, what entered the game (starting stock, rewards, mining, crafting) minus what
left it (crafted into something else, or locked in a building as its cost) equals what exists
now (the stock plus everything buildings hold). No command or tick may break this; tests
check it after every step of random play.

## Balance constants

| Constant | Value | Meaning |
| --- | ---: | --- |
| `TICKS_PER_SECOND` | 20 | simulation steps per second at x1 |
| `BELT_TICKS` | 5 | ticks for an item to cross one conveyor, splitter or merger tile |
| `MINER_TICKS` | 20 | ticks per ore |
| `INPUT_BATCHES` | 2 | a machine accepts an input until it holds two crafts' worth |
| `OUTPUT_BATCHES` | 2 | a machine pauses when it holds two crafts' worth of output |

Ratios that follow: a furnace uses 60 ore and 30 coal per minute, so one ore miner feeds one
furnace and one coal miner fuels two.

## Levels

A goal counts items delivered to storage since the level started. Completing a level adds the
reward to the stock. After level 25 the game continues in free play.

| # | Title | Deliver | Reward |
| --- | --- | --- | --- |
| 1 | First plates | 20 iron plates | 40 iron plates |
| 2 | Copper | 20 copper plates | 40 iron plates, 10 copper plates |
| 3 | Parts | 20 gears, 40 wires | 60 iron plates, 20 copper plates |
| 4 | Circuits | 15 circuits | 80 iron plates, 20 copper plates |
| 5 | Full production | 50 gears, 30 circuits | 60 iron plates, 20 copper plates |
| 6 | Bricks | 30 bricks | 40 iron plates, 10 copper plates |
| 7 | Steel | 20 steel | 40 iron plates, 10 copper plates |
| 8 | Motors | 15 motors | 40 iron plates, 10 copper plates |
| 9 | Frames and modules | 10 frames, 10 modules | 40 iron plates, 10 copper plates |
| 10 | Robots | 20 robots | 60 iron plates, 20 copper plates |
| 11 | Glass | 30 glass | 60 iron plates, 20 bricks |
| 12 | Concrete | 30 concrete | 60 iron plates, 10 steel |
| 13 | Processors | 15 processors | 60 iron plates, 30 copper plates |
| 14 | Sulfur | 20 batteries, 30 fuel | 60 iron plates, 30 copper plates |
| 15 | Sunlight | 15 solar panels | 80 iron plates, 20 glass |
| 16 | Heavy industry | 10 engines, 10 hulls | 80 iron plates, 20 steel |
| 17 | Stages | 5 boosters, 5 capsules | 80 iron plates, 40 copper plates |
| 18 | Orbit | 5 satellites | 80 iron plates, 40 copper plates |
| 19 | Lift-off | 3 rockets | 100 iron plates, 30 steel |
| 20 | Space programme | 10 rockets, 10 satellites | 100 iron plates, 50 copper plates |
| 21 | Fittings | 20 pipes, 20 cables | 100 iron plates, 30 steel |
| 22 | Optics | 15 lenses, 8 lasers | 100 iron plates, 50 copper plates |
| 23 | Power and signal | 5 generators, 5 antennas | 120 iron plates, 40 steel |
| 24 | Deep space | 3 probes | 120 iron plates, 60 copper plates |
| 25 | The station | 3 stations | none |

The first five levels teach belts: everything flows from the mines to one plant. The next
five teach the stock: each new product gets its own small plant, fed by dispensers with
what the earlier plants delivered. Levels 11 to 20 are the space programme: two new
deposits, then one new step per level up to the rocket, and a last level that asks every
plant to keep up.

A game saved in free play under the ten-level version opens on level 11: the level
number it stored is now the first of the new ones.

### Progress

A new game offers four buildings: miner, conveyor, furnace and storage. Everything else
is earned by finishing levels, and each thing arrives with the level that first needs it.

| From level | Buildings | Recipes |
| ---: | --- | --- |
| 1 | Miner, Conveyor, Furnace, Storage | |
| 2 | Merger | |
| 3 | Splitter, Assembler | Wire, Gear |
| 4 | | Circuit |
| 5 | Sorter | |
| 7 | | Steel |
| 8 | Dispenser, Express | Motor |
| 9 | Drill, Foundry | Frame, Module |
| 10 | Factory | Robot |
| 11 | Turbo conveyor | |
| 17 | Excavator, Smelter, Complex | |
| 12 to 19 | | Concrete; Processor; Battery, Fuel; Solar panel; Engine, Hull; Booster, Capsule; Satellite; Rocket |
| 21 to 25 | | Pipe, Cable; Lens, Laser; Generator, Antenna; Probe; Habitat, Station |

The build bar shows what is locked, dimmed, with the level that opens it. The objective
shows what finishing the current level will unlock, the card of a completed level shows
what was just earned, and the new button glows in the bar for the length of the next
level. An assembler only lists the recipes unlocked so far.

This is a rule of the interface, not of the simulation (`content/unlocks.blood`): a
command is valid whatever the level, so a recorded game replays the same if these levels
are ever retuned, and a save from before they existed loads unchanged. A test checks
that nothing is unlocked later than the first level that asks for it or earlier than what
makes its inputs.

### Time away

A factory that was left running has kept running. While the game plays, the page notes
the wall clock every five seconds (`blood-factory.seen`). When a saved game is opened
again, the time between that note and now is owed to it: twenty ticks a second, none
under a minute, half an hour at most. The ticks are run six hundred a frame behind the
title screen, so the whole half hour takes a second, and a card then says how long the
factory ran and which five items its stock gained most of.

The cap is a decision, not a limit of the machine alone: half an hour of a thousand
buildings is about a second of computing, and a game that plays itself for days leaves
nothing to come back to. Levels finished and milestones passed meanwhile are not
announced one by one; the card is the news. The time is ordinary simulation time, so
nothing about it is special in the save or in a replay.

### Map of the day

Once the player has armed "Start a new game" in the menu, a second button offers the map
of the day: its seed is derived from the number of days since 1970 in UTC, so every
player gets the same map on the same day and a new one the next. It is an ordinary game
in every other way. Without a reading of the wall clock the button starts an ordinary
new game rather than guess the day.

### Ranks

Everything the factory makes is worth something: an ore is worth 1, and a made thing is
worth what went into one of it plus 1 for the making (an iron plate 2, a gear 5, a robot
45, a rocket 92, a station 104). The sum over everything that has entered the game is
the player's experience, read against a ladder of eleven ranks, from Apprentice to
Legend, each asking for more than twice the one before (600, 2 500, 8 000 ... 7 000 000).
The rank and a bar towards the next one sit under the objective; a new rank shows a
notice and plays the level sound. Like the milestones it is worked out from the world
as it is: nothing is saved, it cannot go down, and it gives nothing but a name.

### Milestones

Beside the levels the game counts what the factory has done in all: fourteen milestones,
twelve on how much of an item has entered the game since it began (250, 2 500 and 25 000
iron plates, 1 000 copper plates, 500 gears, 500 circuits, 250 steel, 100 motors, 50
robots, 100 processors, 10 rockets, 1 station) and two on how many buildings stand (50,
250). Passing one shows a notice and plays the level sound; the menu lists them all
with how far each is. They give nothing and are never required, and they go on after
the last level. They are worked out from the world as it is, so they are not in the
save, and a game opened again does not announce the ones it had passed.

### Tutorial

A player with no save is shown four cards: what the deposits are and where the goal is; how
to place a miner and trace a conveyor; how to feed a furnace from two sides and store its
plates; how to move the map, undo and save. The same cards are in the menu under "How to
play". Each level also shows a one-sentence hint under its title.

### The levels can be finished

`packages/sim/levels_tests.blood` holds a complete solution: 72 commands a player could
give, on the map of seed 2027, paying real costs from the real stock. It finishes level 10
on tick 12 810, ten minutes and forty seconds of game time at speed x1. The plants of
levels 6 to 10 are drawn as text in the test and turned into commands by `plan`:

| Level | Completed on tick | What the solution adds |
| --- | ---: | --- |
| 1 | 481 | iron miner, coal miner, furnace, storage |
| 2 | 957 | copper miner pushing into a second furnace, second coal line |
| 3 | 2 623 | splitter and gear assembler with its own storage; wire assembler |
| 4 | 3 568 | circuit assembler where plates and wire meet |
| 5 | 6 600 | nothing: the plant keeps running |
| 6 | 7 261 | stone miner and coal miner into a furnace, bricks to a storage |
| 7 | 8 563 | iron miner, furnace and steel assembler in a row, one coal miner feeding both through a splitter |
| 8 | 9 520 | dispensers for copper plates and gears, a wire assembler, a motor assembler |
| 9 | 10 370 | two islands: steel and bricks into frames, circuits and motors into modules |
| 10 | 12 810 | frames and modules into robots |

The test then replays the recorded commands on a fresh map of the same seed and checks that
the game ends on the same tick in the same state, and that one tick earlier the last level
was still open.

Levels 11 to 20 have a weaker proof, and the difference matters. A second test takes the
factory of that solution, still running, and adds one small plant per level (miners for
what is dug, dispensers for what the stock holds), then checks that each level is
reached within ten minutes of game time. Those plants are placed with `World.build`,
which puts ore under its miners and pays for what it places. So the test shows that the
recipes, the goals and the stock of a real game fit together; it does not show where
sand and sulfur lie on seed 2027 or that the costs were affordable at that moment.

Levels 21 to 25 have a weaker proof again. They draw on everything made before, and the
older plants of that test keep drawing on the same stock, so at the start of each of
these levels the test tops the stock up with sixty of every earlier item. It shows that
the recipes and the goals fit together. It says nothing about how long a real factory
takes to get there, and a player will have to build more of the earlier plants.
