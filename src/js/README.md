# Browser scripts

What each file does is in [the codebase map](../../docs/CODEBASE.md#scripts), and
which page loads it in `site.config.cjs`.

- Classic scripts without libraries, each in its own function. The build checks
  the syntax and joins them; it does not translate newer JavaScript.
- A script looks for its `data-*` attribute and stops when there is none.
- The page must work without the script: films and tapes are links to files,
  views are links to an address, texts are in the HTML. The full music list is
  the exception, its buttons need `tape.js`.
- Sound and film start only after a press. `film.js` sends `site:quiet`, and
  `tape.js` pauses.
- Movement checks `prefers-reduced-motion`.
- After a change run `npm test`, then `npm run check:site` on a built site.
