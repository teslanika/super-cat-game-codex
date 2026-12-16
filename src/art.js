// Each character is one pixel. Sprites are drawn locally, with no asset downloads.
const palette = {'.':null, o:'#263b3b', r:'#d85d3e', R:'#f28b50', s:'#ffcd8b', S:'#d49b69', b:'#426774', B:'#6b99a1', d:'#584333', y:'#ffe08c', Y:'#ffeaa3', w:'#fff4d4', g:'#6e9a47', G:'#a3bf62', k:'#385b37', t:'#976044', T:'#c98b57', a:'#e6b874', c:'#d8922f', C:'#f9ce55'};

const sprites = {
  hero0:[
    '.....rrrrrr.....','....rrrrrrrr....','....dddssos.....','...dsdsssoss....','...dsddsssdss...','....dsssssdd....','.....sssss......','....rrbrrbrr....','...rrrbrrbrrr...','..srrrbbbbrrrs..','..sssbybbybsss..','...ssbbbbbbss...','.....bbbbbb.....','....bbb..bbb....','...dddd..dddd...','..ddddd..ddddd..',
  ],
  hero1:[
    '.....rrrrrr.....','....rrrrrrrr....','....dddssos.....','...dsdsssoss....','...dsddsssdss...','....dsssssdd....','.....sssss......','....rrbrrbrr....','...rrrbrrbrrs...','...rrrbbbbsss...','...ssbybbyb.....','....sbbbbbb.....','....bbbbbbb.....','...bbb...bb.....','...ddd...dddd...','..dddd..........',
  ],
  heroJump:[
    '.....rrrrrr...ss','....rrrrrrrr.sss','....dddssos..sss','...dsdsssoss.rr.','...dsddsssdssrr.','....dsssssddrrr.','.....sssss..rr..','...rrrbrrbrrr...','..rrrrbrrbrr....','..srrrbbbb......','..sssbybbyb.....','...ssbbbbbbb....','.....bbbbbbbb...','....bbbb..bdd...','...dddd...ddd...','..ddddd.........',
  ],
  goomba0:[
    '.....tttttt.....','....tTTTTTTt....','...tTTTTTTTTt...','..tTTTTTTTTTTt..','.tTTTTTTTTTTTTt.','.tTootTTTTooTTt.','tTTwooTTToowTTTt','tTTwooTTToowTTTt','tTTTTTTTTTTTTTTt','.ttTTTTTTTTTTtt.','...taaaaaaat....','...aaaaaaaaaa...','...aaaaaaaaaa...','..ooddaaaaddoo..','.ooddd....dddoo.','oooooo....oooooo',
  ],
  turtle0:[
    '........ggg.....','.......gGGGg....','.......gGwoGg...','.......gGwoGg...','........GGGgg...','.....kkkGaaa....','....kGGGkka.....','...kGgGgGgk.....','..kGgGgGgGgk....','..kGgGgGgGgk....','..kgGgGgGgGk....','..kggGgGgGgk....','...kkkkkkkk.....','....aa..aa......','...aTT..aTT.....','..TTTT..TTTT....',
  ],
  shell:[
    '................','................','................','................','.....kkkkkk.....','...kkGGGGGGkk...','..kGggGggGggGk..','..kgggGggGgggk..','.kGGGGkGGkGGGGk.','.kGggGkggkGggGk.','.kGggGkggkGggGk.','.kGGGGkGGkGGGGk.','..kkkkkkkkkkkk..','..wwwwwwwwwwww..','...kkkkkkkkkk...','................',
  ],
  mushroom:[
    '.....rrrrrr.....','...rrRRRRRRrr...','..rwwRRRRwwRRr..','.rwwwwRRwwwwRRr.','.rwwwwRRwwwwRRr.','rRRwwRRRRwwRRRRr','rRRRRRRRRRRRRRRr','rRRRwwwwRRRRwwwr','rRRwwwwwwRRwwwwr','.rrwwwwwwRRwwrr.','...ooaaaaaaoo...','....awaoawa.....','....awaoawa.....','....aaaaaaa.....','....aaaaaaa.....','.....aaaaa......',
  ],
  coin:[
    '....cccc....','..ccCCCCcc..','.cCCyyyyCCc.','.cCyyCCCyCc.','cCCyCCCCCYCc','cCCyCCCCCYCc','cCCyCCCCCYCc','cCCyCCCCCYCc','cCCyCCCCCYCc','cCCyCCCCCYCc','.cCyCCCCyCc.','.cCCyyyyCCc.','..ccCCCCcc..','....cccc....',
  ],
};

