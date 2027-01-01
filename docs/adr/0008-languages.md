# 8. Languages: every text written in all of them where it is used, one page per language

Date: 2027-01-01. Status: accepted.

## Context

The game speaks English and French. Two questions had to be answered: where the texts
live, and how the game knows which language to start in.

The module has no imports, so it cannot read `navigator.language`, and blood-web's `Env`
does not carry the browser's language. It does carry the page's path.

## Decision

- **Texts.** `factory.content.Lang` is an enum (`En`, `Fr`). A text is written at the place
  it is used, in every language at once: `lang.pick("Undo", "Annuler")`. Functions that
  return text take the language: `Item.name(lang)`, `level_hint(index, lang)`,
  `rejection_text(why, lang)`, `LoadError.message(lang)`.
- **Starting language.** The site has one page per language: `/` in English, `/fr/` in
  French, each with its own `<html lang>`. The island reads the language from the path
  (`factory.app.page_lang`).
- **The player's choice.** The menu has one button per language. The choice applies at
  once, is stored under `blood-factory.lang`, and wins over the page's language on every
  later visit.

## Why

- With the two texts side by side, a text cannot exist in one language only, and the
  compiler refuses a call that forgets the language. There is no key to look up, so there
  is no missing key, no unused key and no table to keep in step with the code.
- For two languages this is the least code. The cost is that adding a third language
  touches every text: `pick` gains a parameter and the compiler then lists every call.
  A table of keys would be the better shape from about four languages on.
- A page per language needs no JavaScript, gives search engines and screen readers the
  right `lang`, and lets a link say which language it opens.

## Consequences

- A French speaker who opens `/` sees English until they choose Français in the menu
  once. Detecting the browser's language would need hand-written JavaScript.
- The simulation knows nothing about languages: names are looked up when the HUD is
  drawn, and the save holds no text.
- Notices are composed when they appear, so one already on screen stays in the language
  it was written in for its two seconds.
- `LoadError.Unreadable` carries the JSON reader's own description, which exists in
  English only.
