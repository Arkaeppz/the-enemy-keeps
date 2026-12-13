/* render.js — the painted frame. Everything is drawn: a vaulted archive at
   night fills the whole stage, and hero/foes are large vector illustrations
   with rim light and ground shadow. No emoji, no empty panels. */
'use strict';
window.EK = window.EK || {};

EK.THEMES = [
  null,
  { sky:['#0a3230','#06201e','#03100f'], wall:'#0d3a36', shelf:'#1c1208', glow:'#ffb042',
    shaft:'rgba(190,230,220,', floor:'#12291f', rug:'#5a1a12', moon:'#e8f4e0' },
  { sky:['#33141a','#1e0a10','#0d0407'], wall:'#3a1620', shelf:'#180c06', glow:'#ff8a4e',
    shaft:'rgba(255,200,170,', floor:'#241016', rug:'#123a34', moon:'#f8e0c8' },
  { sky:['#1c1438','#100a26','#060312'], wall:'#241a48', shelf:'#100818', glow:'#c99aff',
    shaft:'rgba(200,180,255,', floor:'#16102c', rug:'#4a2a08', moon:'#efe8ff' },
];

/* deterministic local rng for set dressing */
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
EK.mulberry = mulberry;

function ell(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function circ(c,x,y,r){ell(c,x,y,r,r);}
function poly(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill();}
function limb(c,x1,y1,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function curve(c,pts,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();
  c.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length-1;i++){var mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;
    c.quadraticCurveTo(pts[i][0],pts[i][1],mx,my);}
  c.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);c.stroke();}
function grad(c,x,y0,y1,stops){var g=c.createLinearGradient(x,y0,x,y1);
  stops.forEach(function(s){g.addColorStop(s[0],s[1]);});return g;}
function glowDot(c,x,y,r,col,a){var g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
  c.save();c.globalAlpha=a;c.fillStyle=g;circ(c,x,y,r);c.restore();}

/* ---------------- the archive ---------------- */
EK.drawScene = function (c, act, t) {
  var th = EK.THEMES[act] || EK.THEMES[1];
  var rnd = mulberry(1234 + act * 777);
  /* back wall */
  c.fillStyle = grad(c,0,0,1000,[[0,th.sky[0]],[0.55,th.sky[1]],[1,th.sky[2]]]);
  c.fillRect(0,0,1600,1000);
  /* stone courses on back wall */
  c.strokeStyle='rgba(0,0,0,0.25)';c.lineWidth=2;
  for (var y=120;y<700;y+=64){c.beginPath();c.moveTo(240,y);c.lineTo(1360,y);c.stroke();}
  for (var x=300;x<1360;x+=120){c.beginPath();c.moveTo(x,110);c.lineTo(x,700);c.stroke();}

  /* arched window, center back */
  var wx=800, wy=118, ww=330, wh=470;
  c.save();
  c.beginPath();
  c.moveTo(wx-ww/2,wy+wh);c.lineTo(wx-ww/2,wy+ww/2);
  c.arc(wx,wy+ww/2,ww/2,Math.PI,0);
  c.lineTo(wx+ww/2,wy+wh);c.closePath();c.clip();
  c.fillStyle=grad(c,0,wy,wy+wh,[[0,'#0a1e33'],[0.6,'#123a4a'],[1,'#1a4a44']]);
  c.fillRect(wx-ww/2,wy,ww,wh);
  for (var i=0;i<70;i++){c.fillStyle='rgba(255,255,240,'+(0.3+rnd()*0.7)+')';
    circ(c,wx-ww/2+rnd()*ww,wy+rnd()*wh*0.8,1+rnd()*1.8);}
  glowDot(c,wx+72,wy+118,120,th.moon,0.55);
  c.fillStyle=th.moon;circ(c,wx+72,wy+118,44);
  c.fillStyle='rgba(160,180,170,0.5)';circ(c,wx+56,wy+104,9);circ(c,wx+88,wy+134,6);circ(c,wx+80,wy+96,5);
  /* distant rooftops / spires */
  c.fillStyle='#06141c';
  poly(c,[[wx-ww/2,wy+wh],[wx-ww/2,wy+wh-90],[wx-90,wy+wh-140],[wx-40,wy+wh-70],
          [wx+30,wy+wh-160],[wx+80,wy+wh-80],[wx+ww/2,wy+wh-110],[wx+ww/2,wy+wh]]);
  c.fillStyle='rgba(255,200,110,0.9)';
  for (var j=0;j<16;j++) c.fillRect(wx-140+rnd()*280, wy+wh-120+rnd()*90, 4, 6);
  /* mullions */
  c.strokeStyle='#0a1410';c.lineWidth=9;
  [-ww/4,0,ww/4].forEach(function(dx){c.beginPath();c.moveTo(wx+dx,wy);c.lineTo(wx+dx,wy+wh);c.stroke();});
  [150,270,390].forEach(function(dy){c.beginPath();c.moveTo(wx-ww/2,wy+dy);c.lineTo(wx+ww/2,wy+dy);c.stroke();});
  c.restore();
  /* window frame + sill */
  c.strokeStyle='#2c1f10';c.lineWidth=14;c.beginPath();
  c.moveTo(wx-ww/2,wy+wh);c.lineTo(wx-ww/2,wy+ww/2);c.arc(wx,wy+ww/2,ww/2,Math.PI,0);
  c.lineTo(wx+ww/2,wy+wh);c.stroke();
  c.strokeStyle='rgba(201,150,63,0.65)';c.lineWidth=3;c.beginPath();
  c.moveTo(wx-ww/2-9,wy+wh);c.lineTo(wx-ww/2-9,wy+ww/2);c.arc(wx,wy+ww/2,ww/2+9,Math.PI,0);
  c.lineTo(wx+ww/2+9,wy+wh);c.stroke();
  c.fillStyle='#241708';c.fillRect(wx-ww/2-26,wy+wh,ww+52,20);

  /* moonlight shaft */
  c.save();c.globalCompositeOperation='lighter';
  var sg=c.createLinearGradient(wx,wy,wx-260,760);
  sg.addColorStop(0,th.shaft+'0.20)');sg.addColorStop(1,th.shaft+'0)');
  c.fillStyle=sg;
  poly(c,[[wx-150,wy+60],[wx+170,wy+60],[wx+330,760],[wx-430,760]]);
  c.restore();

  /* towering shelves, both wings, in perspective */
  function shelfWall(x0, dir) {
    for (var col=0;col<3;col++){
      var sx = x0 + dir*col*118, sw = 112 - col*10;
      var top = 108 + col*16, bot = 700;
      c.fillStyle = th.shelf; c.fillRect(dir>0?sx:sx-sw, top, sw, bot-top);
      c.strokeStyle='rgba(201,150,63,0.35)';c.lineWidth=2;
      c.strokeRect(dir>0?sx:sx-sw, top, sw, bot-top);
      for (var row=0;row<6;row++){
        var sy = top + 14 + row*((bot-top-20)/6), sh = (bot-top-20)/6 - 12;
        var bx = (dir>0?sx:sx-sw) + 7;
        while (bx < (dir>0?sx:sx-sw) + sw - 14) {
          var bw = 9 + rnd()*13, bh = sh*(0.72+rnd()*0.28);
          var hues=['#7a2a1e','#1e4a44','#8a5a1e','#2a3a6b','#5a1e3a','#3a5a24','#6b3a14','#24425e'];
          c.fillStyle=hues[Math.floor(rnd()*hues.length)];
          c.fillRect(bx, sy+sh-bh, bw, bh);
          c.fillStyle='rgba(255,220,150,0.75)';
          c.fillRect(bx+1.5, sy+sh-bh+5, bw-3, 2.5);
          if (rnd()<0.5) c.fillRect(bx+1.5, sy+sh-9, bw-3, 2.5);
          if (rnd()<0.14){glowDot(c,bx+bw/2,sy+sh-bh/2,26,th.glow,0.20);}
          bx += bw + 2.5;
        }
        c.fillStyle='#120a04';c.fillRect(dir>0?sx:sx-sw, sy+sh+3, sw, 7);
      }
    }
  }
  shelfWall(8, 1); shelfWall(1592, -1);

  /* gallery arches over the wings */
  c.strokeStyle='rgba(44,31,16,0.9)';c.lineWidth=16;
  [190,1410].forEach(function(cx){
    c.beginPath();c.arc(cx,300,175,Math.PI*1.02,Math.PI*1.98);c.stroke();});
  c.strokeStyle='rgba(201,150,63,0.4)';c.lineWidth=3;
  [190,1410].forEach(function(cx){
    c.beginPath();c.arc(cx,300,186,Math.PI*1.02,Math.PI*1.98);c.stroke();});

  /* banners with the card sigil, flanking the window */
  [468,1132].forEach(function(bx,bi){
    c.fillStyle='#2c1f10';c.fillRect(bx-52,132,104,10);
    c.fillStyle=bi? '#123a34':'#5a1a12';
    poly(c,[[bx-44,142],[bx+44,142],[bx+44,392],[bx,352],[bx-44,392]]);
    c.strokeStyle='rgba(201,150,63,0.8)';c.lineWidth=3;
    c.beginPath();c.moveTo(bx-44,142);c.lineTo(bx+44,142);c.lineTo(bx+44,392);
    c.lineTo(bx,352);c.lineTo(bx-44,392);c.closePath();c.stroke();
    c.save();c.translate(bx,238);c.rotate(bi?0.16:-0.16);
    c.fillStyle='#efe3c8';c.fillRect(-24,-36,48,72);
    c.strokeStyle='#b0413e';c.lineWidth=3.4;c.strokeRect(-24,-36,48,72);
    c.fillStyle='#b0413e';circ(c,0,-12,10);
    c.fillStyle='#7a5a26';c.fillRect(-15,8,30,4.4);c.fillRect(-15,19,21,4.4);
    c.restore();
    glowDot(c,bx,238,86,th.glow,0.16);
  });
  /* rolling ladder against the right shelves */
  c.strokeStyle='#3a2812';c.lineWidth=9;c.lineCap='round';
  c.beginPath();c.moveTo(1246,700);c.lineTo(1336,300);c.stroke();
  c.beginPath();c.moveTo(1306,700);c.lineTo(1396,300);c.stroke();
  c.lineWidth=6;
  for(var li=0;li<7;li++){var ly=648-li*54,lx=1258+li*12.4;
    c.beginPath();c.moveTo(lx,ly);c.lineTo(lx+60,ly);c.stroke();}

  /* hanging lanterns */
  [[330,150],[1270,150],[800,96]].forEach(function(p,idx){
    var sway = Math.sin(t*0.7+idx*2.1)*7;
    var lx=p[0]+sway, ly=p[1]+86;
    c.strokeStyle='#0c0c0c';c.lineWidth=3;
    c.beginPath();c.moveTo(p[0],96);c.lineTo(lx,ly-34);c.stroke();
    var flick = 0.82 + Math.sin(t*7+idx*3)*0.08 + Math.sin(t*13+idx)*0.05;
    glowDot(c,lx,ly,150,th.glow,0.34*flick);
    glowDot(c,lx,ly,60,'#ffd98a',0.5*flick);
    c.fillStyle='#1c1208';poly(c,[[lx-24,ly-30],[lx+24,ly-30],[lx+15,ly-44],[lx-15,ly-44]]);
    c.fillStyle=grad(c,0,ly-28,ly+30,[[0,'#ffe9b8'],[0.5,'#ffb042'],[1,'#c96a12']]);
    poly(c,[[lx-19,ly-28],[lx+19,ly-28],[lx+14,ly+28],[lx-14,ly+28]]);
    c.strokeStyle='#1c1208';c.lineWidth=3.5;
    c.beginPath();c.moveTo(lx,ly-28);c.lineTo(lx,ly+28);c.stroke();
    c.beginPath();c.moveTo(lx-19,ly-28);c.lineTo(lx-14,ly+28);c.stroke();
    c.beginPath();c.moveTo(lx+19,ly-28);c.lineTo(lx+14,ly+28);c.stroke();
    c.fillStyle='#fff3d0';ell(c,lx,ly+2,7,13);
    c.fillStyle='#1c1208';c.fillRect(lx-16,ly+28,32,7);
  });

  /* floor: boards, rug, sheen */
  c.fillStyle=grad(c,0,690,1000,[[0,th.floor],[1,'#050d0b']]);
  c.fillRect(0,690,1600,310);
  c.strokeStyle='rgba(0,0,0,0.45)';c.lineWidth=2;
  for (var fx=-600;fx<2200;fx+=130){c.beginPath();c.moveTo(800+(fx-800)*0.35,690);c.lineTo(fx,1000);c.stroke();}
  [724,772,838,928].forEach(function(fy){c.beginPath();c.moveTo(0,fy);c.lineTo(1600,fy);c.stroke();});
  /* rug */
  c.fillStyle=th.rug;
  poly(c,[[430,706],[1170,706],[1300,880],[300,880]]);
  c.strokeStyle='rgba(255,217,138,0.55)';c.lineWidth=3;
  c.beginPath();c.moveTo(452,716);c.lineTo(1148,716);c.lineTo(1264,866);c.lineTo(336,866);c.closePath();c.stroke();
  c.strokeStyle='rgba(255,217,138,0.28)';
  for (var rx=520;rx<1120;rx+=86){c.beginPath();c.moveTo(rx,724);c.lineTo(rx-40,858);c.stroke();}
  /* window reflection + lantern pools on floor */
  c.save();c.globalCompositeOperation='lighter';
  glowDot(c,800,790,330,th.shaft+'0.55)',0.16);
  glowDot(c,330,760,190,th.glow,0.13);glowDot(c,1270,760,190,th.glow,0.13);
  c.restore();

  /* foreground props: book stacks + candles at the corners */
  function bookStack(x,y,s){
    var cols=['#7a2a1e','#1e4a44','#8a5a1e','#2a3a6b'];
    for(var i=0;i<4;i++){var w=(96-i*11)*s,h=17*s;
      c.fillStyle=cols[i%4];c.fillRect(x-w/2+(i%2?5:-5)*s,y-(i+1)*h,w,h-2);
      c.fillStyle='#e8dcc0';c.fillRect(x-w/2+(i%2?5:-5)*s+4,y-(i+1)*h+3,w-12,3);}
  }
  bookStack(120,742,1.15);bookStack(1490,750,1.3);bookStack(262,726,0.8);
  [[196,700],[1418,706]].forEach(function(p,idx){
    glowDot(c,p[0],p[1]-26,64,th.glow,0.4);
    c.fillStyle='#e8dcc0';c.fillRect(p[0]-7,p[1]-34,14,36);
    c.fillStyle='#ffb042';ell(c,p[0],p[1]-44+Math.sin(t*9+idx)*1.6,5,10);
    c.fillStyle='#fff3d0';ell(c,p[0],p[1]-41,2.4,5);
  });

  /* dust motes drifting in the shaft */
  c.fillStyle='rgba(255,240,200,0.75)';
  for (var d=0;d<46;d++){
    var dx=430+((d*173)%740)+Math.sin(t*0.4+d)*16;
    var dy=150+((d*97+t*14)%520);
    c.globalAlpha=0.12+((d*37)%10)/38;
    circ(c,dx,dy,1.4+(d%3));
  }
  c.globalAlpha=1;
};

