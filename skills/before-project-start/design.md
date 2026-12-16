# Phase 3b — Design (projects with a user interface)

Part of the before-project-start skill; read when Phase 3b applies. It runs after the
independent review and before the spec.

Everything here is plain HTML, CSS and JavaScript that opens by double-clicking the file: no
build step, no framework, no backend, no network requests. Use realistic sample content,
never lorem ipsum. Pages must work at phone and desktop widths and meet WCAG 2.2 AA contrast.

### Components and effects from outside sources
The owner may point at components, blocks or effects they like, for example from 21st.dev
or Unicorn Studio. Use them, but **recreate them in the design pages; never connect to the
source**: no embeds, no script tags or imports from their servers, no installed packages.

- Look at the real thing first: the link the owner gave, through a web fetch or a browser
  tool, or a screenshot from the owner. If you can't see it, say so and ask for a
  screenshot. Don't build from the name alone.
- Rebuild it in plain HTML, CSS and JavaScript inside the design pages: the layout, the
  motion, the interaction. Animated or WebGL effects are written by hand (CSS animation,
  canvas or WebGL in a local script file). Match the look and behaviour; write your own
  code. Don't paste a source's code unless its licence allows it, and say so if you do.
- Keep the page usable without the effect: respect reduced-motion settings, and keep text
  readable over any animated background.
- Record each one in `docs/ui.md`: what it is, the page it is on, and the link it was
  modelled on. The spec then decides, per component, whether the build keeps the
  recreation or uses the original where the project's stack allows it.

### Looking at the pages
Never show the owner a page you have not looked at. Take a screenshot of every page at
phone width (390×844) and desktop width (1440×900), read the images, and fix what is wrong
(overflow, overlap, unreadable text, broken layout) before showing it.

Use `playwright-cli`. Where it is installed and the browser flag each machine needs are in
the global CLAUDE.md, Environment. It refuses `file:` addresses, so serve the design folder
on a local port while checking:
```
python -m http.server 8765 --bind 127.0.0.1 --directory docs/design    # background; python3 in WSL
playwright-cli open <browser flag> http://127.0.0.1:8765/pages/index.html
playwright-cli resize 390 844
playwright-cli screenshot --filename=<temp folder>/<page>-phone.png
playwright-cli resize 1440 900
playwright-cli screenshot --filename=<temp folder>/<page>-desktop.png
playwright-cli goto http://127.0.0.1:8765/pages/<next page>.html
playwright-cli close                                                    # then stop the server
```
- If `open` fails for a missing browser, ask the owner before running
  `playwright-cli install-browser`.
- Save screenshots to a temp folder, not the project. The CLI creates a `.playwright-cli/`
  folder where it runs: add it to `.gitignore`.
- The local server is only for checking. The pages must still open by double-click.
- If the CLI can't be made to work, say plainly that the pages were not checked visually.

### Step 1 — Directions (always)
1. List the screens the product needs, from the brief: one line each, with what the user
   does there. Mark the one or two that matter most.
2. Build those one or two screens in 2–3 clearly different visual directions, each in its
   own folder: `docs/design/options/a/`, `b/`, `c/`. Different means different layout,
   density or tone, not the same page in three colours.
3. Give the owner the file paths to open, with one line on what each direction is going for
   and what it costs. Recommend one. The owner picks one, mixes them, or asks for another
   round.
4. Write `docs/ui.md` from the choice: colours, type scale, spacing, the components and how
   each behaves, tone of the copy, accessibility rules. Move the rejected options to
   `docs/archive/design-options/`.

### Step 2 — Full design (only when the owner asks for it)
Ask once, after step 1: "Do you want every page built out in HTML to adjust before the build,
or is the direction in ui.md enough?" Do this step only on a yes.

1. Build every screen from the list in `docs/design/pages/`, one HTML file per page, all
   using one shared `docs/design/pages/design.css` that holds the colours, type and spacing
   from ui.md as CSS variables. Add `docs/design/pages/index.html` linking every page.
2. Where a page has states that look different (empty, filled, error, signed out), show
   each: as sections on the page or as separate files named `<page>--<state>.html`.
3. Links between pages work, so the owner can click through the product. Forms and buttons
   don't need to do anything.
4. Iterate until the owner says the design is approved. The owner may edit the files
   directly between rounds: **read a file again before every change to it, and never
   overwrite the owner's edits.** If a request conflicts with something the owner changed by
   hand, ask. Change shared things (a colour, a button) in `design.css` or in every page, so
   the pages stay consistent.
5. Look at every page at phone and desktop width before each round is shown ("Looking at
   the pages" above), including after small changes to shared CSS.
6. On approval: update `docs/ui.md` to match what the pages ended up as, and add a table to
   it listing each page file, what it is, and which screen states it shows. State there
   that `docs/design/pages/` is the approved design.

### What the design is to the build
- The pages are the **reference for how the product looks and is laid out**. The build must
  match them. They are not production code: whether their HTML and CSS are reused or
  rebuilt in the project's stack is a design decision for the spec.
- In Phase 4, every user story that has a screen names its design page, and every phase
  file that builds UI lists the pages it implements under "Design".
- A change to the design after approval is made in the design pages first, with the owner's
  OK, and then in the product; never only in the product.
