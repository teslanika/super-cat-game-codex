import Phaser from 'phaser';
import { createArt } from './art.js';
import { LEVEL } from './level.js';
import './style.css';

const $ = id => document.getElementById(id);
const touch = { left: false, right: false, jump: false };
const run = { started: false, lives: 3, score: 0, coins: 0, seconds: 300, checkpoint: false, big: false, collected: new Set(), rewardBlocks: new Set() };
let soundOn = false;
let audio;
let scene;
let toastTimer;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function tone(kind) {
  if (!soundOn) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const notes = { jump: [320, 540], coin: [988, 1319], stomp: [180, 95], grow: [262,330,392,523], hurt: [240,180,120], win: [523,659,784,1047], block: [190, 220] }[kind] || [440];
    notes.forEach((f,i)=>{
      const osc=audio.createOscillator(), gain=audio.createGain();
      osc.type='square';osc.frequency.value=f;
      const t=audio.currentTime+i*.065;
      gain.gain.setValueAtTime(.025,t);gain.gain.exponentialRampToValueAtTime(.001,t+.11);
      osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.12);
    });
  } catch { /* The game remains playable when browser audio is unavailable. */ }
}

function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent=message;
  $('toast').classList.add('visible');
  toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2400);
}

function hud() {
  $('score').textContent=String(run.score).padStart(6,'0');
  $('coins').textContent=String(run.coins).padStart(2,'0');
  $('timer').textContent=String(Math.max(0,Math.ceil(run.seconds))).padStart(3,'0');
  $('lives').textContent=Array.from({length:Math.max(0,run.lives)},()=> '♥').join(' ') || '—';
  $('coin-total').textContent=` / ${LEVEL.coins.length + LEVEL.blocks.filter(b=>b[3]==='coin').length}`;
}

function overlay(mode) {
  const states={
    start:['A SMALL CAT. A BIG LITTLE WORLD.','Super <span>Cat</span>','Curious paws. Shiny coins. Big jumps.<br>A little cat’s adventure in Little Overworld.','LET’S PLAY','or press Enter to start'],
    pause:['TAKE A BREATHER','A little<br><span>pause.</span>','Your adventure will be right here.','KEEP GOING','or press P / Esc to resume'],
    lost:['ANOTHER TRY?','The next<br><span>jump awaits.</span>',`You collected ${run.coins} coins. Every jump is practice.`,'TRY AGAIN','or press Enter to start again'],
    won:['WORLD 1—1 COMPLETE','A little<br><span>victory!</span>',`${run.coins} coins · ${String(run.score).padStart(6,'0')} points<br>The flag is yours. Fancy another adventure?`,'PLAY AGAIN','or press Enter to play again'],
  };
  const data=states[mode];
  $('overlay-kicker').textContent=data[0];$('overlay-title').innerHTML=data[1];$('overlay-description').innerHTML=data[2];
  $('play').innerHTML=`${data[3]} <span>→</span>`;$('overlay-hint').textContent=data[4];
  $('overlay').dataset.mode=mode;$('overlay').classList.remove('hidden');
  $('pause').setAttribute('aria-label',mode==='pause'?'Resume game':'Pause game');
  $('pause').textContent=mode==='pause'?'▷':'Ⅱ';
}

class Overworld extends Phaser.Scene {
  constructor(){super('Overworld');}