export function createArt(scene) {
  const drawTexture = (key, width, height, paint) => {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, width, height);
    paint(texture.context);
    texture.refresh();
  };
  Object.entries(sprites).forEach(([key, rows])=>drawTexture(key, rows[0].length, rows.length, ctx=>{
    rows.forEach((row,y)=>[...row].forEach((p,x)=>{if(palette[p]){ctx.fillStyle=palette[p];ctx.fillRect(x,y,1,1);}}));
  }));
  drawTexture('goomba1',16,16,c=>{c.drawImage(scene.textures.get('goomba0').getSourceImage(),0,0);c.clearRect(0,14,16,2);c.fillStyle='#263b3b';c.fillRect(2,14,5,2);c.fillRect(9,14,5,2);});
  drawTexture('turtle1',16,16,c=>{c.drawImage(scene.textures.get('turtle0').getSourceImage(),0,0);c.clearRect(0,14,16,2);c.fillStyle='#976044';c.fillRect(4,14,4,2);c.fillRect(11,14,4,2);});
  const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  drawTexture('ground',16,16,c=>{
    rect(c,'#b67e50',0,0,16,16);rect(c,'#6a8843',0,0,16,5);rect(c,'#bed27b',0,0,16,2);
    rect(c,'#91ac56',0,2,16,2);rect(c,'#6a8843',2,3,2,4);rect(c,'#6a8843',10,3,3,3);
    rect(c,'#d3a26b',0,8,7,5);rect(c,'#8e6243',8,7,1,8);rect(c,'#8e6243',0,14,16,2);rect(c,'#d3a26b',11,9,4,4);
  });
  drawTexture('dirt',16,16,c=>{
    rect(c,'#b67e50',0,0,16,16);rect(c,'#d3a26b',1,1,6,6);rect(c,'#8e6243',8,0,1,8);rect(c,'#8e6243',0,7,16,1);
    rect(c,'#d3a26b',10,10,5,4);rect(c,'#8e6243',4,8,1,8);rect(c,'#8e6243',0,15,16,1);
  });
  drawTexture('brick',16,16,c=>{
    rect(c,'#9b5b40',0,0,16,16);rect(c,'#dfa46c',1,1,14,2);rect(c,'#c78150',1,3,14,12);rect(c,'#7c5039',0,7,16,2);rect(c,'#7c5039',7,0,2,7);rect(c,'#7c5039',3,9,2,7);rect(c,'#7c5039',12,9,2,7);rect(c,'#7c5039',0,15,16,1);
  });
  drawTexture('question',16,16,c=>{
    rect(c,'#9f6b2e',0,0,16,16);rect(c,'#f5c35f',1,1,14,14);rect(c,'#ffe19a',1,1,14,2);rect(c,'#d6953c',13,3,2,12);rect(c,'#d6953c',1,13,14,2);
    const rows=['.wwww.','ww..ww','....ww','..www.','..ww..','......','..ww..'];rows.forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='w')rect(c,'#855731',5+x,4+y,1,1);}));
    [[2,3],[12,3],[2,12],[12,12]].forEach(([x,y])=>rect(c,'#aa762e',x,y,1,1));
  });
  drawTexture('used',16,16,c=>{rect(c,'#8c704a',0,0,16,16);rect(c,'#bba477',1,1,14,14);[[3,3],[12,3],[3,12],[12,12]].forEach(([x,y])=>rect(c,'#8c704a',x,y,1,1));});
  drawTexture('stone',16,16,c=>{rect(c,'#758264',0,0,16,16);rect(c,'#b4bb8b',1,1,14,14);rect(c,'#d1d5a5',1,1,14,2);rect(c,'#8e9b71',12,3,3,12);rect(c,'#8e9b71',1,12,14,3);});
  drawTexture('pipe',32,64,c=>{
    rect(c,'#3c673e',3,0,26,64);rect(c,'#78a857',5,0,22,64);rect(c,'#b2cc70',7,0,4,64);rect(c,'#95bb62',11,0,4,64);rect(c,'#4e8245',24,0,3,64);
    rect(c,'#355d39',0,0,32,14);rect(c,'#78a857',1,1,30,11);rect(c,'#c7da86',2,1,28,2);rect(c,'#b2cc70',3,3,5,9);rect(c,'#4e8245',27,3,3,9);
  });
  drawTexture('cloud',64,28,c=>{
    rect(c,'#d9ebec',4,12,56,12);rect(c,'#eff6e7',8,7,16,15);rect(c,'#eff6e7',22,2,20,20);rect(c,'#eff6e7',39,9,16,13);rect(c,'#eff6e7',3,16,58,8);rect(c,'#c9e2e7',8,24,49,3);
  });
  drawTexture('bush',48,22,c=>{rect(c,'#4f884b',0,13,48,9);rect(c,'#4f884b',5,8,15,14);rect(c,'#4f884b',17,2,16,20);rect(c,'#4f884b',31,9,13,13);rect(c,'#8ab868',7,9,9,3);rect(c,'#8ab868',20,4,9,3);rect(c,'#8ab868',34,10,7,3);rect(c,'#709f54',3,16,39,3);});
  drawTexture('flower',8,12,c=>{rect(c,'#57834b',3,5,2,7);rect(c,'#92b65d',0,8,3,2);rect(c,'#fff0c1',1,1,6,4);rect(c,'#fff0c1',3,0,2,6);rect(c,'#e5b64e',3,2,2,2);});
  drawTexture('flag',24,18,c=>{rect(c,'#fff4d3',0,0,24,16);rect(c,'#dd7650',0,0,22,14);rect(c,'#ec9c69',0,0,22,2);rect(c,'#fff0bd',7,4,7,6);rect(c,'#fff0bd',9,2,3,10);});
  document.querySelectorAll('[data-sprite]').forEach(img=>{
    img.src=scene.textures.get(img.dataset.sprite).getSourceImage().toDataURL();
  });
}