EK.drawVignette = function (c) {
  var g=c.createRadialGradient(800,480,420,800,500,1020);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0.62)');
  c.fillStyle=g;c.fillRect(0,0,1600,1000);
};

/* ---------------- characters ---------------- */
function shadow(c,x,y,w){c.save();c.fillStyle='rgba(0,0,0,0.5)';ell(c,x,y,w,w*0.16);c.restore();}
function rim(c,fn){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=0.5;fn();c.restore();}

EK.drawHero = function (c, x, ground, h, t, flash) {
  var bob = Math.sin(t*2.1)*3, top = ground-h+bob, s=h/300;
  shadow(c,x,ground+8,86*s);
  if (flash) c.filter='brightness(2.4) saturate(0.25)';
  /* cloak */
  c.fillStyle=grad(c,0,top,ground,[[0,'#2a655c'],[0.6,'#17403a'],[1,'#0a2420']]);
  poly(c,[[x-16*s,top+52*s],[x-74*s,ground-6*s],[x-30*s,ground-22*s],[x,ground-4*s],
          [x+34*s,ground-24*s],[x+66*s,ground-8*s],[x+20*s,top+52*s]]);
  /* cloak fold shading */
  c.strokeStyle='rgba(0,0,0,0.4)';c.lineWidth=5*s;
  [-34,-12,14,36].forEach(function(dx){c.beginPath();
    c.moveTo(x+dx*0.4*s,top+110*s);c.quadraticCurveTo(x+dx*s,top+200*s,x+dx*1.15*s,ground-16*s);c.stroke();});
  c.strokeStyle='rgba(201,150,63,0.85)';c.lineWidth=3.4*s;c.beginPath();
  c.moveTo(x-70*s,ground-10*s);c.lineTo(x-30*s,ground-26*s);c.lineTo(x,ground-8*s);
  c.lineTo(x+34*s,ground-28*s);c.lineTo(x+62*s,ground-12*s);c.stroke();
  rim(c,function(){c.strokeStyle='#7fe6c4';c.lineWidth=3*s;c.beginPath();
    c.moveTo(x+20*s,top+56*s);c.quadraticCurveTo(x+58*s,top+180*s,x+64*s,ground-12*s);c.stroke();});
  /* tunic + belt */
  c.fillStyle='#3a2a16';poly(c,[[x-26*s,top+96*s],[x+26*s,top+96*s],[x+20*s,top+196*s],[x-20*s,top+196*s]]);
  c.fillStyle='#c9963f';c.fillRect(x-24*s,top+168*s,48*s,10*s);
  c.fillStyle='#ffe9b8';c.fillRect(x-7*s,top+166*s,14*s,14*s);
  /* satchel of kept cards */
  c.fillStyle='#5a3a1a';c.fillRect(x-58*s,top+176*s,34*s,42*s);
  c.fillStyle='#e8dcc0';c.fillRect(x-54*s,top+166*s,12*s,18*s);c.fillRect(x-40*s,top+162*s,12*s,20*s);
  c.strokeStyle='#2c1a08';c.lineWidth=3*s;c.strokeRect(x-58*s,top+176*s,34*s,42*s);
  /* hood + face in shadow, glowing eyes */
  c.fillStyle=grad(c,0,top,top+110*s,[[0,'#2a5a52'],[1,'#0e2c28']]);
  poly(c,[[x,top-6*s],[x-46*s,top+44*s],[x-38*s,top+104*s],[x-14*s,top+88*s],
          [x+16*s,top+88*s],[x+40*s,top+104*s],[x+46*s,top+44*s]]);
  c.fillStyle='#04100e';ell(c,x+2*s,top+56*s,27*s,32*s);
  glowDot(c,x-8*s,top+52*s,16*s,'#7fe6c4',0.8);glowDot(c,x+14*s,top+52*s,16*s,'#7fe6c4',0.8);
  c.fillStyle='#c8ffe9';ell(c,x-8*s,top+52*s,4.4*s,2.6*s);ell(c,x+14*s,top+52*s,4.4*s,2.6*s);
  /* scarf */
  c.fillStyle='#b0413e';
  poly(c,[[x-30*s,top+92*s],[x+32*s,top+92*s],[x+24*s,top+112*s],[x-24*s,top+112*s]]);
  poly(c,[[x-30*s,top+104*s],[x-52*s,top+168*s],[x-34*s,top+176*s],[x-18*s,top+112*s]]);
  /* arm + fan of glowing cards */
  limb(c,x+22*s,top+120*s,x+74*s,top+150*s,17*s,'#16403a');
  c.fillStyle='#d8b08a';circ(c,x+78*s,top+152*s,11*s);
  for (var i=0;i<5;i++){
    var a=(-52+i*24)*Math.PI/180, cx=x+78*s+Math.sin(a)*44*s, cy=top+152*s-Math.cos(a)*44*s;
    c.save();c.translate(cx,cy);c.rotate(a);
    glowDot(c,0,0,34*s,'#ffb042',0.35);
    c.fillStyle=grad(c,0,-30*s,30*s,[[0,'#fff3d0'],[1,'#e8c98a']]);
    c.fillRect(-15*s,-30*s,30*s,46*s);
    c.strokeStyle='#c9963f';c.lineWidth=2.4*s;c.strokeRect(-15*s,-30*s,30*s,46*s);
    c.fillStyle='#b0413e';circ(c,0,-8*s,6*s);
    c.fillStyle='#7a5a26';c.fillRect(-9*s,6*s,18*s,3*s);c.fillRect(-9*s,12*s,13*s,3*s);
    c.restore();
  }
  /* other arm back, boots */
  limb(c,x-24*s,top+122*s,x-56*s,top+176*s,16*s,'#123330');
  c.fillStyle='#1c1208';
  poly(c,[[x-34*s,ground-26*s],[x-12*s,ground-26*s],[x-8*s,ground],[x-40*s,ground]]);
  poly(c,[[x+14*s,ground-26*s],[x+36*s,ground-26*s],[x+44*s,ground],[x+10*s,ground]]);
  c.filter='none';
};

