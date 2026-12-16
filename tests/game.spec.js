import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(()=>window.__game?.player);
  await page.getByRole('button',{name:'LET’S PLAY'}).click();
  await page.waitForFunction(()=>window.__game?.player?.body.blocked.down);
}

test('keyboard movement, variable jump, pause and restart',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page);
  await page.keyboard.down('ArrowRight');
  await expect.poll(()=>page.evaluate(()=>window.__game.player.x)).toBeGreaterThan(110);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('Space');
  await expect.poll(()=>page.evaluate(()=>window.__game.player.y)).toBeLessThan(235);
  await page.keyboard.up('Space');
  await page.keyboard.press('KeyP');
  await expect(page.locator('#overlay')).toBeVisible();
  const time=await page.evaluate(()=>window.__run.seconds);
  await page.waitForTimeout(300);
  expect(await page.evaluate(()=>window.__run.seconds)).toBe(time);
  await page.getByRole('button',{name:'KEEP GOING'}).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await page.keyboard.press('KeyP');
  await page.getByRole('button',{name:'Restart level'}).click();
  await page.waitForFunction(()=>window.__game?.player?.body.blocked.down);
  expect(await page.evaluate(()=>window.__game.paused)).toBe(false);
  await page.keyboard.press('Space',{delay:80});
  await expect.poll(()=>page.evaluate(()=>window.__game.player.y)).toBeLessThan(255);
  expect(errors).toEqual([]);
});

test('coins and question-block mushroom use real physics overlap',async({page})=>{
  await start(page);
  await page.evaluate(()=>window.__game.player.body.reset(216,170));
  await expect(page.locator('#coins')).toHaveText('01');
  await page.evaluate(()=>{window.__game.player.body.reset(232,264);window.__game.player.setVelocity(0,0);});
  await page.waitForFunction(()=>window.__game.player.body.blocked.down);
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>window.__game.mushrooms.getLength()===1);
  await page.keyboard.up('Space');
  expect(await page.evaluate(()=>window.__game.solids.getChildren().find(b=>b.x===224&&b.y>=204&&b.y<=208)?.texture.key)).toBe('used');
  await page.evaluate(()=>{const s=window.__game,m=s.mushrooms.getChildren()[0];s.player.body.reset(m.x,m.y);});
  await page.waitForFunction(()=>window.__run.big);
  expect(await page.evaluate(()=>window.__game.player.scaleY)).toBe(1.5);
  expect(await page.evaluate(()=>window.__game.mushrooms.getLength())).toBe(0);
});

test('stomp Goomba, stomp turtle, kick shell and defeat another enemy',async({page})=>{
  await start(page);
  await page.evaluate(()=>{const s=window.__game,e=s.enemies.getChildren().find(e=>e.kind==='goomba');s.player.body.reset(e.x-3,e.y-40);s.player.setVelocity(0,150);});
  await expect.poll(()=>page.evaluate(()=>window.__run.score)).toBeGreaterThanOrEqual(100);
  expect(await page.evaluate(()=>window.__run.lives)).toBe(3);
  await page.evaluate(()=>{const s=window.__game,e=s.enemies.getChildren().find(e=>e.kind==='turtle');s.player.body.reset(e.x-3,e.y-40);s.player.setVelocity(0,150);});
  await page.waitForFunction(()=>window.__game.enemies.getChildren().some(e=>e.shell));
  await page.waitForTimeout(220);
  await page.evaluate(()=>{const s=window.__game,e=s.enemies.getChildren().find(e=>e.shell);s.player.body.reset(e.x-10,e.y);s.player.setVelocity(0,0);});
  await page.waitForFunction(()=>window.__game.enemies.getChildren().some(e=>e.rolling));
  const score=await page.evaluate(()=>window.__run.score);
  await page.evaluate(()=>{const s=window.__game,e=s.enemies.getChildren().find(e=>e.rolling),g=s.enemies.getChildren().find(e=>e.kind==='goomba'&&e.active);g.body.reset(e.x+35,e.y);g.min=e.x+30;g.max=e.x+60;s.player.body.reset(e.x-70,264);});
  await expect.poll(()=>page.evaluate(()=>window.__run.score)).toBeGreaterThan(score);
});

test('growth absorbs one hit; checkpoint survives falling in a pit; flag finishes',async({page})=>{
  await start(page);
  await page.evaluate(()=>{const s=window.__game;s.grow(false);s.invulnerable=0;const e=s.enemies.getChildren()[0];s.player.body.reset(e.x,e.y);s.player.setVelocity(0,0);});
  await page.waitForFunction(()=>!window.__run.big);
  expect(await page.evaluate(()=>window.__run.lives)).toBe(3);
  await page.evaluate(()=>window.__game.player.body.reset(1780,240));
  await page.waitForFunction(()=>window.__run.checkpoint);
  await page.evaluate(()=>{window.__game.player.body.reset(2350,344);window.__game.player.setVelocityY(150);});
  await expect(page.locator('#lives')).toHaveText('♥ ♥');
  await page.waitForFunction(()=>!window.__game.dead&&window.__game.player.x>1750&&window.__game.player.x<1800);
  await page.evaluate(()=>window.__game.player.body.reset(3206,240));
  await expect(page.locator('#overlay-title')).toContainText('victory');
  await expect(page.getByRole('button',{name:'PLAY AGAIN'})).toBeVisible();
});

test('mobile touch controls move and jump without horizontal page overflow',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await start(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const right=page.getByRole('button',{name:'Move right'});
  await expect(right).toBeVisible();
  const rightBox=await right.boundingBox();
  await page.mouse.move(rightBox.x+rightBox.width/2,rightBox.y+rightBox.height/2);
  await page.mouse.down();
  await expect.poll(()=>page.evaluate(()=>window.__game.player.x)).toBeGreaterThan(90);
  await page.mouse.up();
  const jump=page.getByRole('button',{name:'Jump',exact:true});
  const jumpBox=await jump.boundingBox();
  await page.mouse.move(jumpBox.x+jumpBox.width/2,jumpBox.y+jumpBox.height/2);
  await page.mouse.down();
  await expect.poll(()=>page.evaluate(()=>window.__game.player.y)).toBeLessThan(240);
  await page.mouse.up();
});

test('production file opens directly and plays without network assets',async({page})=>{
  const errors=[],remote=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button',{name:'LET’S PLAY'}).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#timer')).not.toHaveText('300');
  expect(remote).toEqual([]);expect(errors).toEqual([]);
});
