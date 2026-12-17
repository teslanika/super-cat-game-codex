# Super Cat

Personal Phaser 4.3 pixel platformer. The official Phaser skill pack is installed in `.agents/skills/` for Codex and `.claude/skills/` for Claude. Read `phaser4-core/SKILL.md` first and the relevant topic skills before changing game code. Phaser's source and type definitions are in `node_modules/phaser/`.

The player character is a cat. Preserve the ears, whiskers, tail, and paws in all poses. The original cat frames are in `src/cat.js`; keep their 16 × 16 bounds consistent with the player collision body.

Run `npm run dev`, `npm run build`, and `npm test`. The build produces a self-contained `dist/index.html` that also opens directly from disk. Keep sprites procedural and local; no remote assets or fonts. Game logic is in `src/main.js`, pixel art in `src/art.js`, and level placements in `src/level.js`.

Preserve the playable level: variable jump, coins, mushroom growth, Goombas, turtles and kickable shells, checkpoint, pits, finish, keyboard and touch controls. Verify changes in a browser.

Pushes to `main` run `.github/workflows/pages.yml`: install, build, browser tests, and deploy `dist/` to GitHub Pages. Publish only the build output; never deploy the repository root.