var PAINTERS = {
  owl: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.7)*3;
    /* tail + wings */
    c.fillStyle=p.dark;
    poly(c,[[x-30*s,g-70*s],[x+30*s,g-70*s],[x+18*s,g-4*s],[x-18*s,g-4*s]]);
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    ell(c,x,g-128*s,74*s,104*s);
    /* feather layers */
    for(var r=0;r<6;r++)for(var i=-2;i<=2;i++){
      c.fillStyle=r%2?p.light:p.body;c.globalAlpha=0.5;
      ell(c,x+i*26*s+(r%2)*12*s,g-190*s+r*26*s,17*s,13*s);}
    c.globalAlpha=1;
    /* wings */
    c.fillStyle=p.dark;
    poly(c,[[x-62*s,g-210*s],[x-104*s,g-96*s],[x-70*s,g-60*s],[x-44*s,g-150*s]]);
    poly(c,[[x+62*s,g-210*s],[x+104*s,g-96*s],[x+70*s,g-60*s],[x+44*s,g-150*s]]);
    c.strokeStyle=p.light;c.lineWidth=3*s;c.globalAlpha=0.65;
    for(var w=0;w<4;w++){c.beginPath();c.moveTo(x-88*s,g-(180-w*26)*s);
      c.quadraticCurveTo(x-70*s,g-(140-w*26)*s,x-52*s,g-(120-w*24)*s);c.stroke();
      c.beginPath();c.moveTo(x+88*s,g-(180-w*26)*s);
      c.quadraticCurveTo(x+70*s,g-(140-w*26)*s,x+52*s,g-(120-w*24)*s);c.stroke();}
    c.globalAlpha=1;
    /* head disc, ear tufts */
    c.fillStyle=p.body;
    poly(c,[[x-52*s,top+26*s],[x-66*s,top-16*s],[x-26*s,top+6*s]]);
    poly(c,[[x+52*s,top+26*s],[x+66*s,top-16*s],[x+26*s,top+6*s]]);
    circ(c,x,top+52*s,58*s);
    c.fillStyle=p.light;ell(c,x-24*s,top+56*s,27*s,31*s);ell(c,x+24*s,top+56*s,27*s,31*s);
    /* eyes + spectacles */
    glowDot(c,x-24*s,top+52*s,26*s,p.accent,0.75);glowDot(c,x+24*s,top+52*s,26*s,p.accent,0.75);
    c.fillStyle='#1c0f04';circ(c,x-24*s,top+52*s,11*s);circ(c,x+24*s,top+52*s,11*s);
    c.fillStyle='#fff3d0';circ(c,x-28*s,top+48*s,3.6*s);circ(c,x+20*s,top+48*s,3.6*s);
    c.strokeStyle='#8a5a1e';c.lineWidth=5.4*s;
    c.beginPath();c.arc(x-24*s,top+52*s,21*s,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(x+24*s,top+52*s,21*s,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(x-3*s,top+50*s);c.lineTo(x+3*s,top+50*s);c.stroke();
    /* beak */
    c.fillStyle='#e09a2e';poly(c,[[x-11*s,top+72*s],[x+11*s,top+72*s],[x,top+92*s]]);
    /* ledger held open */
    c.fillStyle='#4a1408';poly(c,[[x-58*s,g-118*s],[x,g-104*s],[x,g-52*s],[x-58*s,g-66*s]]);
    poly(c,[[x+58*s,g-118*s],[x,g-104*s],[x,g-52*s],[x+58*s,g-66*s]]);
    c.fillStyle='#efe3c8';poly(c,[[x-52*s,g-112*s],[x-3*s,g-100*s],[x-3*s,g-58*s],[x-52*s,g-70*s]]);
    poly(c,[[x+52*s,g-112*s],[x+3*s,g-100*s],[x+3*s,g-58*s],[x+52*s,g-70*s]]);
    c.strokeStyle='#8a7a5a';c.lineWidth=2.4*s;
    for(var l=0;l<3;l++){c.beginPath();c.moveTo(x-46*s,g-(100-l*13)*s);c.lineTo(x-10*s,g-(92-l*13)*s);c.stroke();
      c.beginPath();c.moveTo(x+46*s,g-(100-l*13)*s);c.lineTo(x+10*s,g-(92-l*13)*s);c.stroke();}
    c.fillStyle='#b0413e';circ(c,x+30*s,g-96*s,7*s);
    /* talons */
    c.strokeStyle='#e09a2e';c.lineWidth=5*s;c.lineCap='round';
    [-30,30].forEach(function(dx){for(var k=-1;k<=1;k++){
      c.beginPath();c.moveTo(x+dx*s,g-16*s);c.lineTo(x+(dx+k*13)*s,g-2*s);c.stroke();}});
  },
  fox: function(c,x,g,h,p,t){
    var s=h/300, bob=Math.sin(t*2.3)*3, top=g-h+bob;
    /* great tail */
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    c.beginPath();c.moveTo(x+30*s,g-90*s);
    c.bezierCurveTo(x+150*s,g-150*s,x+150*s,g-30*s,x+74*s,g-8*s);
    c.bezierCurveTo(x+40*s,g-40*s,x+24*s,g-60*s,x+30*s,g-90*s);c.fill();
    c.fillStyle=p.light;
    c.beginPath();c.moveTo(x+118*s,g-66*s);
    c.bezierCurveTo(x+150*s,g-44*s,x+118*s,g-10*s,x+74*s,g-8*s);
    c.bezierCurveTo(x+96*s,g-34*s,x+104*s,g-50*s,x+118*s,g-66*s);c.fill();
    /* legs + coat body */
    limb(c,x-20*s,g-64*s,x-26*s,g-8*s,21*s,p.dark);
    limb(c,x+22*s,g-64*s,x+30*s,g-8*s,21*s,p.dark);
    c.fillStyle='#1c1208';ell(c,x-30*s,g-6*s,17*s,8*s);ell(c,x+34*s,g-6*s,17*s,8*s);
    c.fillStyle=grad(c,0,top,g,[[0,'#2e4a3a'],[1,'#12261c']]);
    poly(c,[[x-46*s,top+96*s],[x+46*s,top+96*s],[x+58*s,g-44*s],[x+22*s,g-74*s],[x-22*s,g-74*s],[x-58*s,g-44*s]]);
    c.fillStyle=p.light;poly(c,[[x-19*s,top+100*s],[x+19*s,top+100*s],[x+11*s,g-92*s],[x-11*s,g-92*s]]);
    c.fillStyle='#c9963f';c.fillRect(x-42*s,g-100*s,84*s,9*s);
    /* fur shading strokes */
    c.strokeStyle=p.dark;c.lineWidth=3*s;c.globalAlpha=0.7;
    for(var i=0;i<5;i++){c.beginPath();c.moveTo(x-36*s,top+(120+i*22)*s);
      c.quadraticCurveTo(x-20*s,top+(132+i*22)*s,x-30*s,top+(146+i*22)*s);c.stroke();}
    c.globalAlpha=1;
    /* arm + coin purse */
    limb(c,x+40*s,top+120*s,x+84*s,top+168*s,16*s,'#1e3a2c');
    c.fillStyle=p.body;circ(c,x+88*s,top+172*s,12*s);
    c.fillStyle='#8a5a1e';ell(c,x+92*s,top+206*s,24*s,28*s);
    c.fillStyle='#c9963f';c.fillRect(x+78*s,top+178*s,28*s,9*s);
    c.fillStyle='#ffd98a';circ(c,x+92*s,top+206*s,9*s);
    c.fillStyle='#8a5a1e';c.font='bold '+Math.round(13*s)+'px Georgia';
    c.textAlign='center';c.fillText('G',x+92*s,top+211*s);
    limb(c,x-40*s,top+120*s,x-78*s,top+158*s,16*s,'#1e3a2c');
    c.fillStyle='#efe3c8';c.save();c.translate(x-86*s,top+150*s);c.rotate(-0.4);
    c.fillRect(-13*s,-20*s,26*s,38*s);c.strokeStyle='#c9963f';c.lineWidth=2.4*s;
    c.strokeRect(-13*s,-20*s,26*s,38*s);c.fillStyle='#b0413e';circ(c,0,-6*s,5.5*s);c.restore();
    /* head: ears, snout, sly eyes */
    c.fillStyle=p.body;
    poly(c,[[x-40*s,top+34*s],[x-52*s,top-30*s],[x-12*s,top+8*s]]);
    poly(c,[[x+40*s,top+34*s],[x+52*s,top-30*s],[x+12*s,top+8*s]]);
    c.fillStyle=p.dark;
    poly(c,[[x-38*s,top+22*s],[x-44*s,top-14*s],[x-20*s,top+8*s]]);
    poly(c,[[x+38*s,top+22*s],[x+44*s,top-14*s],[x+20*s,top+8*s]]);
    ell(c,x,top+52*s,52*s,44*s);
    c.fillStyle=p.light;
    poly(c,[[x-34*s,top+62*s],[x+34*s,top+62*s],[x+15*s,top+108*s],[x-15*s,top+108*s]]);
    ell(c,x-40*s,top+78*s,18*s,22*s);ell(c,x+40*s,top+78*s,18*s,22*s);
    c.strokeStyle=p.dark;c.lineWidth=3*s;c.globalAlpha=0.55;
    for(var fi=0;fi<3;fi++){c.beginPath();c.moveTo(x-46*s,top+(58+fi*14)*s);
      c.quadraticCurveTo(x-30*s,top+(66+fi*14)*s,x-40*s,top+(78+fi*14)*s);c.stroke();
      c.beginPath();c.moveTo(x+46*s,top+(58+fi*14)*s);
      c.quadraticCurveTo(x+30*s,top+(66+fi*14)*s,x+40*s,top+(78+fi*14)*s);c.stroke();}
    c.globalAlpha=1;
    c.fillStyle='#1c0f04';ell(c,x,top+96*s,9*s,7*s);
    c.strokeStyle='#1c0f04';c.lineWidth=3.4*s;c.lineCap='round';
    c.beginPath();c.moveTo(x,top+102*s);c.quadraticCurveTo(x+14*s,top+110*s,x+24*s,top+102*s);c.stroke();
    glowDot(c,x-20*s,top+50*s,18*s,p.accent,0.7);glowDot(c,x+20*s,top+50*s,18*s,p.accent,0.7);
    c.fillStyle='#1c0f04';ell(c,x-20*s,top+50*s,6*s,8*s);ell(c,x+20*s,top+50*s,6*s,8*s);
    c.strokeStyle=p.dark;c.lineWidth=5*s;
    c.beginPath();c.moveTo(x-32*s,top+38*s);c.lineTo(x-9*s,top+44*s);c.stroke();
    c.beginPath();c.moveTo(x+32*s,top+38*s);c.lineTo(x+9*s,top+44*s);c.stroke();
    /* scarf */
    c.fillStyle='#b0413e';poly(c,[[x-34*s,top+96*s],[x+34*s,top+96*s],[x+26*s,top+116*s],[x-26*s,top+116*s]]);
  },
  wraith: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.4)*8;
    glowDot(c,x,top+130*s,150*s,p.accent,0.28);
    c.fillStyle=grad(c,0,top,g,[[0,p.light],[0.5,p.body],[1,'rgba(58,90,107,0.15)']]);
    c.beginPath();c.moveTo(x-56*s,g-30*s);
    c.bezierCurveTo(x-76*s,top+120*s,x-52*s,top+30*s,x,top+16*s);
    c.bezierCurveTo(x+52*s,top+30*s,x+76*s,top+120*s,x+56*s,g-30*s);
    for(var i=0;i<5;i++){var wx=x+56*s-(i+0.5)*22.4*s;
      c.quadraticCurveTo(wx,g-2*s+((i%2)*14-7)*s,wx-11*s,g-30*s);}
    c.closePath();c.fill();
    c.fillStyle='rgba(10,26,34,0.85)';ell(c,x-20*s,top+78*s,10*s,16*s);ell(c,x+20*s,top+78*s,10*s,16*s);
    ell(c,x,top+118*s,12*s,18*s);
    glowDot(c,x-20*s,top+78*s,20*s,p.accent,0.8);glowDot(c,x+20*s,top+78*s,20*s,p.accent,0.8);
    /* arms + candle */
    limb(c,x-48*s,top+140*s,x-88*s,top+196*s,15*s,p.body);
    limb(c,x+48*s,top+140*s,x+86*s,top+190*s,15*s,p.body);
    glowDot(c,x+92*s,top+158*s,66*s,'#ffb042',0.65);
    c.fillStyle='#e8dcc0';c.fillRect(x+84*s,top+164*s,16*s,34*s);
    c.fillStyle='#ffb042';ell(c,x+92*s,top+152*s+Math.sin(t*9)*2*s,6*s,12*s);
    c.fillStyle='#fff3d0';ell(c,x+92*s,top+156*s,3*s,6*s);
    c.strokeStyle='rgba(255,255,255,0.35)';c.lineWidth=3*s;
    for(var w=0;w<3;w++){c.beginPath();c.moveTo(x+(-30+w*30)*s,top+150*s);
      c.quadraticCurveTo(x+(-38+w*30)*s,top+220*s,x+(-26+w*28)*s,g-60*s);c.stroke();}
  },
  imp: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*3)*5;
    c.fillStyle=p.dark;
    poly(c,[[x-30*s,top+110*s],[x-104*s,top+52*s],[x-92*s,top+128*s],[x-118*s,top+150*s],[x-40*s,top+168*s]]);
    poly(c,[[x+30*s,top+110*s],[x+104*s,top+52*s],[x+92*s,top+128*s],[x+118*s,top+150*s],[x+40*s,top+168*s]]);
    limb(c,x-16*s,g-70*s,x-30*s,g-6*s,16*s,p.dark);
    limb(c,x+16*s,g-70*s,x+32*s,g-6*s,16*s,p.dark);
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    ell(c,x,top+168*s,48*s,76*s);
    c.fillStyle=p.light;c.globalAlpha=0.55;ell(c,x,top+196*s,28*s,44*s);c.globalAlpha=1;
    limb(c,x-40*s,top+140*s,x-84*s,top+196*s,14*s,p.body);
    limb(c,x+40*s,top+140*s,x+82*s,top+182*s,14*s,p.body);
    /* quill dagger */
    c.save();c.translate(x+88*s,top+176*s);c.rotate(0.7);
    c.fillStyle='#e8f4f8';poly(c,[[0,-58*s],[13*s,0],[0,26*s],[-13*s,0]]);
    c.strokeStyle='#8fb8c9';c.lineWidth=2.4*s;
    c.beginPath();c.moveTo(0,-54*s);c.lineTo(0,24*s);c.stroke();c.restore();
    /* head, horns, grin */
    c.fillStyle=p.body;circ(c,x,top+66*s,46*s);
    poly(c,[[x-34*s,top+36*s],[x-58*s,top-18*s],[x-12*s,top+22*s]]);
    poly(c,[[x+34*s,top+36*s],[x+58*s,top-18*s],[x+12*s,top+22*s]]);
    poly(c,[[x-44*s,top+62*s],[x-78*s,top+48*s],[x-46*s,top+88*s]]);
    poly(c,[[x+44*s,top+62*s],[x+78*s,top+48*s],[x+46*s,top+88*s]]);
    glowDot(c,x-17*s,top+62*s,20*s,p.accent,0.85);glowDot(c,x+17*s,top+62*s,20*s,p.accent,0.85);
    c.fillStyle='#ffe9b8';ell(c,x-17*s,top+62*s,7*s,9*s);ell(c,x+17*s,top+62*s,7*s,9*s);
    c.fillStyle='#12081c';circ(c,x-17*s,top+64*s,3*s);circ(c,x+17*s,top+64*s,3*s);
    c.fillStyle='#fff';poly(c,[[x-24*s,top+92*s],[x+24*s,top+92*s],[x+16*s,top+108*s],[x-16*s,top+108*s]]);
    c.fillStyle=p.dark;
    for(var i=0;i<4;i++)poly(c,[[x+(-18+i*12)*s,top+92*s],[x+(-12+i*12)*s,top+92*s],[x+(-15+i*12)*s,top+104*s]]);
  },
  moth: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*2)*6, flap=Math.sin(t*6)*10*s;
    [-1,1].forEach(function(d){
      c.fillStyle=grad(c,0,top,g,[[0,p.light],[1,p.dark]]);
      c.beginPath();c.moveTo(x,top+120*s);
      c.bezierCurveTo(x+d*150*s,top+30*s-flap,x+d*168*s,top+150*s,x+d*60*s,top+196*s);
      c.bezierCurveTo(x+d*130*s,top+230*s,x+d*110*s,g-30*s,x+d*26*s,g-70*s);
      c.closePath();c.fill();
      c.fillStyle=p.accent;c.globalAlpha=0.8;
      circ(c,x+d*104*s,top+118*s-flap*0.4,17*s);circ(c,x+d*76*s,top+216*s,12*s);
      c.fillStyle=p.dark;circ(c,x+d*104*s,top+118*s-flap*0.4,8*s);c.globalAlpha=1;
      c.strokeStyle=p.dark;c.lineWidth=3*s;
      c.beginPath();c.moveTo(x+d*10*s,top+130*s);c.lineTo(x+d*130*s,top+80*s-flap*0.5);c.stroke();
    });
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    ell(c,x,top+176*s,34*s,92*s);
    c.strokeStyle=p.dark;c.lineWidth=4*s;
    for(var i=0;i<5;i++){c.beginPath();c.arc(x,top+(140+i*28)*s,30*s,0.25,Math.PI-0.25);c.stroke();}
    circ(c,x,top+72*s,36*s);
    curve(c,[[x-12*s,top+44*s],[x-44*s,top+2*s],[x-70*s,top+16*s]],5*s,p.dark);
    curve(c,[[x+12*s,top+44*s],[x+44*s,top+2*s],[x+70*s,top+16*s]],5*s,p.dark);
    glowDot(c,x-15*s,top+70*s,20*s,p.accent,0.8);glowDot(c,x+15*s,top+70*s,20*s,p.accent,0.8);
    c.fillStyle='#1c1408';circ(c,x-15*s,top+70*s,9*s);circ(c,x+15*s,top+70*s,9*s);
    limb(c,x-24*s,top+170*s,x-64*s,g-40*s,9*s,p.dark);
    limb(c,x+24*s,top+170*s,x+64*s,g-40*s,9*s,p.dark);
  },
  scribe: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.8)*3;
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    poly(c,[[x-34*s,top+92*s],[x+34*s,top+92*s],[x+58*s,g-4*s],[x+22*s,g-18*s],[x,g-4*s],
            [x-24*s,g-18*s],[x-58*s,g-4*s]]);
    c.strokeStyle='rgba(0,0,0,0.4)';c.lineWidth=4*s;
    [-26,0,26].forEach(function(dx){c.beginPath();c.moveTo(x+dx*0.5*s,top+130*s);
      c.lineTo(x+dx*s,g-24*s);c.stroke();});
    c.fillStyle=p.accent;c.fillRect(x-36*s,top+158*s,72*s,8*s);
    /* scroll in one hand, quill in other */
    limb(c,x-30*s,top+116*s,x-72*s,top+160*s,15*s,p.dark);
    c.fillStyle='#efe3c8';c.fillRect(x-96*s,top+138*s,44*s,58*s);
    c.fillStyle='#d8c9a0';ell(c,x-96*s,top+167*s,7*s,29*s);ell(c,x-52*s,top+167*s,7*s,29*s);
    c.strokeStyle='#8a7a5a';c.lineWidth=2.4*s;
    for(var l=0;l<4;l++){c.beginPath();c.moveTo(x-90*s,top+(150+l*12)*s);
      c.lineTo(x-60*s,top+(150+l*12)*s);c.stroke();}
    limb(c,x+30*s,top+116*s,x+74*s,top+148*s,15*s,p.dark);
    c.save();c.translate(x+82*s,top+140*s);c.rotate(0.55);
    c.fillStyle='#fff';poly(c,[[0,-64*s],[15*s,-6*s],[2*s,22*s],[-11*s,-8*s]]);
    c.strokeStyle='#b8c9d8';c.lineWidth=2.4*s;
    c.beginPath();c.moveTo(0,-60*s);c.lineTo(1*s,20*s);c.stroke();c.restore();
    /* head: hood or pale face */
    c.fillStyle=p.dark;circ(c,x,top+54*s,42*s);
    c.fillStyle='#e0d4bc';ell(c,x,top+60*s,28*s,32*s);
    glowDot(c,x-11*s,top+56*s,15*s,p.accent,0.8);glowDot(c,x+11*s,top+56*s,15*s,p.accent,0.8);
    c.fillStyle='#1c1408';circ(c,x-11*s,top+56*s,4.4*s);circ(c,x+11*s,top+56*s,4.4*s);
    c.strokeStyle='#8a6a4a';c.lineWidth=3*s;
    c.beginPath();c.arc(x,top+76*s,10*s,0.15,Math.PI-0.15);c.stroke();
    c.fillStyle=p.body;poly(c,[[x-42*s,top+40*s],[x,top-8*s],[x+42*s,top+40*s],[x+30*s,top+22*s],[x-30*s,top+22*s]]);
  },
  golem: function(c,x,g,h,p,t){
    var s=h/300, top=g-h;
    limb(c,x-34*s,g-96*s,x-40*s,g-8*s,34*s,p.dark);
    limb(c,x+34*s,g-96*s,x+42*s,g-8*s,34*s,p.dark);
    c.fillStyle=p.dark;ell(c,x-44*s,g-6*s,26*s,11*s);ell(c,x+46*s,g-6*s,26*s,11*s);
    /* slab torso */
    c.fillStyle=grad(c,0,top,g,[[0,p.light],[0.4,p.body],[1,p.dark]]);
    poly(c,[[x-78*s,top+78*s],[x+78*s,top+78*s],[x+64*s,g-84*s],[x-64*s,g-84*s]]);
    c.strokeStyle='rgba(0,0,0,0.55)';c.lineWidth=4*s;
    c.beginPath();c.moveTo(x-78*s,top+150*s);c.lineTo(x+76*s,top+140*s);c.stroke();
    c.beginPath();c.moveTo(x-10*s,top+78*s);c.lineTo(x-18*s,g-84*s);c.stroke();
    /* glowing runes + cracks */
    glowDot(c,x+24*s,top+120*s,44*s,p.accent,0.55);
    c.strokeStyle=p.accent;c.lineWidth=4*s;c.lineCap='round';
    c.beginPath();c.arc(x+24*s,top+120*s,20*s,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(x+24*s,top+100*s);c.lineTo(x+24*s,top+140*s);
    c.moveTo(x+8*s,top+112*s);c.lineTo(x+40*s,top+128*s);c.stroke();
    c.strokeStyle='rgba(127,230,196,0.7)';c.lineWidth=2.6*s;
    curve(c,[[x-60*s,top+90*s],[x-44*s,top+130*s],[x-56*s,top+168*s]],2.6*s,'rgba(127,230,196,0.7)');
    curve(c,[[x+58*s,top+170*s],[x+42*s,top+204*s],[x+54*s,g-100*s]],2.6*s,'rgba(127,230,196,0.7)');
    /* massive arms */
    limb(c,x-74*s,top+96*s,x-112*s,top+210*s,38*s,p.body);
    limb(c,x+74*s,top+96*s,x+114*s,top+196*s,38*s,p.body);
    c.fillStyle=p.dark;circ(c,x-114*s,top+226*s,30*s);circ(c,x+116*s,top+212*s,30*s);
    c.strokeStyle='rgba(0,0,0,0.5)';c.lineWidth=3.4*s;
    [-16,0,16].forEach(function(dx){
      c.beginPath();c.moveTo(x+(-114+dx)*s,top+204*s);c.lineTo(x+(-114+dx)*s,top+240*s);c.stroke();
      c.beginPath();c.moveTo(x+(116+dx)*s,top+190*s);c.lineTo(x+(116+dx)*s,top+226*s);c.stroke();});
    /* small head sunk between shoulders, book crown */
    c.fillStyle=p.body;c.fillRect(x-30*s,top+18*s,60*s,62*s);
    glowDot(c,x-13*s,top+48*s,17*s,p.accent,0.9);glowDot(c,x+13*s,top+48*s,17*s,p.accent,0.9);
    c.fillStyle='#c8ffe9';ell(c,x-13*s,top+48*s,6*s,4*s);ell(c,x+13*s,top+48*s,6*s,4*s);
    c.fillStyle='#0a0a16';c.fillRect(x-18*s,top+66*s,36*s,6*s);
    c.fillStyle='#7a2a1e';c.fillRect(x-34*s,top-2*s,68*s,16*s);
    c.fillStyle='#efe3c8';c.fillRect(x-30*s,top+2*s,60*s,4*s);
    c.fillStyle='#1e4a44';c.fillRect(x-26*s,top-18*s,52*s,15*s);
  },
  knight: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.6)*2;
    limb(c,x-20*s,g-110*s,x-26*s,g-8*s,22*s,p.dark);
    limb(c,x+20*s,g-110*s,x+28*s,g-8*s,22*s,p.dark);
    c.fillStyle='#141a22';ell(c,x-30*s,g-6*s,19*s,9*s);ell(c,x+32*s,g-6*s,19*s,9*s);
    /* cape */
    c.fillStyle='#5a1420';
    poly(c,[[x-44*s,top+84*s],[x-86*s,g-16*s],[x-40*s,g-30*s],[x-26*s,top+130*s]]);
    /* cuirass */
    c.fillStyle=grad(c,0,top,g,[[0,p.light],[0.5,p.body],[1,p.dark]]);
    poly(c,[[x-46*s,top+84*s],[x+46*s,top+84*s],[x+36*s,g-104*s],[x-36*s,g-104*s]]);
    c.strokeStyle='rgba(0,0,0,0.45)';c.lineWidth=3.4*s;
    c.beginPath();c.moveTo(x,top+88*s);c.lineTo(x,g-108*s);c.stroke();
    [120,152,184].forEach(function(dy){c.beginPath();
      c.arc(x,top+dy*s,40*s,0.2,Math.PI-0.2);c.stroke();});
    glowDot(c,x,top+128*s,30*s,p.accent,0.6);
    c.fillStyle=p.accent;circ(c,x,top+128*s,10*s);
    c.fillStyle='#c9963f';c.fillRect(x-38*s,g-116*s,76*s,10*s);
    /* pauldrons */
    c.fillStyle=p.body;ell(c,x-52*s,top+92*s,30*s,24*s);ell(c,x+52*s,top+92*s,30*s,24*s);
    c.strokeStyle=p.light;c.lineWidth=3*s;
    c.beginPath();c.arc(x-52*s,top+92*s,24*s,Math.PI,Math.PI*2);c.stroke();
    c.beginPath();c.arc(x+52*s,top+92*s,24*s,Math.PI,Math.PI*2);c.stroke();
    /* shield with seal */
    limb(c,x-52*s,top+104*s,x-84*s,top+158*s,18*s,p.dark);
    c.fillStyle=grad(c,0,top+120*s,top+250*s,[[0,'#6b7a8f'],[1,'#2c3644']]);
    poly(c,[[x-122*s,top+122*s],[x-52*s,top+122*s],[x-52*s,top+196*s],[x-87*s,top+248*s],[x-122*s,top+196*s]]);
    c.strokeStyle='#c9963f';c.lineWidth=4*s;
    c.beginPath();c.moveTo(x-122*s,top+122*s);c.lineTo(x-52*s,top+122*s);
    c.lineTo(x-52*s,top+196*s);c.lineTo(x-87*s,top+248*s);c.lineTo(x-122*s,top+196*s);
    c.closePath();c.stroke();
    c.fillStyle='#b0413e';circ(c,x-87*s,top+168*s,17*s);
    c.fillStyle='#ffe9b8';c.font='bold '+Math.round(19*s)+'px Georgia';c.textAlign='center';
    c.fillText('§',x-87*s,top+175*s);
    /* sword arm raised */
    limb(c,x+52*s,top+104*s,x+92*s,top+66*s,18*s,p.dark);
    c.save();c.translate(x+96*s,top+60*s);c.rotate(0.5);
    c.fillStyle='#d8e4f0';poly(c,[[0,-118*s],[8*s,-16*s],[-8*s,-16*s]]);
    c.fillStyle='#8fb8d8';poly(c,[[0,-118*s],[8*s,-16*s],[0,-16*s]]);
    c.fillStyle='#c9963f';c.fillRect(-24*s,-18*s,48*s,9*s);
    c.fillStyle='#3a2410';c.fillRect(-5*s,-9*s,10*s,26*s);
    c.fillStyle=p.accent;circ(c,0,22*s,8*s);c.restore();
    /* helm + plume + visor glow */
    c.fillStyle=grad(c,0,top,top+90*s,[[0,p.light],[1,p.body]]);
    c.beginPath();c.arc(x,top+52*s,38*s,Math.PI,0);c.lineTo(x+34*s,top+92*s);
    c.lineTo(x-34*s,top+92*s);c.closePath();c.fill();
    c.fillStyle='#b0413e';
    c.beginPath();c.moveTo(x-6*s,top+16*s);
    c.bezierCurveTo(x-58*s,top-16*s,x-84*s,top+34*s,x-64*s,top+86*s);
    c.bezierCurveTo(x-44*s,top+40*s,x-26*s,top+30*s,x+2*s,top+26*s);c.closePath();c.fill();
    c.fillStyle='#0a0f16';c.fillRect(x-26*s,top+52*s,52*s,11*s);
    glowDot(c,x,top+57*s,30*s,p.accent,0.85);
    c.fillStyle='#ffe9b8';c.fillRect(x-20*s,top+55*s,40*s,5*s);
    c.strokeStyle='rgba(0,0,0,0.5)';c.lineWidth=3*s;
    [-16,-6,6,16].forEach(function(dx){c.beginPath();
      c.moveTo(x+dx*s,top+68*s);c.lineTo(x+dx*s,top+88*s);c.stroke();});
  },
  serpent: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.9)*4;
    /* coils */
    [[0,g-34*s,104*s,40*s],[0,g-84*s,82*s,36*s],[6*s,g-128*s,60*s,32*s]].forEach(function(co,i){
      c.fillStyle=grad(c,0,co[1]-co[3],co[1]+co[3],[[0,p.light],[0.45,p.body],[1,p.dark]]);
      ell(c,x+co[0],co[1],co[2],co[3]);
      c.strokeStyle='rgba(0,0,0,0.4)';c.lineWidth=3.4*s;
      for(var k=-3;k<=3;k++){c.beginPath();
        c.arc(x+co[0]+k*co[2]*0.26,co[1]-co[3]*0.25,co[3]*0.52,0.3,Math.PI-0.3);c.stroke();}
      c.fillStyle=p.accent;c.globalAlpha=0.85;
      circ(c,x+co[0]-co[2]*0.55,co[1]-6*s,7*s);circ(c,x+co[0]+co[2]*0.5,co[1]+4*s,6*s);
      c.globalAlpha=1;
    });
    /* rising neck + head */
    curve(c,[[x+6*s,g-140*s],[x-16*s,top+150*s],[x+8*s,top+84*s]],44*s,p.body);
    curve(c,[[x+22*s,g-140*s],[x+2*s,top+150*s],[x+24*s,top+88*s]],16*s,p.light);
    c.fillStyle=p.body;ell(c,x+16*s,top+56*s,44*s,34*s);
    c.fillStyle=p.light;ell(c,x+30*s,top+72*s,30*s,18*s);
    poly(c,[[x-16*s,top+34*s],[x-34*s,top-4*s],[x+2*s,top+26*s]]);
    poly(c,[[x+20*s,top+28*s],[x+18*s,top-14*s],[x+40*s,top+22*s]]);
    glowDot(c,x+2*s,top+48*s,20*s,p.accent,0.9);
    c.fillStyle='#ffe9b8';ell(c,x+2*s,top+48*s,7*s,10*s);
    c.fillStyle='#12081c';ell(c,x+2*s,top+48*s,2.6*s,8*s);
    c.fillStyle='#fff';
    poly(c,[[x+38*s,top+76*s],[x+48*s,top+76*s],[x+43*s,top+96*s]]);
    poly(c,[[x+20*s,top+80*s],[x+28*s,top+80*s],[x+24*s,top+96*s]]);
    curve(c,[[x+52*s,top+70*s],[x+82*s,top+66*s],[x+96*s,top+50*s]],4.4*s,'#e06a4e');
    curve(c,[[x+82*s,top+66*s],[x+96*s,top+80*s]],4*s,'#e06a4e');
    /* coin hoard at base */
    c.fillStyle='#ffd98a';
    [[-88,-12],[-64,-6],[84,-10],[104,-16],[60,-4]].forEach(function(o){
      ell(c,x+o[0]*s,g+o[1]*s,15*s,6*s);});
  },
  mirror: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.5)*4;
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    poly(c,[[x-30*s,top+150*s],[x+30*s,top+150*s],[x+56*s,g-4*s],[x-56*s,g-4*s]]);
    limb(c,x-34*s,top+170*s,x-80*s,top+224*s,14*s,p.dark);
    limb(c,x+34*s,top+170*s,x+80*s,top+224*s,14*s,p.dark);
    /* great oval mirror */
    glowDot(c,x,top+86*s,120*s,p.accent,0.35);
    c.fillStyle='#c9963f';ell(c,x,top+86*s,66*s,88*s);
    c.fillStyle=grad(c,0,top,top+180*s,[[0,'#cfe8f8'],[0.5,'#6a9ab8'],[1,'#2c4a63']]);
    ell(c,x,top+86*s,56*s,78*s);
    /* reflected face, slightly wrong */
    c.fillStyle='rgba(240,248,255,0.92)';ell(c,x,top+82*s,30*s,38*s);
    c.fillStyle='#1c2a3a';ell(c,x-12*s,top+74*s,5*s,9*s);ell(c,x+12*s,top+74*s,5*s,9*s);
    c.strokeStyle='#1c2a3a';c.lineWidth=3.4*s;
    c.beginPath();c.arc(x,top+104*s,13*s,Math.PI*1.12,Math.PI*1.88);c.stroke();
    /* crack */
    c.strokeStyle='rgba(255,255,255,0.85)';c.lineWidth=2.4*s;
    curve(c,[[x+30*s,top+30*s],[x+12*s,top+66*s],[x+26*s,top+104*s],[x+8*s,top+140*s]],2.4*s,'rgba(255,255,255,0.85)');
    curve(c,[[x+12*s,top+66*s],[x-22*s,top+84*s]],2*s,'rgba(255,255,255,0.7)');
    /* sheen */
    c.save();c.globalAlpha=0.35;c.fillStyle='#fff';
    poly(c,[[x-44*s,top+130*s],[x-6*s,top+22*s],[x+16*s,top+22*s],[x-20*s,top+130*s]]);c.restore();
    c.fillStyle=p.accent;circ(c,x,top-8*s,10*s);circ(c,x-58*s,top+86*s,8*s);circ(c,x+58*s,top+86*s,8*s);
  },
  hound: function(c,x,g,h,p,t){
    var s=h/300, top=g-h*0.72, run=Math.sin(t*5)*4*s;
    /* legs */
    limb(c,x-64*s,g-96*s,x-78*s,g-8*s+run,17*s,p.dark);
    limb(c,x-34*s,g-96*s,x-24*s,g-8*s-run,17*s,p.dark);
    limb(c,x+52*s,g-96*s,x+66*s,g-8*s-run,17*s,p.dark);
    limb(c,x+80*s,g-96*s,x+72*s,g-8*s+run,17*s,p.dark);
    /* body barrel with plates */
    c.fillStyle=grad(c,0,top,g,[[0,p.light],[0.5,p.body],[1,p.dark]]);
    ell(c,x,top+86*s,104*s,58*s);
    c.strokeStyle='rgba(0,0,0,0.5)';c.lineWidth=3.6*s;
    [-56,-18,22,60].forEach(function(dx){c.beginPath();
      c.arc(x+dx*s,top+86*s,52*s,-1.1,1.1);c.stroke();});
    /* exposed gears */
    function gear(gx,gy,r){
      c.fillStyle='#c9963f';
      for(var i=0;i<8;i++){var a=i*Math.PI/4+t*1.4;
        c.save();c.translate(gx,gy);c.rotate(a);c.fillRect(-4*s,-r-7*s,8*s,12*s);c.restore();}
      circ(c,gx,gy,r);c.fillStyle=p.dark;circ(c,gx,gy,r*0.42);
      c.fillStyle='#ffe9b8';circ(c,gx,gy,r*0.16);
    }
    gear(x-6*s,top+82*s,26*s);gear(x+44*s,top+104*s,17*s);
    /* wind-up key */
    c.strokeStyle='#c9963f';c.lineWidth=6*s;c.lineCap='round';
    c.beginPath();c.moveTo(x-30*s,top+34*s);c.lineTo(x-30*s,top-6*s);c.stroke();
    c.beginPath();c.arc(x-46*s,top-14*s,15*s,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(x-14*s,top-14*s,15*s,0,Math.PI*2);c.stroke();
    /* tail */
    curve(c,[[x-100*s,top+66*s],[x-142*s,top+34*s],[x-138*s,top-8*s]],13*s,p.body);
    /* head: snout, ears, jaw teeth */
    c.fillStyle=p.body;ell(c,x+108*s,top+52*s,46*s,38*s);
    poly(c,[[x+82*s,top+28*s],[x+70*s,top-22*s],[x+106*s,top+14*s]]);
    poly(c,[[x+122*s,top+22*s],[x+128*s,top-28*s],[x+146*s,top+16*s]]);
    c.fillStyle=p.light;poly(c,[[x+128*s,top+52*s],[x+184*s,top+66*s],[x+182*s,top+88*s],[x+126*s,top+88*s]]);
    c.fillStyle='#1c1208';ell(c,x+180*s,top+70*s,11*s,9*s);
    c.fillStyle='#fff';
    for(var i=0;i<4;i++)poly(c,[[x+(136+i*13)*s,top+88*s],[x+(146+i*13)*s,top+88*s],[x+(141+i*13)*s,top+104*s]]);
    glowDot(c,x+112*s,top+44*s,22*s,p.accent,0.9);
    c.fillStyle='#ffe9b8';circ(c,x+112*s,top+44*s,8*s);
    c.fillStyle='#1c1208';circ(c,x+114*s,top+44*s,3.4*s);
    /* collar */
    c.fillStyle='#b0413e';c.fillRect(x+66*s,top+62*s,20*s,52*s);
    c.fillStyle='#ffd98a';circ(c,x+76*s,top+118*s,8*s);
  },
  jester: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.abs(Math.sin(t*2.6))*7;
    /* motley legs, curled shoes */
    limb(c,x-16*s,g-110*s,x-38*s,g-16*s,19*s,'#47122a');
    limb(c,x+16*s,g-110*s,x+40*s,g-16*s,19*s,p.body);
    c.fillStyle=p.accent;
    poly(c,[[x-52*s,g-18*s],[x-24*s,g-18*s],[x-58*s,g-38*s]]);
    poly(c,[[x+26*s,g-18*s],[x+54*s,g-18*s],[x+62*s,g-40*s]]);
    circ(c,x-58*s,g-40*s,7*s);circ(c,x+62*s,g-42*s,7*s);
    /* split tunic */
    c.fillStyle=p.body;poly(c,[[x-42*s,top+96*s],[x,top+96*s],[x,g-104*s],[x-40*s,g-104*s]]);
    c.fillStyle='#2e6b4a';poly(c,[[x,top+96*s],[x+42*s,top+96*s],[x+40*s,g-104*s],[x,g-104*s]]);
    c.fillStyle=p.accent;circ(c,x,top+128*s,8*s);circ(c,x,top+158*s,8*s);
    c.fillStyle='#efe3c8';
    for(var i=0;i<7;i++){var a=i/7*Math.PI*2;
      ell(c,x+Math.cos(a)*30*s,top+92*s+Math.sin(a)*12*s,13*s,9*s);}
    /* juggling YOUR cards */
    limb(c,x-38*s,top+118*s,x-84*s,top+86*s,15*s,'#47122a');
    limb(c,x+38*s,top+118*s,x+84*s,top+86*s,15*s,p.body);
    for(var j=0;j<3;j++){
      var ja=t*2.4+j*2.09, jx=x+Math.cos(ja)*86*s, jy=top+34*s+Math.sin(ja)*30*s;
      c.save();c.translate(jx,jy);c.rotate(ja);
      glowDot(c,0,0,30*s,'#e06a4e',0.4);
      c.fillStyle='#efe3c8';c.fillRect(-14*s,-21*s,28*s,42*s);
      c.strokeStyle='#b0413e';c.lineWidth=2.6*s;c.strokeRect(-14*s,-21*s,28*s,42*s);
      c.fillStyle='#b0413e';circ(c,0,-5*s,6*s);c.restore();
    }
    /* face + belled hat */
    c.fillStyle='#f0e2cc';circ(c,x,top+56*s,38*s);
    c.fillStyle=p.body;ell(c,x-15*s,top+50*s,8*s,11*s);
    c.fillStyle='#2e6b4a';ell(c,x+15*s,top+50*s,8*s,11*s);
    c.fillStyle='#1c1208';circ(c,x-15*s,top+52*s,3.4*s);circ(c,x+15*s,top+52*s,3.4*s);
    c.strokeStyle='#8a1e2e';c.lineWidth=4.4*s;c.lineCap='round';
    c.beginPath();c.arc(x,top+64*s,19*s,0.15,Math.PI-0.15);c.stroke();
    c.fillStyle='#e06a4e';circ(c,x,top+62*s,7*s);
    [[-44,p.body],[0,'#2e6b4a'],[44,p.body]].forEach(function(hp){
      c.fillStyle=hp[1];
      c.beginPath();c.moveTo(x+(hp[0]-18)*s,top+30*s);
      c.quadraticCurveTo(x+hp[0]*1.5*s,top-34*s,x+hp[0]*1.7*s,top-6*s);
      c.quadraticCurveTo(x+(hp[0]+16)*s,top+12*s,x+(hp[0]+18)*s,top+30*s);
      c.closePath();c.fill();
      c.fillStyle=p.accent;circ(c,x+hp[0]*1.7*s,top-4*s,9*s);
    });
  },
  abbess: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.5)*3;
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    poly(c,[[x-36*s,top+96*s],[x+36*s,top+96*s],[x+64*s,g-4*s],[x+24*s,g-18*s],[x,g-4*s],
            [x-26*s,g-18*s],[x-64*s,g-4*s]]);
    c.strokeStyle='rgba(0,0,0,0.45)';c.lineWidth=4*s;
    [-30,0,30].forEach(function(dx){c.beginPath();c.moveTo(x+dx*0.5*s,top+140*s);
      c.lineTo(x+dx*s,g-26*s);c.stroke();});
    /* ash-grey veil */
    c.fillStyle=grad(c,0,top,top+190*s,[[0,'#d8ccc0'],[1,'rgba(150,135,120,0.25)']]);
    poly(c,[[x,top-10*s],[x-52*s,top+40*s],[x-58*s,top+196*s],[x-30*s,top+150*s],
            [x-32*s,top+60*s],[x+32*s,top+60*s],[x+30*s,top+150*s],[x+58*s,top+196*s],[x+52*s,top+40*s]]);
    c.fillStyle='#e8dcc8';ell(c,x,top+62*s,27*s,33*s);
    c.fillStyle='rgba(60,44,36,0.9)';ell(c,x-11*s,top+58*s,5*s,8*s);ell(c,x+11*s,top+58*s,5*s,8*s);
    c.strokeStyle='#8a6a5a';c.lineWidth=3*s;
    c.beginPath();c.moveTo(x-8*s,top+86*s);c.lineTo(x+8*s,top+86*s);c.stroke();
    c.fillStyle=p.accent;circ(c,x,top+22*s,7*s);
    /* censer on chains, swinging */
    limb(c,x+34*s,top+126*s,x+78*s,top+168*s,15*s,p.dark);
    var sw=Math.sin(t*1.8)*16*s, cxp=x+92*s+sw, cyp=top+226*s;
    c.strokeStyle='#8a7a5a';c.lineWidth=3*s;
    c.beginPath();c.moveTo(x+82*s,top+172*s);c.lineTo(cxp,cyp-26*s);c.stroke();
    glowDot(c,cxp,cyp,58*s,p.accent,0.55);
    c.fillStyle='#8a5a1e';ell(c,cxp,cyp,24*s,20*s);
    c.fillStyle='#c9963f';poly(c,[[cxp-24*s,cyp-8*s],[cxp+24*s,cyp-8*s],[cxp,cyp-34*s]]);
    c.fillStyle='#ffb042';circ(c,cxp-8*s,cyp+2*s,4*s);circ(c,cxp+7*s,cyp-3*s,4*s);
    /* prayer book */
    limb(c,x-34*s,top+126*s,x-70*s,top+170*s,15*s,p.dark);
    c.fillStyle='#2c221c';c.fillRect(x-98*s,top+150*s,42*s,54*s);
    c.strokeStyle='#c9963f';c.lineWidth=2.6*s;c.strokeRect(x-98*s,top+150*s,42*s,54*s);
    c.fillStyle=p.accent;c.fillRect(x-80*s,top+162*s,6*s,30*s);c.fillRect(x-89*s,top+171*s,24*s,6*s);
  },
  spider: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*2.2)*4;
    /* eight jointed legs */
    c.strokeStyle=p.dark;c.lineCap='round';
    [-1,1].forEach(function(d){
      for(var i=0;i<4;i++){
        var hipY=top+(150+i*30)*s, kneeX=x+d*(96+i*10)*s, kneeY=hipY-56*s+i*8*s;
        var footX=x+d*(128-i*8)*s, footY=g-4*s;
        c.lineWidth=11*s;c.beginPath();c.moveTo(x+d*36*s,hipY);
        c.lineTo(kneeX,kneeY);c.lineTo(footX,footY);c.stroke();
        c.fillStyle=p.body;circ(c,kneeX,kneeY,9*s);
      }
    });
    /* abdomen with index markings */
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
    ell(c,x,top+196*s,66*s,80*s);
    c.strokeStyle=p.light;c.lineWidth=3.4*s;c.globalAlpha=0.8;
    for(var r=0;r<4;r++){c.beginPath();
      c.arc(x,top+(150+r*34)*s,52*s-r*4*s,0.35,Math.PI-0.35);c.stroke();}
    c.globalAlpha=1;
    c.fillStyle=p.accent;c.font='bold '+Math.round(30*s)+'px Georgia';c.textAlign='center';
    c.fillText('§',x,top+216*s);
    /* head + many eyes + fangs */
    c.fillStyle=p.body;circ(c,x,top+96*s,44*s);
    [[-22,84],[-8,76],[8,76],[22,84],[-15,98],[15,98]].forEach(function(e){
      glowDot(c,x+e[0]*s,top+e[1]*s,15*s,p.accent,0.85);
      c.fillStyle='#ffe9b8';circ(c,x+e[0]*s,top+e[1]*s,5.4*s);
      c.fillStyle='#12081c';circ(c,x+e[0]*s,top+e[1]*s,2.4*s);
    });
    c.fillStyle='#efe8f8';
    poly(c,[[x-24*s,top+124*s],[x-8*s,top+124*s],[x-18*s,top+156*s]]);
    poly(c,[[x+8*s,top+124*s],[x+24*s,top+124*s],[x+18*s,top+156*s]]);
    glowDot(c,x-17*s,top+152*s,16*s,'#a8e65a',0.7);glowDot(c,x+17*s,top+152*s,16*s,'#a8e65a',0.7);
    /* bookmark ribbons */
    c.fillStyle='#b0413e';
    poly(c,[[x-52*s,top+150*s],[x-40*s,top+150*s],[x-44*s,top+216*s],[x-48*s,top+202*s],[x-52*s,top+216*s]]);
  },
  gargoyle: function(c,x,g,h,p,t){
    var s=h/300, top=g-h;
    /* bat wings */
    [-1,1].forEach(function(d){
      c.fillStyle=grad(c,0,top,g,[[0,p.body],[1,p.dark]]);
      c.beginPath();c.moveTo(x+d*36*s,top+110*s);
      c.bezierCurveTo(x+d*150*s,top+6*s,x+d*176*s,top+70*s,x+d*150*s,top+150*s);
      c.quadraticCurveTo(x+d*118*s,top+128*s,x+d*104*s,top+176*s);
      c.quadraticCurveTo(x+d*76*s,top+150*s,x+d*58*s,top+196*s);
      c.closePath();c.fill();
      c.strokeStyle=p.light;c.lineWidth=3*s;c.globalAlpha=0.6;
      c.beginPath();c.moveTo(x+d*40*s,top+116*s);c.lineTo(x+d*146*s,top+70*s);c.stroke();
      c.beginPath();c.moveTo(x+d*44*s,top+130*s);c.lineTo(x+d*112*s,top+150*s);c.stroke();
      c.globalAlpha=1;
    });
    /* crouched stone body */
    limb(c,x-40*s,g-90*s,x-64*s,g-10*s,30*s,p.dark);
    limb(c,x+40*s,g-90*s,x+64*s,g-10*s,30*s,p.dark);
    c.fillStyle=p.dark;
    [-64,64].forEach(function(dx){for(var k=-1;k<=1;k++)
      poly(c,[[x+(dx+k*16-7)*s,g-14*s],[x+(dx+k*16+7)*s,g-14*s],[x+(dx+k*16)*s,g+2*s]]);});
    c.fillStyle=grad(c,0,top,g,[[0,p.light],[0.5,p.body],[1,p.dark]]);
    ell(c,x,top+176*s,68*s,92*s);
    c.strokeStyle='rgba(0,0,0,0.45)';c.lineWidth=3.6*s;
    [150,190,230].forEach(function(dy){c.beginPath();
      c.arc(x,top+dy*s,56*s,0.25,Math.PI-0.25);c.stroke();});
    /* bell held in claws */
    limb(c,x-56*s,top+140*s,x-96*s,top+216*s,24*s,p.body);
    limb(c,x+56*s,top+140*s,x+96*s,top+216*s,24*s,p.body);
    glowDot(c,x,top+248*s,70*s,p.accent,0.4);
    c.fillStyle=grad(c,0,top+200*s,top+290*s,[[0,'#ffe9b8'],[0.6,'#c9963f'],[1,'#7a5a1e']]);
    c.beginPath();c.moveTo(x-40*s,top+282*s);
    c.bezierCurveTo(x-38*s,top+226*s,x-18*s,top+208*s,x,top+208*s);
    c.bezierCurveTo(x+18*s,top+208*s,x+38*s,top+226*s,x+40*s,top+282*s);
    c.closePath();c.fill();
    c.fillStyle='#7a5a1e';c.fillRect(x-44*s,top+280*s,88*s,10*s);
    circ(c,x,top+300*s,10*s);
    /* horned head */
    c.fillStyle=p.body;circ(c,x,top+72*s,46*s);
    poly(c,[[x-36*s,top+44*s],[x-66*s,top-16*s],[x-14*s,top+30*s]]);
    poly(c,[[x+36*s,top+44*s],[x+66*s,top-16*s],[x+14*s,top+30*s]]);
    poly(c,[[x-44*s,top+66*s],[x-76*s,top+50*s],[x-46*s,top+96*s]]);
    poly(c,[[x+44*s,top+66*s],[x+76*s,top+50*s],[x+46*s,top+96*s]]);
    c.fillStyle=p.dark;ell(c,x,top+52*s,40*s,16*s);
    glowDot(c,x-17*s,top+70*s,20*s,p.accent,0.9);glowDot(c,x+17*s,top+70*s,20*s,p.accent,0.9);
    c.fillStyle='#ffe9b8';ell(c,x-17*s,top+70*s,7*s,5*s);ell(c,x+17*s,top+70*s,7*s,5*s);
    c.fillStyle='#fff';
    poly(c,[[x-22*s,top+98*s],[x-10*s,top+98*s],[x-16*s,top+118*s]]);
    poly(c,[[x+10*s,top+98*s],[x+22*s,top+98*s],[x+16*s,top+118*s]]);
    c.strokeStyle='rgba(0,0,0,0.6)';c.lineWidth=4*s;
    c.beginPath();c.moveTo(x-26*s,top+96*s);c.lineTo(x+26*s,top+96*s);c.stroke();
  },
  keeper: function(c,x,g,h,p,t){
    var s=h/300, top=g-h+Math.sin(t*1.2)*3;
    glowDot(c,x,top+170*s,230*s,p.accent,0.30);
    /* vast robe */
    c.fillStyle=grad(c,0,top,g,[[0,p.body],[0.6,p.dark],[1,'#08040f']]);
    poly(c,[[x-52*s,top+110*s],[x+52*s,top+110*s],[x+118*s,g-4*s],[x+60*s,g-24*s],[x,g-6*s],
            [x-62*s,g-24*s],[x-118*s,g-4*s]]);
    c.strokeStyle='rgba(201,150,63,0.5)';c.lineWidth=3.4*s;
    [-64,-30,0,30,64].forEach(function(dx){c.beginPath();
      c.moveTo(x+dx*0.55*s,top+150*s);c.quadraticCurveTo(x+dx*s,top+260*s,x+dx*1.25*s,g-30*s);c.stroke();});
    /* stolen cards sewn into the robe, glowing */
    for(var i=0;i<9;i++){
      var cxp=x+(-72+(i%3)*72)*s, cyp=top+(196+Math.floor(i/3)*58)*s;
      c.save();c.translate(cxp,cyp);c.rotate((i%3-1)*0.22);
      glowDot(c,0,0,30*s,'#e06a4e',0.45);
      c.fillStyle='#efe3c8';c.fillRect(-15*s,-22*s,30*s,44*s);
      c.strokeStyle='#b0413e';c.lineWidth=2.6*s;c.strokeRect(-15*s,-22*s,30*s,44*s);
      c.fillStyle='#b0413e';circ(c,0,-6*s,6*s);
      c.fillStyle='#7a5a26';c.fillRect(-9*s,6*s,18*s,3*s);c.restore();
    }
    /* four arms: ledger, scales, quill, key */
    limb(c,x-48*s,top+140*s,x-118*s,top+200*s,22*s,p.dark);
    limb(c,x+48*s,top+140*s,x+118*s,top+190*s,22*s,p.dark);
    limb(c,x-44*s,top+196*s,x-104*s,top+268*s,19*s,p.dark);
    limb(c,x+44*s,top+196*s,x+104*s,top+262*s,19*s,p.dark);
    /* great ledger */
    c.fillStyle='#2c0d04';poly(c,[[x-168*s,top+168*s],[x-112*s,top+182*s],[x-112*s,top+246*s],[x-168*s,top+232*s]]);
    c.fillStyle='#efe3c8';poly(c,[[x-160*s,top+176*s],[x-118*s,top+188*s],[x-118*s,top+238*s],[x-160*s,top+226*s]]);
    c.strokeStyle='#8a7a5a';c.lineWidth=2.6*s;
    for(var l=0;l<3;l++){c.beginPath();c.moveTo(x-154*s,top+(190+l*15)*s);
      c.lineTo(x-124*s,top+(200+l*15)*s);c.stroke();}
    /* scales of debt */
    c.strokeStyle='#c9963f';c.lineWidth=5*s;c.lineCap='round';
    c.beginPath();c.moveTo(x+118*s,top+186*s);c.lineTo(x+118*s,top+128*s);c.stroke();
    c.beginPath();c.moveTo(x+66*s,top+140*s);c.lineTo(x+170*s,top+124*s);c.stroke();
    [[74,140],[162,124]].forEach(function(pp){
      c.lineWidth=2.6*s;
      c.beginPath();c.moveTo(x+pp[0]*s,top+pp[1]*s);c.lineTo(x+(pp[0]-24)*s,top+(pp[1]+40)*s);
      c.moveTo(x+pp[0]*s,top+pp[1]*s);c.lineTo(x+(pp[0]+24)*s,top+(pp[1]+40)*s);c.stroke();
      c.fillStyle='#c9963f';
      c.beginPath();c.arc(x+pp[0]*s,top+(pp[1]+40)*s,26*s,0.15,Math.PI-0.15);c.closePath();c.fill();
    });
    c.fillStyle='#ffd98a';circ(c,x+74*s,top+176*s,9*s);circ(c,x+162*s,top+160*s,9*s);
    /* key + quill */
    c.strokeStyle='#ffd98a';c.lineWidth=6*s;
    c.beginPath();c.arc(x-116*s,top+282*s,13*s,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(x-104*s,top+290*s);c.lineTo(x-76*s,top+314*s);c.stroke();
    c.beginPath();c.moveTo(x-88*s,top+302*s);c.lineTo(x-82*s,top+316*s);c.stroke();
    c.save();c.translate(x+112*s,top+258*s);c.rotate(0.6);
    c.fillStyle='#fff';poly(c,[[0,-70*s],[16*s,-8*s],[2*s,24*s],[-12*s,-10*s]]);c.restore();
    /* masked face under hood */
    c.fillStyle=p.dark;circ(c,x,top+66*s,54*s);
    c.fillStyle='#e8dcc8';ell(c,x,top+72*s,34*s,42*s);
    c.fillStyle='#12081c';ell(c,x-14*s,top+62*s,8*s,12*s);ell(c,x+14*s,top+62*s,8*s,12*s);
    glowDot(c,x-14*s,top+62*s,18*s,p.accent,0.9);glowDot(c,x+14*s,top+62*s,18*s,p.accent,0.9);
    c.fillStyle='#ffe9b8';circ(c,x-14*s,top+62*s,3.6*s);circ(c,x+14*s,top+62*s,3.6*s);
    c.strokeStyle='#5a3a2a';c.lineWidth=3.6*s;
    c.beginPath();c.arc(x,top+92*s,14*s,0.2,Math.PI-0.2);c.stroke();
    c.fillStyle=p.body;
    poly(c,[[x-56*s,top+52*s],[x,top-16*s],[x+56*s,top+52*s],[x+38*s,top+30*s],[x-38*s,top+30*s]]);
    /* CROWN OF STOLEN CARDS */
    for(var k=0;k<7;k++){
      var ka=(-66+k*22)*Math.PI/180;
      var kx=x+Math.sin(ka)*58*s, ky=top+18*s-Math.cos(ka)*40*s;
      c.save();c.translate(kx,ky);c.rotate(ka*0.9);
      glowDot(c,0,0,34*s,'#ffb042',0.5);
      c.fillStyle=grad(c,0,-34*s,34*s,[[0,'#fff3d0'],[1,'#e8c98a']]);
      c.fillRect(-16*s,-36*s,32*s,52*s);
      c.strokeStyle='#b0413e';c.lineWidth=2.8*s;c.strokeRect(-16*s,-36*s,32*s,52*s);
      c.fillStyle='#b0413e';circ(c,0,-12*s,7*s);
      c.fillStyle='#7a5a26';c.fillRect(-10*s,2*s,20*s,3.4*s);c.fillRect(-10*s,10*s,14*s,3.4*s);
      c.restore();
    }
  }
};

