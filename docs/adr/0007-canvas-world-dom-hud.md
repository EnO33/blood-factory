# 7. The world is one WebGL canvas; everything else is DOM

Date: 2027-01-01. Status: accepted.

## Context

The screen shows two kinds of things: the factory (thousands of sprites that move every
frame) and the interface (an objective, a few numbers, a dozen buttons, a menu with text
boxes). blood-web offers both a retained DOM view (`web.View`) and a WebGL2 command
buffer (`web.GpuBuffer`). The project may not add JavaScript of its own.

## Decision

- **The world** is drawn in a single full-screen `<canvas>` with WebGL2: one full-screen
  triangle for the ground and one instanced draw for every sprite (ADR 2 measured that
  this holds 60 FPS at 50 000 sprites on the target phone).
- **The interface** is DOM, drawn by `packages/ui/hud.blood` as blood-web views on top of
  the canvas, styled by one CSS file.
- **Input is split the same way**: the canvas has four pointer handlers that feed the
  gesture recogniser; buttons are ordinary buttons.

## Why

- Text, buttons, scrolling, text selection, the on-screen keyboard and paste are what a
  browser is good at, and the import box needs the last three. Drawing them in WebGL would
  mean writing a font renderer and a text field.
- Safe areas, dark mode and the 44-pixel touch targets are CSS (`env(safe-area-inset-*)`,
  `color-scheme`), with nothing to compute in the game.
- Accessibility comes with the DOM: buttons have labels, and the objective and stock are
  text a screen reader can read. The canvas itself is opaque to it.
- The interface changes a few times a second at most; the world changes every frame. Two
  mechanisms with two update rates fit that.

## Icons (added later)

The DOM cannot draw from a WebGL texture, so the HUD had text where the map had pictures.
The site builder now writes the same atlas out as a PNG (`paint_atlas_straight`, encoded
by Blood's `image` package) with a generated style sheet, one rule per sprite. An icon in
the HUD is an empty element with two classes (`factory.ui.icon`); its font size is its
size. The pictures in the interface are therefore the ones on the map, from the same
code, and a new sprite is an icon for free. The sheet weighs 42 KB.

## Consequences

- blood-web routes a DOM event by re-running `draw`, so `draw` is kept small and the island
  asks for a real redraw only when something the HUD shows may have changed: on a press,
  at the end of a gesture, when a notice expires, and otherwise four times a second. The
  read-outs (rates, stock) therefore lag the simulation by up to a quarter of a second.
- The HUD covers part of the canvas. The camera does not know about it: a building under
  the bottom bar has to be reached by moving the map.
- Pointer capture is requested on pointer-down, so a finger that starts on the map and
  slides under a button keeps drawing its conveyor instead of pressing the button.
- Ghosts and the selection outline are world-space, so they are sprites in the canvas, not
  DOM.