  create() {
    scene=this;
    this.paused=false;this.time.paused=false;this.dead=false;this.finished=false;this.invulnerable=0;this.coyote=0;this.jumpBuffer=0;this.jumpHeld=false;this.hudElapsed=0;
    createArt(this);
    this.drawBackdrop();
    this.solids=this.physics.add.staticGroup();
    this.pickups=this.physics.add.staticGroup();
    this.enemies=this.physics.add.group({allowGravity:true});
    this.mushrooms=this.physics.add.group({allowGravity:true});
    this.coinsCollected=new Set();
    this.buildLevel();
    const startX=run.checkpoint?LEVEL.checkpoint+16:64;
    this.player=this.physics.add.sprite(startX,LEVEL.floor-12,'catIdle0').setDepth(10);
    this.player.body.setSize(11,15).setOffset(3,1);
    this.player.setMaxVelocity(225,480).setDragX(1000);
    this.physics.world.setBounds(0,-64,LEVEL.width,448);
    this.player.setCollideWorldBounds(true);
    this.physics.world.checkCollision.down=false;
    this.physics.add.collider(this.player,this.solids,(_p,block)=>this.hitBlock(block));
    this.physics.add.collider(this.enemies,this.solids);
    this.physics.add.collider(this.mushrooms,this.solids);
    this.physics.add.overlap(this.player,this.pickups,(_p,coin)=>this.takeCoin(coin));
    this.physics.add.overlap(this.player,this.mushrooms,(_p,m)=>this.takeMushroom(m));
    this.physics.add.overlap(this.player,this.enemies,(_p,e)=>this.hitEnemy(e));
    this.physics.add.overlap(this.enemies,this.enemies,(a,b)=>this.shellHit(a,b));
    this.cameras.main.setBounds(0,0,LEVEL.width,320);
    this.cameras.main.startFollow(this.player,true,.12,0);
    this.cameras.main.setFollowOffset(-110,0);
    this.cameras.main.setScroll(0,0);
    this.keys=this.input.keyboard.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W,SHIFT');
    this.input.keyboard.addCapture(['SPACE','UP','DOWN','LEFT','RIGHT']);
    const bufferJump=event=>{if(['Space','ArrowUp','KeyW'].includes(event.code)&&run.started&&!this.paused)this.jumpBuffer=120;};
    this.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN,bufferJump);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.input.keyboard.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN,bufferJump));
    if(run.big)this.grow(false);
    if(!run.started)this.physics.world.pause();
    hud();
    if(import.meta.env.DEV) window.__game=this;
  }

  drawBackdrop() {
    this.cameras.main.setBackgroundColor('#bcdded');
    const sky=this.add.graphics().setScrollFactor(0).setDepth(-20);
    sky.fillStyle(0xd4e7e5).fillRect(0,184,640,136);
    sky.fillStyle(0xc9e1e8).fillRect(0,152,640,32);
    // Stepped hills, far and near, each drawn on a small pixel grid.
    const hills=this.add.graphics().setDepth(-15).setScrollFactor(.25,0);
    for(let i=0;i<14;i++){
      const x=i*188-40, h=[56,96,72,48][i%4];
      for(let y=0;y<h;y+=8){
        const half=12+y*.72;
        hills.fillStyle(i%2?0xa9c9b0:0xa2c5ad).fillRect(x-half,272-h+y,half*2,8);
      }
      hills.fillStyle(0x92bda3).fillRect(x-16,272-h+32,4,8);
      hills.fillRect(x+20,272-h+48,4,8);
    }
    for(let i=0;i<25;i++)this.add.image(70+i*193,80+(i%4)*19,'cloud').setScale(i%3===0?1.3:1).setScrollFactor(.35,0).setDepth(-10);
    for(let x=28;x<LEVEL.width;x+=137){
      if(LEVEL.gaps.some(([a,b])=>x>a-40&&x<b+40))continue;
      this.add.image(x,272,'bush').setOrigin(.5,1).setDepth(-2).setScale(x%3===0?1.4:1);
    }
    for(let x=120;x<LEVEL.width;x+=213){
      if(LEVEL.gaps.some(([a,b])=>x>a&&x<b))continue;
      this.add.image(x,272,'flower').setOrigin(.5,1).setDepth(1);
    }
    this.add.text(44,211,'THIS WAY →',{fontFamily:'monospace',fontSize:'7px',color:'#5c7955'}).setDepth(-1);
    const sign=this.add.graphics().setDepth(-1);
    sign.fillStyle(0xb28b59).fillRect(67,224,3,48);
    sign.fillStyle(0xead8ac).fillRect(36,201,65,23);
    sign.fillStyle(0x96794b).fillRect(36,223,65,2);
    // Text is above the wooden sign.
    this.add.text(43,209,'THIS WAY →',{fontFamily:'monospace',fontSize:'7px',color:'#6b7650'}).setDepth(0);
    this.drawCastle(3330);
  }

  drawCastle(x) {
    const g=this.add.graphics().setDepth(-1);
    g.fillStyle(0x9a8b6a).fillRect(x-32,208,64,64);
    g.fillStyle(0xc8bc94).fillRect(x-31,209,62,63);
    for(let row=0;row<8;row++){
      g.fillStyle(0xada07b).fillRect(x-31,209+row*8,62,1);
      for(let col=0;col<5;col++)g.fillRect(x-31+col*16+(row%2?8:0),209+row*8,1,8);
    }
    g.fillStyle(0xc8bc94).fillRect(x-36,192,12,20).fillRect(x-8,192,16,20).fillRect(x+24,192,12,20);
    g.fillStyle(0x59644b).fillRect(x-8,248,16,24).fillRect(x-5,243,10,5);
    g.fillStyle(0x59644b).fillRect(x-22,222,6,9).fillRect(x+16,222,6,9);
    g.fillStyle(0x69865b).fillRect(x-1,168,2,24);
    this.add.image(x+11,173,'flag').setScale(.7).setDepth(-1);
  }

  solid(x,y,key) { return this.solids.create(x,y,key).setOrigin(0).refreshBody(); }

  buildLevel() {
    for(let x=0;x<LEVEL.width;x+=16){
      if(LEVEL.gaps.some(([a,b])=>x>=a&&x<b))continue;
      for(let y=LEVEL.floor;y<320;y+=16)this.solid(x,y,y===LEVEL.floor?'ground':'dirt');
    }
    LEVEL.blocks.forEach(([x,y,key,reward])=>{
      const block=this.solid(x,y,key);block.keyId=`${x},${y}`;block.reward=reward;block.used=run.rewardBlocks.has(block.keyId);block.isBrick=key==='brick';
      if(block.used)block.setTexture('used');
    });
    LEVEL.pipes.forEach(([x,height])=>{
      const pipe=this.solid(x,LEVEL.floor-height,'pipe');
      pipe.setDisplaySize(32,height).refreshBody();
    });
    // A small staircase teaches the final run-up to the flag.
    for(let step=0;step<5;step++)for(let row=0;row<=step;row++)this.solid(2912+step*16,256-row*16,'stone');
    for(let step=0;step<4;step++)for(let row=0;row<4-step;row++)this.solid(2992+step*16,256-row*16,'stone');
    LEVEL.coins.forEach(([x,y],i)=>{if(run.collected.has(i))return;const c=this.pickups.create(x,y,'coin');c.coinId=i;c.body.setSize(11,14);});
    this.checkpointFlag=this.add.image(LEVEL.checkpoint+11,218,'flag').setDepth(1);
    this.checkpointFlag.setAlpha(.5);
    const poles=this.add.graphics().setDepth(0);
    poles.fillStyle(0x75876a).fillRect(LEVEL.checkpoint,208,3,64);
    poles.fillStyle(0xece5bd).fillRect(LEVEL.flag,120,3,152);
    poles.fillStyle(0x7e9570).fillRect(LEVEL.flag+3,120,2,152);
    poles.fillStyle(0xece5bd).fillRect(LEVEL.flag-2,116,7,5);
    this.finishFlag=this.add.image(LEVEL.flag+15,132,'flag').setDepth(1);
    this.solid(LEVEL.flag-6,256,'stone');
    this.add.text(LEVEL.checkpoint-16,195,'CHECKPOINT',{fontFamily:'monospace',fontSize:'6px',color:'#5b7955'});
    LEVEL.enemies.forEach(([x,kind,min,max])=>{
      const e=this.enemies.create(x,LEVEL.floor-8,kind+'0').setDepth(4);
      e.kind=kind;e.min=min;e.max=max;e.dir=-1;e.shell=false;e.rolling=false;e.shellGrace=0;
      e.body.setSize(13,14).setOffset(1,2);e.setVelocityX(-28);e.setMaxVelocity(300,480);
    });
  }

  hitBlock(block) {
    if(!this.player.body.blocked.up || this.player.body.top < block.body.bottom-4)return;
    if(block.used || (!block.reward&&!block.isBrick))return;
    tone('block');
    if(block.reward){
      block.used=true;block.setTexture('used');
      if(block.reward==='mushroom'){
        const m=this.mushrooms.create(block.x+8,block.y-10,'mushroom').setDepth(5);
        m.setVelocity(48,-45);m.body.setSize(14,15);toast('A little boost! Catch the mushroom.');
      }else{
        run.rewardBlocks.add(block.keyId);
        run.coins++;run.score+=200;this.floatText(block.x+8,block.y-14,'+200');tone('coin');
        const coin=this.add.image(block.x+8,block.y-12,'coin').setDepth(6);
        this.tweens.add({targets:coin,y:coin.y-28,alpha:0,duration:450,onComplete:()=>coin.destroy()});hud();
      }
    }else if(run.big){
      for(let i=0;i<4;i++){
        const chip=this.add.rectangle(block.x+(i%2)*8,block.y+Math.floor(i/2)*8,6,6,0xc78150).setDepth(9);
        this.tweens.add({targets:chip,x:chip.x+(i%2?25:-25),y:chip.y-24,angle:i%2?90:-90,alpha:0,duration:450,onComplete:()=>chip.destroy()});
      }
      block.destroy();run.score+=50;hud();return;
    }
    this.tweens.add({targets:block,y:block.y-4,duration:65,yoyo:true});
  }

  takeCoin(coin) {
    if(this.dead||this.finished)return;
    run.collected.add(coin.coinId);coin.destroy();run.coins++;run.score+=100;tone('coin');
    this.spark(this.player.x,this.player.y-10,0xffe6a1);hud();
  }

  takeMushroom(m) {
    if(this.dead||this.finished)return;
    m.destroy();run.score+=1000;this.grow(true);tone('grow');
    toast('POWER UP! You can take one extra hit.');hud();
  }

  grow(animate) {
    run.big=true;
    const bottom=this.player.body.bottom;
    this.player.setScale(1.25,1.5);
    this.player.y=bottom-this.player.displayHeight/2;
    if(animate){this.invulnerable=900;this.spark(this.player.x,this.player.y,0xffe6a1);}
  }

  hitEnemy(e) {
    const p=this.player;
    if(this.dead||this.finished||!e.active||e.shellGrace>0)return;
    const stomp=p.body.velocity.y>25&&p.body.prev.y+p.body.height<=e.body.top+8;
    if(e.shell&&!e.rolling){
      e.rolling=true;e.dir=p.x<e.x?1:-1;e.shellGrace=160;e.setVelocityX(e.dir*260);
      run.score+=100;tone('stomp');if(stomp)p.setVelocityY(-205);hud();return;
    }
    if(stomp){
      p.setVelocityY(-235);run.score+=100;tone('stomp');this.floatText(e.x,e.y-16,'+100');
      if(e.kind==='turtle'){
        e.shell=true;e.rolling=false;e.setTexture('shell');e.setVelocityX(0);e.body.setSize(14,10).setOffset(1,5);e.shellGrace=180;
      }else{
        e.disableBody(false,false);e.setScale(1,.35);e.y+=4;this.time.delayedCall(180,()=>e.destroy());
      }
      hud();
    }else if(this.invulnerable<=0)this.hurt();
  }

  shellHit(a,b) {
    if(a===b||!a.active||!b.active)return;
    const shell=a.rolling?a:b.rolling?b:null;
    if(!shell)return;
    const target=shell===a?b:a;
    if(target.rolling){a.destroy();b.destroy();return;}
    this.spark(target.x,target.y,0xffdf9a);this.floatText(target.x,target.y-15,'+200');target.destroy();run.score+=200;hud();
  }

  hurt() {
    if(run.big){
      const bottom=this.player.body.bottom;run.big=false;this.player.setScale(1);this.player.y=bottom-8;
      this.invulnerable=1800;this.player.setVelocityY(-130);tone('hurt');
      if(!reducedMotion)this.cameras.main.shake(120,.002);
      hud();return;
    }
    this.die();
  }

  die() {
    if(this.dead||this.finished)return;
    this.dead=true;run.lives--;run.big=false;tone('hurt');hud();
    this.player.body.checkCollision.none=true;this.player.setVelocity(0,-240);this.player.setDepth(20);
    this.time.delayedCall(950,()=>{
      if(run.lives<=0){this.physics.world.pause();overlay('lost');}
      else {run.seconds=300;this.scene.restart();toast(run.checkpoint?'Back to the checkpoint. You’ve got this.':'Another life. Another little adventure.');}
    });
  }

  win() {
    if(this.finished||this.dead)return;
    this.finished=true;run.score+=Math.ceil(run.seconds)*10+1000;this.player.setVelocityX(0);
    this.tweens.add({targets:this.finishFlag,y:244,duration:1100});tone('win');
    $('journey-caption').textContent='A little victory. Well played!';$('progress').style.width='100%';hud();
    for(let i=0;i<6;i++)this.time.delayedCall(i*140,()=>this.spark(LEVEL.flag-30+i*12,140-(i%3)*20,0xffe1a0));
    this.time.delayedCall(1400,()=>{this.physics.world.pause();overlay('won');});
  }

  floatText(x,y,text) {
    const t=this.add.text(x,y,text,{fontFamily:'monospace',fontSize:'8px',color:'#fff7db',stroke:'#42634e',strokeThickness:2}).setOrigin(.5).setDepth(30);
    this.tweens.add({targets:t,y:y-24,alpha:0,duration:650,onComplete:()=>t.destroy()});
  }

  spark(x,y,color) {
    for(let i=0;i<6;i++){
      const p=this.add.rectangle(x,y,2,2,color).setDepth(25);
      this.tweens.add({targets:p,x:x+Math.cos(i*Math.PI/3)*17,y:y+Math.sin(i*Math.PI/3)*17,alpha:0,duration:300,onComplete:()=>p.destroy()});
    }
  }

  update(_time,delta) {
    if(!run.started||this.paused)return;
    const dt=Math.min(delta,40);
    if(this.dead||this.finished)return;
    run.seconds-=dt/1000;
    this.hudElapsed+=dt;
    if(this.hudElapsed>100){hud();this.hudElapsed=0;}
    if(run.seconds<=0){this.die();return;}
    const p=this.player;
    const grounded=p.body.blocked.down;
    const left=this.keys.LEFT.isDown||this.keys.A.isDown||touch.left;
    const right=this.keys.RIGHT.isDown||this.keys.D.isDown||touch.right;
    const jump=this.keys.SPACE.isDown||this.keys.UP.isDown||this.keys.W.isDown||touch.jump;
    this.coyote=grounded?100:Math.max(0,this.coyote-dt);
    this.jumpBuffer=Math.max(0,this.jumpBuffer-dt);
    if(jump&&!this.jumpHeld)this.jumpBuffer=120;
    if(this.jumpBuffer>0&&this.coyote>0){p.setVelocityY(-340);this.coyote=0;this.jumpBuffer=0;tone('jump');}
    if(!jump&&this.jumpHeld&&p.body.velocity.y<-140)p.setVelocityY(p.body.velocity.y*.5);
    this.jumpHeld=jump;
    const speed=this.keys.SHIFT.isDown?225:155;
    p.setMaxVelocity(speed,480);
    p.setAccelerationX(left&&!right?-1150:right&&!left?1150:0);
    if(left!==right)p.setFlipX(left);
    const frame=Math.floor(this.time.now/115)%2;
    const catRunFrame=Math.floor(this.time.now/(this.keys.SHIFT.isDown?75:110))%4;
    const catIdleFrame=this.time.now%2800>2650?1:0;
    p.setTexture(!grounded
      ? (p.body.velocity.y<0?'catJump':'catFall')
      : Math.abs(p.body.velocity.x)>15?`catRun${catRunFrame}`:`catIdle${catIdleFrame}`);
    this.invulnerable=Math.max(0,this.invulnerable-dt);
    p.setAlpha(this.invulnerable>0?(Math.floor(this.time.now/85)%2?.4:1):1);
    this.pickups.getChildren().forEach(c=>c.setScale(.7+.3*Math.abs(Math.cos(this.time.now/230+c.coinId)),1));
    this.enemies.getChildren().forEach(e=>{
      if(!e.active)return;
      e.shellGrace=Math.max(0,e.shellGrace-dt);
      // Sleeping distant enemies makes the opening view calm and predictable.
      if(Math.abs(e.x-p.x)>740){e.setVelocityX(0);return;}
      if(e.shell){
        if(e.rolling){if(e.body.blocked.left)e.dir=1;if(e.body.blocked.right)e.dir=-1;e.setVelocityX(e.dir*260);}
      }else{
        if(e.x<=e.min||e.body.blocked.left)e.dir=1;
        if(e.x>=e.max||e.body.blocked.right)e.dir=-1;
        e.setVelocityX(e.dir*(e.kind==='turtle'?32:27));e.setFlipX(e.dir<0);
        e.setTexture(e.kind+frame);
      }
      if(e.y>360)e.destroy();
    });
    this.mushrooms.getChildren().forEach(m=>{if(m.body.blocked.left)m.setVelocityX(48);if(m.body.blocked.right)m.setVelocityX(-48);if(m.y>360)m.destroy();});
    if(p.y>345){this.die();return;}
    if(p.x>LEVEL.checkpoint&&!run.checkpoint){run.checkpoint=true;this.checkpointFlag.setAlpha(1);toast('CHECKPOINT! A good place to come back to.');tone('coin');}
    if(run.checkpoint)this.checkpointFlag.setAlpha(1);
    const pct=Phaser.Math.Clamp(p.x/LEVEL.flag*100,0,100);
    $('progress').style.width=`${pct}%`;
    $('journey-caption').textContent=p.x<800?'Follow your curiosity. And the coins.':p.x<1760?'Every jump takes you a little further.':p.x<2800?'Past halfway. The flag is waiting.':'One last stretch. You’re nearly there.';
    if(p.x>LEVEL.flag)this.win();
  }
}