EK.positions = function (n) {
  if (n <= 1) return { hero: 420, foes: [1030] };
  if (n === 2) return { hero: 400, foes: [830, 1140] };
  return { hero: 380, foes: [700, 940, 1180] };
};

EK.drawCharacters = function (c, G, t) {
  var ground = 692;
  var foes = G.combat ? G.combat.enemies.filter(function(e){return e.hp>0;}) : [];
  var pos = EK.positions(Math.max(1, foes.length));
  if (!G.combat) { /* ambient: hero alone before the window */
    EK.drawHero(c, 800, ground, 320, t, 0);
    return pos;
  }
  EK.drawHero(c, pos.hero, ground, 308, t, G.heroFlash > 0);
  foes.forEach(function (e, i) {
    var def = EK.enemyById(e.id);
    var boss = e.id === 'keeper';
    var h = boss ? 452 : (e.elite ? 338 : 292 + (i % 2) * 22);
    var x = pos.foes[i] + (e.shake ? Math.sin(t * 60) * 7 * e.shake : 0);
    e.x = pos.foes[i]; e.h = h; e.ground = ground;
    shadow(c, pos.foes[i], ground + 8, h * 0.34);
    if (e.flash > 0) c.filter = 'brightness(2.4) saturate(0.25)';
    (PAINTERS[def.art] || PAINTERS.scribe)(c, x, ground, h, def.pal, t + i * 1.7);
    c.filter = 'none';
    /* poison / weak aura ticks */
    if (e.poison > 0) glowDot(c, pos.foes[i], ground - h * 0.55, h * 0.42, '#a8e65a', 0.16);
  });
  G.heroX = pos.hero; G.heroGround = ground;
  return pos;
};

