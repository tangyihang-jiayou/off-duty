(() => {
'use strict'
const $=s=>document.querySelector(s), canvas=$('#game'), screen=$('#screen'), buttons=$('#buttons')
let c=canvas.getContext('2d',{alpha:false}), w,h,dpr,port,ui,inset,topGap,bottomGap
const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos, min=Math.min, max=Math.max, abs=Math.abs
const clamp=(x,a=0,b=1)=>max(a,min(x,b)), lerp=(a,b,k)=>a+(b-a)*k
const ease=t=>1-Math.pow(1-clamp(t),3), rand=(a,b)=>a+Math.random()*(b-a)
const ink='#10112b', gold='#ffe036', red='#ff353b', milk='#fffbed', white='#fff'
const sans='"PingFang SC","Microsoft YaHei",system-ui,sans-serif', nums='"Arial Black","Avenir Next",Arial,sans-serif'
const img={}, hits=new Map(), site='https://tangyihang-jiayou.github.io/off-duty/'
const looseFiles=location.protocol==='file:' && !globalThis.ASSETS
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
const assets={logo:'logo.webp',land:'burst.webp',port:'portrait.webp',cat:'cat.webp',boss:'boss.webp',}
const beat=Number(new URL(location.href).searchParams.get('beat'))
const opponent=Number.isSafeInteger(beat)&&beat>0&&beat<=9999999?beat:0
let record=false,shared='',challengeShown=false
let recoil=0,t=0, mode='home', overlay='', charge=0, flight, elapsed=0, after=0, paused=false, fresh=false, held=null, holding=false
let shake=0,blink=0,focus=0,fx=[],bursts=[],news=[],trail=[],toast='',toastUntil=0, lastMeter=0
let stat={best:0,runs:0,coins:0,maxCombo:0,boss:0,sound:true,trail:0}
try{Object.assign(stat,JSON.parse(localStorage.getItem('off-duty.v1')))}catch{}
function persist(){try{localStorage.setItem('off-duty.v1',JSON.stringify(stat))}catch{}}
function resize(){
  w=screen.clientWidth; h=screen.clientHeight
  dpr=min(2.5,window.devicePixelRatio||1,Math.sqrt(4200000/(w*h)))
  canvas.width=2*Math.ceil(w*dpr/2);canvas.height=2*Math.ceil(h*dpr/2)
  port=w/h<1.04
  ui=port?min(w/390,h/690):min(w/1240,h/720)
  const box=$('#safe').getBoundingClientRect()
  topGap=box.top;bottomGap=h-box.bottom;inset=max(box.left,w-box.right)
  c.setTransform(dpr,0,0,dpr,0,0)
}
function path(points,fill,stroke,sw=1){
  c.beginPath();c.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath();paint(fill,stroke,sw)
}
function paint(fill,stroke,sw){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke()}
}
function box(x,y,b,a,r,fill,stroke,sw=1){
  c.beginPath(); if(c.roundRect)c.roundRect(x,y,b,a,r);else c.rect(x,y,b,a)
  paint(fill,stroke,sw)
}
function oval(x,y,a,b,fill,stroke,sw=1){
  c.beginPath();c.ellipse(x,y,a,b,0,0,tau);paint(fill,stroke,sw)
}
function start(x,y,r=0,s=1){c.save();c.translate(x,y);if(r)c.rotate(r);if(s!==1)c.scale(s,s)}
function end(){c.restore()}
function text(str,x,y,size,color=ink,outline='',sw=0,align='center',type=sans,weight=900){
  c.font=weight+' '+size+'px '+type;c.textAlign=align;c.textBaseline='middle'
  c.lineJoin='round'
  if(outline){c.strokeStyle=outline;c.lineWidth=sw;c.strokeText(str,x,y)}
  c.fillStyle=color;c.fillText(str,x,y)
}
function loud(str,x,y,size,color=white,angle=0,type=sans){
  start(x,y,angle);c.transform(1,0,-.095,1,0,0)
  text(str,0,size*.083,size,ink,ink,size*.205,'center',type)
  text(str,0,0,size,color,ink,size*.145,'center',type)
  text(str,0,0,size,color,color,size*.038,'center',type)
  end()
}
function marker(str,x,y,size,color=white,ol=ink){
  text(str,x,y,size,color,ol,size*.25)
  text(str,x,y,size,color,color,size*.033)
}
function cat(id,x,y,b,rot=0){
  start(x,y,rot)
  const cell=img.cat.naturalWidth/3
  c.drawImage(img.cat,(id%3)*cell,Math.floor(id/3)*cell,cell,cell,-b*.5,-b*.5,b,b)
  end()
}
function spark(x,y,r,angle=0,col=white,stroke){
  start(x,y,angle,r)
  path([0,-1,.21,-.22,.79,0,.2,.21,0,1,-.19,.21,-.78,0,-.2,-.22],col,stroke,.077)
  end()
}
function star(x,y,r,n,a,b,fill,stroke,sw=1){
  const p=[]
  for(let j=0;j<2*n;j++){
    const u=pi*j/n+b, v=j%2?r*a:r*(1+.11*sin(j*49))
    p.push(x+cos(u)*v,y+sin(u)*v)
  }
  path(p,fill,stroke,sw)
}
function badgePath(id){
  const p=new Path2D(id)
  c.fill(p)
}
function icon(name,x,y,size,color=ink){
  start(x,y,0,size/32)
  c.fillStyle=color;c.strokeStyle=color;c.lineWidth=3.3;c.lineCap='round';c.lineJoin='round'
  const line=p=>c.stroke(new Path2D(p))
  if(name==='sound'||name==='muted'){
    badgePath('M-14 -6H-8L1 -13Q3 -14 3 -11V11Q3 14 1 13L-8 6H-14Z')
    line(name==='sound'?'M7 -5Q12 0 7 5M11 -10Q21 0 11 10':'M7 -5L15 5M7 5L15 -5')
  }else if(name==='help'){text('?',0,1,31,color,color,1.3,'center',nums)}
  else if(name==='close')line('M-9 -9L9 9M-9 9L9 -9')
  else if(name==='record'){
    box(-14,-9,19,18,4,color)
    path([7,-4,15,-9,15,9,7,4],color)
  }else if(name==='pause'){
    box(-10,-12,7,24,2,color);box(3,-12,7,24,2,color)
  }else if(name==='trophy'){
    line('M-8 -9H-15Q-15 1 -6 1M8 -9H15Q15 1 6 1M0 4V10M-7 13H7')
    badgePath('M-10 -13H10Q10 6 0 6Q-10 6 -10 -13')
    star(0,-5,4.8,5,.47,-pi/2,'#f4810e')
  }else if(name==='bolt'){
    path([-3,-15,10,-15,2,-3,12,-3,-8,16,-4,3,-13,3],color)
  }else if(name==='house')badgePath('M-15 0L0 -14L15 0H11V13H3V4H-3V13H-11V0Z')
  else if(name==='restart'){
    line('M-11 -3A12 12 0 1 1 -10 7');path([-15,-10,-5,-2,-15,3],color)
  }else if(name==='share') {
    line('M-11 2V12H11V2 M0 5V-13M-7 -6L0 -13L7 -6')
  }else if(name==='heart')badgePath('M0 13C-19 2 -17 -12 -8 -12Q-3 -12 0 -7Q3 -12 8 -12C17 -12 19 2 0 13')
  else if(name==='check')line('M-11 -1L-4 6L11 -8')
  else if(name==='arrow')path([-8,-11,1,-11,10,0,1,11,-8,11,1,0],color)
  end()
}
function action(key,label,x,y,width,height){
  let item=hits.get(key)
  if(!item){
    const node=document.createElement('button')
    node.setAttribute('aria-label',label);node.dataset.key=key
    buttons.append(node)
    item={node};hits.set(key,item)
  }
  item.visible=true
  const coords=[x-width/2,y-height/2,width,height].map(Math.round)
  if(coords.join()!==item.coords){
    item.coords=coords.join()
    const [l,a,b,d]=coords
    item.node.style.cssText='left:'+l+'px;top:'+a+'px;width:'+b+'px;height:'+d+'px'
  }
}
function wheel(key,label,glyph,x,y,r,color=milk){
  start(x,y,0,r/25)
  oval(1.2,3,25,25,ink,ink,3.5)
  oval(0,0,25,25,color,ink,3.1)
  icon(glyph,0,0,27)
  end()
  action(key,label,x,y,max(41,r*2),max(41,r*2))
}
function cta(id,label,x,y,b,a,color=gold,glyph='',angle=-.035){
  start(x,y,angle,a/66)
  const k=b/a*66
  c.transform(1,0,-.115,1,0,0)
  box(-k/2+1,-24,k,66,12,ink,ink,4.8)
  box(-k/2,-28,k,66,12,color===red?'#b21430':color===gold?'#ff9213':'#98baf4',ink,4.4)
  box(-k/2,-33,k,64,12,color,ink,4.4)
  c.save(); c.clip()
  c.fillStyle='#ffffff55'; c.fillRect(-k/2,-31,k,6)
  c.fillStyle='#ffffff30'
  for(let i=0;i<2;i++)path([-k*.44+i*28,-33,-k*.39+i*28,-33,-k*.39+i*28-33,31,-k*.44+i*28-33,31],c.fillStyle)
  end()
  const sz=min(34,(k-47-(glyph?42:0))/label.length)
  const col=color===red?white:ink
  if(glyph)icon(glyph,-(sz*label.length)/2-7,-1,sz*.99,col)
  text(label,glyph?19:0,0,sz,col,col,sz*.055)
  end()
  action(id,label,x,y,b+9,a+11)
}
function topRow(){
  const k=port?clamp(ui,.85,1.4):clamp(ui,.74,1.7),r=(port?19:24)*k
  const y=topGap+r+(port?16:23)*k, margin=inset+(port?17:28)*k
  if(mode==='home'){
    const bw=(port?114:150)*k
    start(margin+bw/2,y,0,k)
    const rw=bw/(2*k),rh=r/k
    box(-rw,3-rh,2*rw,2*rh,rh,ink,ink,3)
    box(-rw,-rh,2*rw,2*rh,rh,'#151630',ink,2.5)
    icon('trophy',-rw+rh+1,0,rh*1.2,gold)
    const digits=String(stat.best).length
    text(stat.best+' m',rh*.67,1,min(rh*.95,(rw*2-rh*2.3)/(.6*digits+1.2)),white,'',0,'center',nums)
    end()
    action('stats','我的战绩与尾焰',margin+bw/2,y,bw,max(42,r*2))
    if(Replay.supported&&!looseFiles)wheel('record','录制下一局游戏','record',w-margin-5*r-26*k,y,r,record?'#ff5d59':milk)
    wheel('help','玩法说明','help',w-margin-r,y,r)
  }else wheel('pause','暂停游戏','pause',w-margin-r,y,r)
  wheel('sound','切换声音',stat.sound?'sound':'muted',w-margin-r*3-13*k,y,r)
}
function cover(){
  const wide=!port
  const art=(wide?img.land:img.port)||img[coverKey]
  // Below laptop aspect ratios the title gets a little more sky to itself.
  const b=wide?max(w,1.36*h):max(w,.547*h)
  const a=wide?max(h,w*.49):max(h,w*1.33)
  const X=(w-b)*(wide?.685:.56), Y=(h-a)*(wide?.20:.59)
  const beat=lowMotion?0:sin(t*1.8)
  const p=holding?min(1,charge/1.05):0
  let mag=1.012+.009*beat+p*.062
  start(w*(wide?.723:.556),h*(wide?.4:.55),0,mag)
  c.translate(-w*(wide?.723:.556)+rand(-1,1)*p*3*ui,-h*(wide?.4:.55)+rand(-1,1)*p*3*ui)
  c.drawImage(art,X,Y,b,a)
  end()
  if(!lowMotion){
    // Inked wind streaks and little shards race out from the burst.
    const x=w*(wide?.68:.53),y=h*(wide?.46:.54)
    for(let i=0;i<39;i++){
      const f=(i*.227+t*(.25+(i%7)*.025)+p*.25)%1
      const r=i*2.399
      const px=cos(r)*w,py=sin(r)*h
      const v=.24+f*.54, len=(.014+i%6*.019)*(1+p)
      const l=ui*(1+i%3)
      c.globalAlpha=.75*sin(f*pi)
      path([x+px*v,y+py*v,x+px*(v+len)-l*sin(r),y+py*(v+len)+l*cos(r),x+px*(v+len),y+py*(v+len)],i%7?white:'#ffed5f')
    }
    c.globalAlpha=1
    for(let i=0;i<9;i++){
      const r=sin(t*3+i*9.3)
      if(r>0)spark(w*((.41*i+.38)%1),h*(.13+(.29*i+.185)%.76),ui*(7+i%3*6)*r,i*.23,white)
    }
  }
  const mx=wide?max(w*.236,min(w*.27,h*.375)):w*.5
  const bw=wide?min(w*.44,h*.77):min(.92*w,h*.576)
  const bh=bw*.417, cy=wide?h*.365:max(h*.194,topGap+60*ui+bh*.48)
  start(mx,cy+beat*ui*3,-.057-.012*beat,1+p*.035)
  c.drawImage(img.logo,-bw*.5,-bh*.5,bw,bh)
  // The smaller type strip is hand set under the illustrated wordmark.
  start(bw*.026,bh*.484,-.037,bw/560)
  c.transform(1,0,-.19,1,0,0)
  path([-169,-21,168,-21,151,0,166,21,-166,21,-151,0],ink)
  icon('bolt',-127,0,23,gold);icon('bolt',127,0,23,gold)
  text('工 位 弹 射 计 划',0,.5,25,white,white,.9)
  end();end()
  const by=wide?h*.727:h-bottomGap-min(101*ui,h*.135), size=wide?min(w/1250,h/710):min(w/423,h/752)
  if(holding) {
    start(mx,by,0,size)
    const k=charge/1.05
    box(-160,-32,320,60,17,ink,ink,4)
    box(-157,-29,314,54,15,'#4d3042',white,2)
    box(-153,-25,max(5,306*p),46,12,p>=1?red:gold)
    for(let i=0;i<9;i++)path([-126+i*33,-24,-122+i*33,-24,-133+i*33,20,-137+i*33,20],'#13152d42')
    loud(k>=1?'松手！不干了！':'怨气 '+Math.floor(p*100)+'%',0,-3,30,white)
    marker('松开弹射',0,57,20)
    end()
  }else{
    if(record||opponent){
      const msg=record?'本局录像已开启 · 最长 60 秒':'朋友飞了 '+opponent+' m，敢接吗？'
      start(mx,by-76*size,-.03,size)
      box(-131,-17,262,34,16,ink)
      if(record)oval(-117,0,5,5,red)
      text(msg,record?10:0,0,16,record?white:gold)
      end()
    }
    const speed=lowMotion?0:sin(t*4)
    const ww=310*size,hh=76*size
    cta('launch','按住蓄力',mx,by+speed*2*size,ww,hh,red,'bolt',-.042)
    start(mx,by+hh*.96,-.032,size)
    marker('松开起飞  ·  点击下砸',0,1,20,white)
    end()
    for(let side of [-1,1]){
      start(mx+side*(ww*.548+size*3*speed),by-5*size*side,side<0?0:pi,size)
      for(let j=0;j<3;j++){
        start(-j*4,0,(j-1)*.52,wide?1:.65)
        path([-34,-6,-7,0,-34,6],gold,ink,3);end()
      }end()
    }
  }
}
// World-space particles inherit part of the chair's momentum.
const palettes=[
  ['#ed263a','#ff8515','#ffde2d','#fff9b6'],
  ['#4947ff','#0ea4ff','#47ffff','#ecffff'],
  ['#b739ff','#fa499f','#ffbf46','#fffccd'],
  ['#ff2f6c','#ff972b','#ffe532','#64f986','#46bcff','#f0a5ff']
]
function shower(x,y,n,glass=false){
  const colors=[gold,'#fb3e39',white,'#5decff','#ff9514']
  for(let j=0;j<n;j++){
    const a=rand(-.5,3.65),v=rand(3,15)
    fx.push({x,y,dx:cos(a)*v+flight.v*.44,dy:sin(a)*v,spin:rand(-13,13),col:colors[j%5],
      kind:glass&&j%3?'glass':['paper','star','line','spark','line','line'][j%6],
      age:0,len:rand(.42,1),size:rand(.13,.39),rot:a})
  }
}
function burst(x,y,b=1){
  bursts.push({x,y,b,age:0})
  shower(x,y,lowMotion?8:32)
}
function shout(txt,col=gold,life=.85,sub=''){
  news=[{txt,col,sub,life,age:0}]
}
function notify(txt,duration=1.35){toast=txt;toastUntil=t+duration}
function boom(strength=1){
  shake=lowMotion?0:strength
  blink=lowMotion?0:.13*strength
}
function event(kind,arg){
  const f=flight
  if(kind==='call'){news=[];recoil=0;SFX.play('ring');toastUntil=0}
  if(kind==='ring')SFX.play('ring',.85)
  if(kind==='tap'){recoil=.13;SFX.play('tap')}
  if(kind==='reject'){SFX.play('smash');shout('老板已拉黑！',gold,1.42,'开启无敌冲刺')}
  if(kind==='fish'){
    SFX.play('coin',.67)
    for(let j=0;j<5;j++)fx.push({x:arg.x,y:arg.y,dx:rand(-2,6),dy:rand(1,5),spin:4,col:j%2?gold:white,kind:'spark',age:0,len:.32,size:.2,rot:0})
  }
  if(kind==='heart') { notify('小鱼干 +1 命'); SFX.play('perfect') }
  if(kind==='dive') { SFX.play('dive'); focus=.12 }
  if(kind==='hit'){
    SFX.play(arg.perfect?'perfect':'bounce')
    if(arg.kind==='boss')SFX.play('meow')
    burst(f.x,.48,arg.perfect?1.27:1)
    boom(arg.perfect?1.2:.82)
    if(f.streak<3)shout(arg.text,arg.perfect?gold:white,.8,arg.perfect?'完美下砸！':'')
  }
  if(kind==='miss'||kind==='land'){
    boom(.78)
    burst(f.x,.1,.75)
    if(kind==='land'){
      mode='land';after=0
      SFX.music(false);SFX.play('land')
      shout('被抓回去上班了',white,1.14)
    }else{
      SFX.play('hurt')
      if(arg==='call')shout('被迫接听！','#ff7070',.96,'半夜还开会？')
      else shout(arg==='early'?'砸早了！':arg==='late'?'慢了半拍！':'错过了！','#ff6972',.84,'看到「砸」再点')
    }
  }
  if(kind==='fever'){
    boom(1.42);SFX.play('fever');shout('带薪发疯！',gold,1.6,'无敌冲刺')
  }
  if(kind==='crash'){
    SFX.play('smash',.58);boom(.52)
    burst(arg.x,.7,.86)
  }
  if(kind==='again'){SFX.play('bounce');shout('继续砸！',white,.64)}
  if(kind==='milestone'){
    SFX.play('win',.75)
    notify('500 m  ·  逃离早八！',1.45)
  }
}
function launch(){
  const power=min(1,charge/1.05)
  charge=elapsed=after=0;holding=false;paused=false;overlay=''
  mode='play'
  fx=[];trail=[];bursts=[];news=[];toastUntil=0;focus=0;lastMeter=0
  challengeShown=false
  flight=new Flight(power,Date.now(),event)
  SFX.init();SFX.pause(false);SFX.music(true);SFX.play('launch');SFX.play('smash',.95)
  shower(.05,1.35,68,true);bursts.push({x:0,y:1.36,age:0,b:1.75})
  boom(1.25)
  shout(power>=.975?'不干了！':'下班啦！',gold,.92,power>=.975?'满怒弹射':'')
}
function step(dt){
  t+=dt
  if(holding)charge+=dt
  if(mode==='home'||mode==='end')return
  if(paused)return
  elapsed+=dt;recoil=max(0,recoil-dt)
  if(mode==='play'){
    flight.step(dt)
    if(opponent && !challengeShown && flight.meters>opponent){
      challengeShown=true
      notify('超越朋友 '+opponent+' m！')
    }
    if(flight.x>lastMeter+.09){
      trail.push({x:flight.x,y:flight.y,age:0})
      lastMeter=flight.x
    }
  }else if(mode==='land'){
    after+=dt
    if(after>1.18){finish();return}
  }
  blink=max(0,blink-dt);shake=max(0,shake-4*dt);focus=max(0,focus-dt)
  for(const p of fx){
    p.x+=p.dx*dt;p.y+=p.dy*dt;p.rot+=p.spin*dt;p.dy-=(p.kind==='paper'?12:26)*dt;p.age+=dt
  }
  fx=fx.filter(p=>p.age<p.len && p.y>-.3)
  for(let b of bursts)b.age+=dt
  bursts=bursts.filter(b=>b.age<.44)
  for(let b of trail)b.age+=dt
  trail=trail.filter(b=>b.age<.29)
  for(const n of news)n.age+=dt
  news=news.filter(n=>n.age<n.life)
}
function drawParticles(px,base,unit,sy){
  for(const p of fx){
    const k=1-p.age/p.len,s=unit*p.size*min(1,k*2),x=px+(p.x-flight.x)*unit,y=base-p.y*sy
    if(x<-s*3||x>w+s*3)continue
    start(x,y,p.rot,s)
    if(p.kind==='paper'){
      c.scale(.64+sin(p.rot*3)*.33,1)
      path([-.58,-.6,.44,-.6,.6,.7,-.42,.7],milk,ink,.062)
      for(let j=-2;j<=2;j++)box(-.29,j*.15,j%2?.42:.63,.037,0,'#7593b2')
    }else if(p.kind==='star')star(0,0,.63,5,.53,0,p.col,ink,.065)
    else if(p.kind==='spark')spark(0,0,.75,0,p.col)
    else if(p.kind==='glass')path([-1,-.44,.75,.03,-.22,.52],'#b7f7ff',ink,.055)
    else path([-.46,-.2,.5,-.2,.68,.2,-.5,.2],p.col,ink,.05)
    end()
  }
}
function impact(px,base,unit,sy){
  for(const p of bursts){
    let progress=p.age/.44, k=ease(progress*1.5)
    start(px+(p.x-flight.x)*unit,base-p.y*sy,0,unit*p.b)
    c.globalAlpha=clamp((1-progress)*2)
    for(let i=0;i<9;i++){
      const a=i/9*tau,v=(.35+k*1.26),r=min(.36,(1-progress)*.54)
      oval(cos(a)*v,sin(a)*v,r,r,milk,ink,.025)
    }
    if(progress<.62){
      c.scale(.33+k,.33+k)
      star(0,0,1.92,12,.48,.54,red,ink,.045)
      star(0,0,1.67,12,.42,.54,gold)
      star(0,0,1.1,12,.42,.54,white)
    }
    end()
  }
}
function wind(boost){
  const many=boost?64:23
  if(lowMotion)return
  start(0,0)
  if(boost){
    let g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#ff255cd9');g.addColorStop(.48,'#ff8a2a28');g.addColorStop(.85,'#ffbe3644');g.addColorStop(1,'#ff255caa')
    box(0,0,w,h,0,g)
  }
  for(let i=0;i<many;i++){
    const r=(.618034*i+elapsed*(.72+(i%6)*.09)*(boost?2.14:1))%1
    const y=(i*.81183%1)*h
    const x=(1.19-r*1.5)*w,l=(.08+.032*(i%7))*w
    c.globalAlpha=(boost?.88:.56)*sin(r*pi)
    path([x,y,x+l,y-ui*(boost?3:1.5),x+l*1.32,y+ui],i%4===0&&boost?gold:white)
  }end()
}
function exhaust(px,y,size,unit,sy,boost){
  const colors=palettes[stat.trail]||palettes[0]
  start(px,y,0,1)
  if(trail.length>1){
    for(let j=0;j<colors.length;j++){
      c.beginPath()
      for(let i=0;i<trail.length;i++){
        const a=trail[i]
        const x=(a.x-flight.x)*unit,dy=(flight.y-a.y)*sy
        const b=size*(1-a.age/.29)*(.7-j*.112)
        if(i===0)c.moveTo(x,dy);else c.lineTo(x,dy)
        c.strokeStyle=colors[j];c.lineWidth=max(.5,b*.22)
        c.globalAlpha=.6-j*.035
        c.stroke();c.beginPath();c.moveTo(x,dy)
      }
    }
  }
  c.globalAlpha=1
  c.rotate(flight.mode==='dive'?-1.25:boost?0:-.36*flight.vy/12)
  c.scale(size,size)
  for(let j=0;j<colors.length;j++){
    const r=(1-.79*j/colors.length)
    const length=(boost?2.1:1.14)*(.9+.15*sin(elapsed*59+j))*(1-.45*j/colors.length)
    path([-.08,-.23*r,-length*.78,-.29*r,-length*.55,-.15*r,-length*1.04,-.09*r,-length*.85,-.04*r,-length*1.48,.03*r,-length*.68,.11*r,-length,.22*r,-.08,.17*r],colors[j],j===0?ink:null,.018)
  }
  end()
}
function world(){
  const f=flight,boost=f.mode==='fever'
  const unit=min(w/(port?7.46:9.55),h/8.04)
  const sy=min(h*.093,unit*1.51)
  const sky=clamp(f.y/5.5)
  const px=port?w*.265:clamp(w*.279,unit*2.64,w*.345)
  const base=h*(port?.771:.799)+sky*.018*h
  let size=unit*(boost?2.52:port?2.14:1.63)
  size*=1+(1-ease(elapsed/.47))*.9
  let y=base-f.y*sy-size*.493
  if(mode==='land') y-=abs(sin(min(1,after/.58)*pi))*size*.4
  const sx=shake*rand(-9,9)*ui,dy=shake*rand(-8,8)*ui
  Scenery.draw(c,w,h,f.x/10,elapsed,f.stage,sky*.53)
  wind(boost)
  start(sx,dy)
  const ox=px-f.x*unit
  Props.floor(c,w,h,base,-ox,unit*1.45,elapsed,f.stage)
  if(elapsed<1 && ox>-w){
    // Cross the broken window of the departure office.
    start(ox-.8*unit,base,0,unit)
    for(let i=0;i<7;i++){
      let b=-i*1.66
      box(-6,b-1.66,6,1.66,0,'#145597',ink,.06)
      path([-5,b,-4.6,b-1.6,-.05,b-1.6,-1,b],'#44bfff')
      path([0,b-1.64,.29,b-1.49,0,b-1.32,.15,b-1.06,0,b-.8,.41,b-.44,.02,b],milk,ink,.03)
    }end()
  }
  const objX=o=>px+(o.x-f.x)*unit
  const propW=unit*(port?2.26:1.92)
  for(const o of f.litter){
    if(objX(o)>-propW&&objX(o)<w+propW)Props.draw(c,o.kind,objX(o),base,propW,elapsed)
  }
  if(f.target && objX(f.target)<w+propW){
    const x=objX(f.target),on=f.ready,aim=f.perfect, col=aim?'#ff404c':gold
    if(on){
      const g=c.createLinearGradient(0,base,0,base-h*.64)
      g.addColorStop(0,aim?'#ff6c4bca':'#fff61acb');g.addColorStop(1,'#fff8bf00')
      path([x-propW*.53,base,x-propW*.77,base-h*.64,x+propW*.77,base-h*.64,x+propW*.53,base],g)
      oval(x,base,propW*.72,propW*.145,col,ink,3*ui)
      oval(x,base,propW*.63,propW*.105,white)
      c.save();c.lineWidth=.041*unit;c.lineCap='round';c.strokeStyle=white
      c.setLineDash([.18*unit,.13*unit]);c.beginPath();c.moveTo(px,y+.18*size);c.lineTo(x,base-.42*propW);c.stroke();end()
    }
    Props.draw(c,f.target.kind,x,base,propW,elapsed)
    if(f.mode==='fly' && f.gap>f.center-f.radius){
      start(x,base-propW*.89+unit*.06*sin(elapsed*19),0,unit)
      path([-.29,-.16,0,0,.29,-.16,.29,0,0,.19,-.29,0],on?col:white,ink,.047)
      if(on){
        start(0,-.54,-.14,aim?1.07:1)
        star(0,0,.68,11,.76,.14,col,ink,.054)
        loud('砸!',.036,.01,.54,aim?white:gold)
        end()
      }
      end()
    }
  }
  for(const o of f.pickups){
    const x=objX(o),b=unit*(o.kind==='coin'?.45:.89)
    if(x>=-b&&x<=w+b)Props.draw(c,o.kind,x,base-o.y*sy+.5*b,b,elapsed)
  }
  oval(px,base+.065*unit,.62*unit*(1-.44*sky),.094*unit,'#0c133b57')
  impact(px,base,unit,sy)
  if(mode==='play')exhaust(px,y+size*.18,size,unit,sy,boost)
  const face=mode==='land'?4:boost?3:f.mode==='dive'?1:f.grade&&f.air<.69?2:f.takeoff||f.hearts===1?0:f.vy<0?1:5
  let rot=boost?sin(elapsed*10)*.1:f.mode==='dive'?.29:clamp(-f.vy*.019,-.29,.21)
  if(mode==='land')rot=-ease(after*2)*.33
  cat(face,px,y,size,rot+.036*sin(elapsed*9))
  drawParticles(px,base,unit,sy)
  end()
  if(blink>0)box(0,0,w,h,0,'rgba(255,252,222,'+blink*3.8+')')
  hud(f)
  if(f.mode==='call')incoming(f)
}
function incoming(f){
  const k=min((w-2*inset)/396,(h-topGap-bottomGap)/640)
  const x=w*.5, y=(h+topGap-bottomGap)*.5
  box(0,0,w,h,0,'#06091fae')
  const pulse=lowMotion?0:sin(54*f.left)*clamp((f.left%1-.45)*4)
  start(x,y+14*k,pulse*.016,k)
  box(-161,-251,322,502,38,ink,ink,5)
  box(-157,-247,314,494,35,'#212341',white,3)
  start(0,-213)
  oval(-103,0,6,6,red)
  text('老板来电',-45,1,19,white,white,.8)
  text(f.left.toFixed(1)+' s',108,1,18,f.left<1.3?'#ff7474':gold,'',0,'right',nums)
  end()
  box(-144,-184,288,284,18,ink)
  c.save();c.clip()
  const size=294+recoil*210
  if(img.boss)c.drawImage(img.boss,-size/2,-42-size/2,size,size)
  else {
    box(-144,-184,288,284,18,'#ffc634')
    Props.draw(c,'boss',0,98,356,t)
  }
  end()
  const msg=['“ 在吗？开个小会 ”','“ 就耽误你两分钟 ”','“ 方便开电脑吗？ ”','“ 你那边有网吧？ ”']
  start(0,80,-.048)
  box(-121,-19,242,38,6,milk,ink,3)
  text(msg[(f.calls-1)%4],0,1,19,ink,ink,.7)
  end()
  const length=256/f.callMax
  for(let i=0;i<f.callMax;i++)box(-128+i*length,122,length-3,12,4,i>=f.taps?'#646282':gold,ink,1)
  start(0,186,0,1-recoil*.59)
  box(-129,-31,258,68,36,'#ab132c')
  box(-129,-35,258,65,34,'#ff354f',white,2.5)
  c.fillStyle=white
  badgePath('M-106 1Q-86 -18 -65 1L-67 8L-78 5V0Q-86 -4 -94 0V5L-104 8Z')
  text('连点挂断 ×'+(f.callMax-f.taps),24,-2,23,white,white,1)
  end()
  loud(f.calls===1?'都飞出 996 米了！':'老板又来了！',0,-267,28,gold,-.071)
  end()
}
function hud(f){
  const k=port?clamp(ui,.75,1.55):clamp(ui,.66,1.65), fever=f.mode==='fever'
  const edge=inset+(port?18:33)*k, y=topGap+(port?20:24)*k
  start(edge,y,0,k)
  const fs=port?(f.meters>=100000?30:37):51
  c.font='900 '+fs+'px '+nums
  const len=c.measureText(String(f.meters)).width
  loud(f.meters,len*.5,fs*.55,fs,white,0,nums)
  loud('m',len+18,fs*.68,fs*.56,gold,0,nums)
  for(let i=0;i<3;i++){
    const x=12+32*i
    icon('heart',x,fs+22,34,ink);icon('heart',x,fs+21,26,i<f.hearts?'#ff3446':'#7c8194')
    if(i<f.hearts)oval(x-5,fs+16,2.8,2,white)
  }
  Props.draw(c,'coin',117,fs+34,25,elapsed)
  marker(f.coins,146+(String(f.coins).length-1)*6,fs+22,19)
  end()
  // The progress meter stays in the roof fascia, clear of the impact area.
  const center=port?w*.5:w*.5
  const foot=port?h-bottomGap-62*k:h-bottomGap-57*k
  start(center,foot,0,k)
  if(fever){
    box(-138,-12,276,23,11,ink,ink,2)
    box(-135,-9,max(2,270*f.fever/Flight.feverTime),17,8,gold)
    spark(-135+270*f.fever/Flight.feverTime,0,15,0,white)
    loud('无 敌 冲 刺',0,-36,22,gold)
  }else{
    const on=f.ready
    const txt=mode==='land'?'':f.mode==='dive'?'下 砸 !':on?'现在点！':f.round<2?'「砸」出现时点一下':f.gap<f.center-f.radius?'错过了…':'看准时机下砸'
    if(txt)loud(txt,0,-17,port?(on?32:21):(on?34:24),on?gold:white,-.027)
    for(let i=0;i<3;i++){
      start((i-1)*57,17,0)
      c.transform(1,0,-.36,1,0,0)
      box(-27,-7,54,14,2,i<f.streak?gold:'#323756',ink,3)
      if(i<f.streak)box(-26,-5,52,3,1,milk)
      end()
    }
    icon('bolt',-101,15,25,ink);icon('bolt',-101,15,19,gold)
    if(f.combo)marker('×'+f.combo,106,18,20,gold)
  }
  end()
  for(const n of news){
    const q=n.age/n.life
    const a=clamp((1-q)*4)
    const z=lowMotion?1:.7+.3*ease(q/.18)+sin(pi*clamp(q/.27))*.15
    const nx=port?w*.515:w*.59,ny=(port?max(topGap+125*k,h*.18):h*.27)-q*9*k
    start(nx,ny,-.108,z*k)
    c.globalAlpha=a
    const fs=port?min(38,288/n.txt.length):min(67,524/n.txt.length)
    loud(n.txt,0,0,fs,n.col)
    if(n.sub){
      const l=n.sub.length*(port?19:23)
      start(0,fs*.98,.036,port?.91:1.16)
      path([-l*.5-20,-15,l*.5+20,-15,l*.5+11,16,-l*.5-29,16],red,ink,3)
      text(n.sub,-3,1,18,white,white,.8)
      end()
    }end()
  }
  if(t<toastUntil){
    start(port?w-117*k-inset:w*.5,port?topGap+82*k:y+26*k,0,k)
    box(-92,-14,184,28,14,ink);text(toast,0,0,14,gold)
    end()
  }
}
function finish(){
  Replay.finish()
  mode='end';after=0
  const f=flight
  fresh=f.meters>stat.best
  stat.best=max(f.meters,stat.best);stat.runs++
  stat.maxCombo=max(f.bestCombo,stat.maxCombo);stat.coins+=f.coins;stat.boss+=f.bosses
  persist()
  if(fresh)SFX.play('win')
}
function ranks(m){
  if(m>=5000)return ['银河系散装股东','地球发来一份异地办公申请。']
  if(m>=2000)return ['宇宙自由职业猫','已把公司移出太阳系群聊。']
  if(m>=996)return ['反内卷宇航员','成功逃离 996，周一追不上你。']
  if(m>=700 && flight.frenzies)return ['带薪发疯专家','老板在追你，老板也想走。']
  if(m>=500)return ['高空摸鱼大师','人还在天上，离职信先到了。']
  if(m>=350)return ['工位拆迁队长','走的时候，顺便带走了工位。']
  return ['试用期逃兵','刚飞出园区，就被拉进了新群。']
}
function stamp(x,y,size){
  start(x,y,-.31,size/100)
  c.globalAlpha=.88
  const col='#e72a35'
  oval(0,0,49,49,null,col,3.6);oval(0,0,44,44,null,col,1.1)
  star(0,-26,11,5,.48,-pi/2,col)
  box(-52,-11,104,29,2,milk,col,2.3)
  text('准予离职',0,3,21,col,col,1)
  text('喵 事 部',0,29,11,col,col,.6)
  end()
}
function paper(b,a,header){
  box(-b/2+4,-a/2+7,b,a,17,ink,ink,5)
  box(-b/2,-a/2,b,a,17,milk,ink,4.5)
  c.save();c.clip()
  box(-b*.5,-a*.5,b,55,0,gold)
  for(let i=-b/2;i<b/2+24;i+=18)path([i,-a/2,i+9,-a/2,i+1,-a/2+9,i-8,-a/2+9],ink)
  box(-b*.5,-a*.5+53,b,3,0,ink)
  end()
  text(header,0,-a/2+31,24,ink,ink,1)
}
function report(safe=false){
  const f=flight
  let [rank,line]=f.hits?ranks(f.meters):['试用期逃兵','一次没砸中！看到「砸」时点一下。']
  if(f.rejects>0)line='挂了老板 '+f.rejects+' 次电话，宇宙终于安静了。'
  if(opponent)line=f.meters>opponent?'挑战成功！甩开朋友 '+(f.meters-opponent)+' 米。':f.meters===opponent?'平局！明天一起请假。':'还差 '+(opponent-f.meters)+' 米追平朋友，敢再飞一次吗？'
  paper(334,366,'离  职  证  明')
  start(-99,-66,-.066)
  box(-47,-48,94,97,3,'#78d9ff',ink,2.5)
  c.save();c.clip()
  if(safe)Props.draw(c,'coin',0,41,82,0)
  else cat(f.meters>=996?3:f.meters>=500?2:4,-1,11,112)
  end();end()
  text('员工  /  大橘',-35,-93,14,'#555468','',0,'left')
  text(rank,-35,-63,23,ink,ink,.8,'left')
  text('从工位弹射出',-35,-30,14,'#555468','',0,'left')
  const meter=String(f.meters)
  const fs=min(64,138/(meter.length*.65))
  text(meter,-141,30,fs,ink,ink,2,'left',nums)
  text('m',-135+c.measureText(meter).width,43,26,ink,ink,1,'left',nums)
  stamp(104,21,89)
  c.save();c.setLineDash([5,4])
  c.strokeStyle='#88869b';c.lineWidth=1.5
  c.beginPath();c.moveTo(-148,78);c.lineTo(148,78);c.stroke();end()
  for(let [i,v] of [f.hits,f.perfects,f.bestCombo].entries()){
    const x=(i-1)*96
    text(v,x,104,26,ink,ink,.6,'center',nums)
    text(['撞飞目标','完美下砸','最高连击'][i],x,127,13,'#56566f')
  }
  box(-145,144,290,26,6,'#ffebac')
  text(line,0,157,min(13,277/line.length))
}
function result(){
  const hasVideo=Replay.state!=='idle'
  const k=min((w-2*inset)/392,(h-topGap-bottomGap)/(hasVideo?665:604))
  const x=w*.5,y=(h+topGap-bottomGap)*.5-(hasVideo?31*k:0)
  start(x,y,0,k)
  start(0,-29,-.026)
  report()
  end()
  loud(fresh?'新纪录！':'最远 '+stat.best+' m',0,-255,34,gold,-.064)
  end()
  cta('retry','再飞一次',x-70*k,y+218*k,196*k,57*k,gold,'restart')
  cta('poster','晒战绩',x+107*k,y+218*k,134*k,57*k,milk,'share')
  wheel('home','回到首页','house',x-141*k,y-255*k,21*k)
  if(hasVideo){
    const yy=y+301*k
    if(Replay.state==='done')cta('movie','保存本局录像',x,yy,204*k,43*k,milk,'record',0)
    else marker(Replay.state==='fail'?'本设备录制失败':'正在生成录像…',x,yy,17*k)
  }
}
function showPoster(){
  const buffer=document.createElement('canvas')
  buffer.width=1080;buffer.height=1600
  const original=c
  try{
    c=buffer.getContext('2d')
    c.scale(2.5,2.5)
    renderPoster()
  }finally{
    c=original
  }
  const url=buffer.toDataURL('image/png')
  $('#poster img').src=url;$('#download').href=url
  $('#copyLink').textContent='复制链接'
  $('#poster').hidden=false;screen.inert=true;$('#close').focus()
}
function renderPoster(){
  // Some browsers isolate adjacent files under file://. Keep the development
  // copy exportable, even there. Published and packed games use the full art.
  if(looseFiles)box(0,0,432,640,0,'#0ba7f9')
  else if(img.port)c.drawImage(img.port,0,0,432,768)
  else c.drawImage(img.land,-36,0,1138,640)
  box(0,0,432,640,0,'#0598f53b')
  start(208,72,-.078)
  if(looseFiles)loud('不上班！',0,0,57,gold)
  else c.drawImage(img.logo,-137,-57,274,114)
  end()
  start(216,316,-.035,1.06);report(looseFiles);end()
  start(216,572,-.024)
  box(-191,-48,382,96,12,ink,ink,3)
  text('能飞得比我远吗？',-166,-14,22,gold,gold,.7,'left')
  text('扫码弹射  ·  工位弹射计划',-165,18,15,white,'',0,'left')
  shared=site+'?beat='+flight.meters
  const qr=qrcode(0,'M');qr.addData(shared);qr.make()
  const n=qr.getModuleCount(),sq=85/(n+8)
  box(97,-42.5,85,85,0,white)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    if(qr.isDark(i,j))box(97+(j+4)*sq,-42.5+(i+4)*sq,sq+.15,sq+.15,0,ink)
  }
  end()
}
async function copyLink(){
  const node=$('#copyLink')
  try{
    await navigator.clipboard.writeText('我在《不上班！》飞了 '+flight.meters+' 米，换你试试！ '+shared)
    node.textContent='已复制'
  }catch{
    window.prompt('复制挑战链接',shared)
  }
}
function closePoster(){
  $('#poster').hidden=true;screen.inert=false
}
function modal(){
  const k=min((w-2*inset)/394,(h-topGap-bottomGap)/527,1.52)
  const x=w*.5,y=(h+topGap-bottomGap)*.5
  const pause=overlay==='pause', help=overlay==='help'
  const ph=pause?282:424
  start(x,y,0,k)
  paper(336,ph,pause?'暂停上班':help?'弹射指南':'我的战绩')
  if(pause){
    cat(5,0,-23,104)
  }else if(help){
    const steps=[['按住蓄力，松开弹射','蓄满后松手，起飞更远。'],['看到「砸」就点一下','点屏幕任意处，变红时砸算完美。'],['连续命中 3 次','触发「带薪发疯」，自动撞翻一切。']]
    for(let i=0;i<3;i++){
      const yy=-107+i*78
      if(i===0)cat(0,-111,yy,60)
      if(i===1){star(-111,yy,31,9,.75,.11,red,ink,2.8);loud('砸!',-111,yy,25,gold,-.14)}
      if(i===2)cat(3,-111,yy,63)
      text(steps[i][0],-66,yy-11,18,ink,ink,.72,'left')
      text(steps[i][1],-66,yy+15,12.4,'#484861','',0,'left')
    }
    text('落空扣一颗心。电脑可按空格操作。',0,112,14)
  }else{
    text('最远逃离',0,-118,15)
    text(stat.best+' m',0,-77,46,ink,ink,1.5,'center',nums)
    for(let [i,v] of [stat.runs,stat.boss,stat.coins].entries()){
      let xx=(i-1)*97
      text(v,xx,-25,23,ink,ink,.8,'center',nums)
      text(['弹射次数','撞飞老板','累计鱼币'][i],xx,-1,13,'#4e4c60')
    }
    text('选择尾焰',0,44,16)
    for(let i=0;i<4;i++){
      const xx=(i-1.5)*76,val=[0,20,65,150][i],ok=stat.coins>=val
      start(xx,92)
      oval(0,0,23,23,'#172145',stat.trail===i?red:ink,stat.trail===i?4:1)
      for(let j=0;j<4;j++){
        const z=18-4*j
        path([-z*.5,z*.7,-z*.8,z*.12,-z*.8,-z*.22,-z*.35,-z*.1,z*.55,-z,.3*z,-.34*z,.86*z,-.69*z,.62*z,.54*z,0,z*.85],palettes[i][j])
      }
      if(!ok)oval(0,0,23,23,'#292437a8')
      text(ok?['烈焰','冰蓝','霓虹','彩虹'][i]:val+' 鱼币',0,38,12,ok?ink:'#696980')
      end()
      if(ok)action('trail'+i,'选择尾焰'+(i+1),x+xx*k,y+92*k,57*k,64*k)
    }
  }
  end()
  if(pause){
    cta('resume','继续飞',x,y+80*k,175*k,54*k,gold,'arrow')
    wheel('home','回到首页','house',x-123*k,y+80*k,23*k)
    wheel('retry','再飞一次','restart',x+123*k,y+80*k,23*k)
  }else{
    cta('close',help?'知道了':'收好工牌',x,y+170*k,172*k,44*k,gold)
    wheel('closeModal','关闭','close',x+143*k,y-ph*.5*k+25*k,18*k)
  }
}
function render(){
  if(!w||!h)return
  hits.forEach(o=>{o.visible=false})
  c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round'
  if(mode==='home')cover()
  else if(mode==='end'){
    Scenery.draw(c,w,h,flight.x/10,elapsed,flight.stage,.24)
    Props.floor(c,w,h,h*.845,0,min(w/4,h*.17),elapsed,flight.stage)
  }else world()
  if(overlay||mode==='end'){
    box(0,0,w,h,0,'#11102e9e')
    if(overlay)modal();else result()
  }else if(!holding && (mode==='home'||mode==='play'))topRow()
  for(const [key,item] of hits){
    if(!item.visible || (overlay && ['launch','sound','stats','record','help'].includes(key))){
      item.node.remove();hits.delete(key)
    }
  }
}
function doAction(key){
  SFX.init()
  if(key==='movie'){Replay.download(flight.meters);return}
  if(key==='record'){record=!record;SFX.play('tap');return}
  if(key==='sound'){
    stat.sound=!stat.sound;SFX.mute(!stat.sound);persist()
    SFX.play('tap');return
  }
  if(key==='retry'){
    Replay.discard();charge=1.08;launch();return
  }
  if(key==='pause'){pause();return}
  if(key==='resume'){Replay.pause(false);paused=false;overlay='';SFX.pause(false);SFX.play('tap');return}
  if(key==='home'){
    Replay.discard()
    mode='home';overlay='';paused=false;SFX.music(false);SFX.pause(false)
  }
  if(key==='stats'||key==='help')overlay=key
  if(key==='close'||key==='closeModal')overlay=''
  if(key==='poster')showPoster()
  if(key.startsWith('trail')){stat.trail=+key.slice(5);persist();SFX.play('coin');return}
  SFX.play('tap')
}
function pause(){
  if(mode!=='play')return
  Replay.pause(true)
  paused=true;overlay='pause';held=null;SFX.pause(true)
}
function down(id,key){
  if(held!==null||!$('#poster').hidden)return
  if(key && key!=='launch'){
    doAction(key);render();return
  }
  if(overlay)return
  if(mode==='home'){
    held=id;holding=true;charge=0
    SFX.init();if(record)Replay.start(canvas)
    SFX.play('charge')
  }else if(mode==='play'&&!paused)flight.dive()
}
function up(id,cancel=false){
  if(held!==id)return
  held=null
  if(holding){
    holding=false
    if(cancel){Replay.discard();charge=0;SFX.cutCharge()}
    else if(mode==='home'){record=false;launch()}
  }
}
function bind(){
  screen.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    e.preventDefault()
    screen.setPointerCapture(e.pointerId)
    down(e.pointerId,e.target.dataset.key)
  })
  screen.addEventListener('pointerup',e=>up(e.pointerId))
  screen.addEventListener('pointercancel',e=>up(e.pointerId,true))
  screen.addEventListener('lostpointercapture',e=>up(e.pointerId,true))
  screen.addEventListener('contextmenu',e=>e.preventDefault())
  screen.addEventListener('click',e=>{
    if(e.detail===0&&e.target.dataset.key){down('key',e.target.dataset.key);up('key')}
  })
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Escape'||e.code==='KeyP'){
      if(!$('#poster').hidden)return closePoster()
      if(overlay)doAction(paused?'resume':'close')
      else pause()
    }else if(e.code==='Space'||e.code==='Enter'||e.code==='ArrowDown'){
      if(!$('#poster').hidden)return
      e.preventDefault()
      const focused=document.activeElement.dataset?.key
      if(focused){down('key',focused);document.activeElement.blur()}
      else if(overlay)doAction(paused?'resume':'close')
      else if(mode==='end')doAction('retry')
      else down('key')
    }else if(e.code==='KeyM')doAction('sound')
  })
  addEventListener('keyup',e=>{if(['Space','Enter','ArrowDown'].includes(e.code))up('key')})
  function interrupt(){if(held!==null)up(held,true);pause()}
  addEventListener('blur',interrupt)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){interrupt();SFX.pause(true)}
    else if(!paused)SFX.pause(false)
  })
  addEventListener('resize',resize)
  $('#close').onclick=closePoster
  $('#copyLink').onclick=copyLink
}
async function load(){
  const loadArt=key=>progressiveImage('assets/'+assets[key],bitmap=>{img[key]=bitmap})
  await Promise.all([loadArt(coverKey),loadArt('logo'),loadArt('cat'),Props.load()])
  const extras=Promise.all([Scenery.load(),loadArt('boss'),loadArt(coverKey==='port'?'land':'port')])
  if(globalThis.ASSETS)await extras
  else extras.catch(()=>{}) // Local fallback art is used while nonessential files are unavailable.
  SFX.mute(!stat.sound)
  resize();bind();render();$('#boot').hidden=true
  let last=performance.now(),carry=0
  function frame(now){
    carry+=clamp((now-last)/1000,0,.085);last=now
    while(carry>=1/120){step(1/120);carry-=1/120}
    render()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
load().catch(e=>{
  console.error(e)
  $('#boot span').textContent='加载中断，点此重新上岗'
  $('#boot').onclick=()=>location.reload()
})
})()