const game=new Phaser.Game({
  type:Phaser.CANVAS,
  parent:'game',
  width:640,height:320,
  pixelArt:true,roundPixels:true,
  backgroundColor:'#bcdded',
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,expandParent:false},
  physics:{default:'arcade',arcade:{gravity:{x:0,y:760},debug:false}},
  scene:[Overworld],
  audio:{noAudio:true},
});

function reset() {
  const firstStart=!run.started;
  Object.assign(run,{started:true,lives:3,score:0,coins:0,seconds:300,checkpoint:false,big:false});
  run.collected.clear();run.rewardBlocks.clear();
  touch.left=touch.right=touch.jump=false;
  $('overlay').classList.add('hidden');$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pause game');
  $('progress').style.width='0%';
  if(scene){if(firstStart)scene.physics.world.resume();else scene.scene.restart();}
  $('game').focus({preventScroll:true});hud();
}

function togglePause() {
  if(!scene||!run.started||scene.dead||scene.finished)return;
  scene.paused=!scene.paused;
  if(scene.paused){scene.physics.world.pause();scene.tweens.pauseAll();scene.time.paused=true;overlay('pause');}
  else{scene.physics.world.resume();scene.tweens.resumeAll();scene.time.paused=false;$('overlay').classList.add('hidden');$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pause game');$('game').focus({preventScroll:true});}
}

function toggleSound() {
  soundOn=!soundOn;$('sound').innerHTML=`♪ <span>SOUND ${soundOn?'ON':'OFF'}</span>`;
  $('sound').setAttribute('aria-label',soundOn?'Mute sound':'Enable sound');$('sound').setAttribute('aria-pressed',String(soundOn));
  if(soundOn)tone('coin');
}

$('play').addEventListener('click',()=>{$('overlay').dataset.mode==='pause'?togglePause():reset();});
$('restart').addEventListener('click',reset);
$('pause').addEventListener('click',togglePause);
$('sound').addEventListener('click',toggleSound);
$('fullscreen').addEventListener('click',()=>{
  if(document.fullscreenElement)document.exitFullscreen();
  else document.querySelector('.arcade').requestFullscreen?.().catch(()=>toast('Fullscreen is unavailable in this browser.'));
});
$('help').addEventListener('click',()=>{if(run.started&&!scene.paused&&!scene.dead&&!scene.finished)togglePause();$('help-dialog').showModal();});
$('close-help').addEventListener('click',()=>$('help-dialog').close());
document.addEventListener('keydown',e=>{
  if($('help-dialog').open)return;
  if(e.repeat)return;
  if(e.code==='Enter'&&!$('overlay').classList.contains('hidden')){e.preventDefault();$('play').click();}
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();togglePause();}
  if(e.code==='KeyR'){e.preventDefault();reset();}
  if(e.code==='KeyM')toggleSound();
});
document.querySelectorAll('[data-control]').forEach(button=>{
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);touch[button.dataset.control]=true;});
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>button.addEventListener(event,()=>{touch[button.dataset.control]=false;}));
});
window.addEventListener('blur',()=>{touch.left=touch.right=touch.jump=false;if(scene&&run.started&&!scene.paused&&!scene.dead&&!scene.finished)togglePause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene&&run.started&&!scene.paused&&!scene.dead&&!scene.finished)togglePause();});
overlay('start');
if(import.meta.env.DEV){window.__run=run;window.__phaser=game;}