/* ---------------- card art windows ---------------- */
var FAM_ART = {
  strike:{sky:['#4a1408','#7a2a14'],glyph:'sword'},
  guard:{sky:['#12303e','#1e4a63'],glyph:'shield'},
  trap:{sky:['#0a2e26','#14503f'],glyph:'teeth'},
  poison:{sky:['#1e3310','#3a5a1a'],glyph:'drop'},
  power:{sky:['#33184a','#5a2a7a'],glyph:'star'},
  draw:{sky:['#14303e','#245a6b'],glyph:'eye'},
  grudge:{sky:['#3a0d0d','#6b1a14'],glyph:'ledger'}
};
EK.drawCardArt = function (cv, card) {
  var c = cv.getContext('2d'), W = cv.width, H = cv.height;
  var fam = FAM_ART[card.fam] || FAM_ART.strike;
  c.fillStyle = grad(c,0,0,H,[[0,fam.sky[1]],[1,fam.sky[0]]]);
  c.fillRect(0,0,W,H);
  var rnd = mulberry(card.id.length * 131 + card.id.charCodeAt(0) * 17);
  /* shelf silhouettes + window glow */
  c.fillStyle='rgba(0,0,0,0.35)';
  for (var i=0;i<7;i++){var bw=10+rnd()*14;c.fillRect(4+i*(W/7),H*0.34+rnd()*8,bw,H*0.66);}
  glowDot(c,W*0.72,H*0.3,H*0.62,'#ffd98a',0.5);
  c.fillStyle='rgba(255,243,208,0.9)';circ(c,W*0.72,H*0.3,H*0.13);
  c.fillStyle='rgba(0,0,0,0.4)';c.fillRect(0,H*0.86,W,H*0.14);
  var cx=W/2, cy=H*0.52, s=H/100;
  c.save();c.translate(cx,cy);
  glowDot(c,0,0,52*s,'#ffb042',0.4);
  switch (fam.glyph) {
    case 'sword':
      c.rotate(0.6);c.fillStyle='#e8f0f8';poly(c,[[0,-44*s],[7*s,14*s],[-7*s,14*s]]);
      c.fillStyle='#9ab8cc';poly(c,[[0,-44*s],[7*s,14*s],[0,14*s]]);
      c.fillStyle='#c9963f';c.fillRect(-20*s,14*s,40*s,7*s);
      c.fillStyle='#3a2410';c.fillRect(-4*s,21*s,8*s,20*s);
      c.fillStyle='#b0413e';circ(c,0,46*s,6*s);break;
    case 'shield':
      c.fillStyle=grad(c,0,-42*s,46*s,[[0,'#9fd8ff'],[1,'#2c5a7a']]);
      poly(c,[[-30*s,-38*s],[30*s,-38*s],[30*s,8*s],[0,46*s],[-30*s,8*s]]);
      c.strokeStyle='#ffe9b8';c.lineWidth=4*s;
      c.beginPath();c.moveTo(-30*s,-38*s);c.lineTo(30*s,-38*s);c.lineTo(30*s,8*s);
      c.lineTo(0,46*s);c.lineTo(-30*s,8*s);c.closePath();c.stroke();
      c.fillStyle='#ffe9b8';circ(c,0,-6*s,11*s);break;
    case 'teeth':
      c.strokeStyle='#c8d4cc';c.lineWidth=6*s;c.lineCap='round';
      c.beginPath();c.arc(0,16*s,40*s,Math.PI*1.05,Math.PI*1.95);c.stroke();
      c.beginPath();c.arc(0,16*s,40*s,Math.PI*0.05,Math.PI*0.95);c.stroke();
      c.fillStyle='#e8f4f8';
      for(var k=0;k<6;k++){var a=Math.PI*(1.12+k*0.15);
        poly(c,[[Math.cos(a)*40*s-5*s,16*s+Math.sin(a)*40*s],
                [Math.cos(a)*40*s+5*s,16*s+Math.sin(a)*40*s],
                [Math.cos(a)*24*s,16*s+Math.sin(a)*24*s]]);}
      c.fillStyle='#39d8ae';circ(c,0,16*s,9*s);break;
    case 'drop':
      c.fillStyle=grad(c,0,-44*s,44*s,[[0,'#c8f88a'],[1,'#4a8a1e']]);
      c.beginPath();c.moveTo(0,-46*s);
      c.bezierCurveTo(30*s,-2*s,32*s,22*s,18*s,36*s);
      c.bezierCurveTo(6*s,48*s,-6*s,48*s,-18*s,36*s);
      c.bezierCurveTo(-32*s,22*s,-30*s,-2*s,0,-46*s);c.fill();
      c.fillStyle='rgba(255,255,255,0.75)';ell(c,-10*s,14*s,6*s,12*s);
      c.fillStyle='#1e3310';circ(c,8*s,26*s,5*s);circ(c,-4*s,34*s,4*s);break;
    case 'star':
      c.fillStyle='#ffd98a';c.beginPath();
      for(var q=0;q<10;q++){var aa=-Math.PI/2+q*Math.PI/5, rr=q%2?17*s:42*s;
        var px=Math.cos(aa)*rr, py=Math.sin(aa)*rr;
        if(q===0)c.moveTo(px,py);else c.lineTo(px,py);}
      c.closePath();c.fill();
      c.fillStyle='#fff3d0';circ(c,0,0,10*s);break;
    case 'eye':
      c.fillStyle='#efe8f8';ell(c,0,0,44*s,25*s);
      c.fillStyle='#245a6b';circ(c,0,0,17*s);
      c.fillStyle='#0a141c';circ(c,0,0,8*s);
      c.fillStyle='#fff';circ(c,-5*s,-6*s,4*s);
      c.strokeStyle='#0a141c';c.lineWidth=4*s;
      c.beginPath();c.ellipse(0,0,44*s,25*s,0,0,Math.PI*2);c.stroke();break;
    case 'ledger':
      c.fillStyle='#4a1408';c.fillRect(-34*s,-42*s,68*s,84*s);
      c.fillStyle='#efe3c8';c.fillRect(-27*s,-35*s,54*s,70*s);
      c.strokeStyle='#8a7a5a';c.lineWidth=3*s;
      for(var l2=0;l2<4;l2++){c.beginPath();c.moveTo(-19*s,(-20+l2*14)*s);
        c.lineTo(19*s,(-20+l2*14)*s);c.stroke();}
      c.strokeStyle='#b0413e';c.lineWidth=5*s;c.lineCap='round';
      c.beginPath();c.moveTo(-20*s,-26*s);c.lineTo(20*s,26*s);c.stroke();
      c.beginPath();c.moveTo(20*s,-26*s);c.lineTo(-20*s,26*s);c.stroke();break;
  }
  c.restore();
  var vg=c.createRadialGradient(W/2,H/2,H*0.3,W/2,H/2,W*0.62);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.5)');
  c.fillStyle=vg;c.fillRect(0,0,W,H);
};
