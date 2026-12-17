# Super Cat — Little Overworld

A pixel platformer starring a ginger cat, built with Phaser 4.3. The cat has pointed ears, whiskers, a curled tail, and separate idle, running, jumping, and falling poses. All sprites and sounds are generated locally. No remote assets, accounts, or network requests during play.

**[Play on GitHub Pages](https://teslanika.github.io/super-cat-game-codex/)**

```sh
npm install
npm run dev
```

Open the local address printed by Vite. `npm run build` produces a self-contained `dist/index.html` that can also open directly in a browser.

Move with **← / →** or **A / D**. Jump with **Space / W / ↑**; hold for height. **Shift** runs. **P / Esc** pauses, **R** restarts, **M** toggles sound. Small screens have touch controls.

The first level includes Goombas, turtles, stationary and moving shells, 44 coins, question blocks, growth mushrooms, breakable bricks, pipes, pits, a checkpoint, three lives, and a finish flag. Mushroom growth absorbs one enemy hit. Pits always cost a life. Dying restarts the level from the checkpoint if reached; collected coins stay collected and the score is retained. Mushrooms respawn after death.

The official 33-skill Phaser pack is installed locally in `.agents/skills/` (Codex) and `.claude/skills/` (Claude). Source: https://github.com/phaserjs/phaser/tree/master/skills. Start with `phaser4-core`.

`npm test` runs Chromium gameplay checks. Install the browser first if needed with `npx playwright install chromium`.

Pushes to `main` automatically build, run all browser tests, and deploy `dist/` to GitHub Pages using `.github/workflows/pages.yml`. GitHub Pages must use GitHub Actions as its publishing source.

This is an unofficial fan prototype with original procedural pixel drawings. It is not affiliated with Nintendo.
