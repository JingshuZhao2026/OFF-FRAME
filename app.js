const $=id=>document.getElementById(id)
const promptBox=document.querySelector('dialog')
const statusLine=$('status')
const sounds=[
 'jtwayne-old-skool-piano-495397.mp3',
 'dragon-studio-cartoon-hyena-laugh-487674.mp3',
 'mightuser-gentle-ocean-waves-3-300839.mp3',
 'universfield-cow-moo-122255.mp3',
 'chrysalyn-sports-car-acceleration-and-driving-away-562433.mp3'
]
const audio=new Audio()
audio.volume=.32
let queue=[],timer,playing=false,asked=false,offered=false,round=0
function stop(){
 clearTimeout(timer);round++;audio.pause();playing=false
 $('long').hidden=true;$('music').textContent='＋ Sound'
}
function next(){
 stop()
 if(!queue.length)return
 playing=true
 $('music').textContent='■ Stop sound'
 audio.src='media/'+queue.pop()
 asked=false
 let ticket=round
 timer=setTimeout(()=>{
   if(ticket===round)audio.play().catch(()=>{
     if(ticket===round){stop();statusLine.textContent='Playback blocked · try Sound again'}
   })
 },3000+Math.random()*2000)
}
audio.onended=()=>{if(playing)next()}
audio.ontimeupdate=()=>{
 if(playing&&!asked&&audio.duration>15&&audio.currentTime>=15){
  asked=true
  $('long').hidden=false
  $('skip').textContent=queue.length?'Next sound':'End sound'
 }
}
$('keep').onclick=()=>$('long').hidden=true
$('skip').onclick=next
function offer(){offered=true;promptBox.showModal()}
$('music').onclick=()=>playing?stop():offer()
$('no').onclick=()=>promptBox.close()
let mouse=true,x=-500,y=-500,last=0,seen=false,ready=false
function point(a,b){
 x=a;y=b;last=performance.now();seen=true
 $('eye').style.left=x+'px';$('eye').style.top=y+'px'
}
onpointermove=e=>{if(mouse)point(e.clientX,e.clientY)}
$('cam').onclick=async()=>{
 if(!mouse){location.reload();return}
 if(!window.isSecureContext||location.protocol==='file:'){
  statusLine.textContent='Use localhost or HTTPS for camera mode';return
 }
 stop();$('cam').disabled=true;statusLine.textContent='Starting camera…'
 try{
  await webgazer.saveDataAcrossSessions(false).showPredictionPoints(false).showVideo(false)
  .setGazeListener(d=>{if(d&&!mouse)point(d.x,d.y)}).begin()
  webgazer.removeMouseEventListeners()
  mouse=false;seen=false;$('cal').hidden=false
  let i=0
  function locate(){
   $('dot').style.left=[12,50,88][Math.floor(i/3)%3]+'%'
   $('dot').style.top=[17,50,85][Math.floor(i/9)]+'%'
   $('dot').textContent=3-i%3
  }
  locate()
  $('dot').onclick=()=>{
   let r=$('dot').getBoundingClientRect()
   webgazer.recordScreenPosition(r.x+r.width/2,r.y+r.height/2,'click')
   if(++i<27)return locate()
   $('cal').hidden=true;ready=true;offered=false
   $('cam').textContent='Exit gaze';statusLine.textContent='Gaze estimate · Stay 0.2s to animate'
  }
 }catch(e){statusLine.textContent='Camera unavailable · pointer preview';console.warn(e)}
 $('cam').disabled=false
}
$('cancel').onclick=()=>location.reload()

new p5(p=>{
 const dwellMs=200
 let entered=0, fired=false
 let start,target,roll,hit,run,peek,angle
 function reset(){
  stop();offered=false;start=null;if(target)$(target).classList.remove('active');target='';angle=0
  roll=hit=run=peek=-1e6
 }
 $('reset').onclick=reset
 p.setup=()=>{
  p.noCanvas();reset()
  for(let n=1;n<=5;n++){
   let b=document.createElement('button');b.textContent=n
   b.onclick=()=>{queue=p.shuffle(sounds.slice()).slice(0,n);promptBox.close();next()}
   $('choices').append(b)
  }
 }
 const frac=v=>Math.min(1,Math.max(0,v))
 const ease=v=>.5-.5*Math.cos(Math.PI*frac(v))
 function place(id,a,b,w,rotation=0){
  Object.assign($(id).style,{left:a+'px',top:b+'px',width:w+'px',transform:'translate(-50%,-50%) rotate('+rotation+'deg)'})
 }
 p.draw=()=>{
  let t=p.millis(),A=$('warm').getBoundingClientRect(),B=$('cold').getBoundingClientRect()
  let W=innerWidth,H=innerHeight,w=A.width*.125
  let active=seen&&(mouse||performance.now()-last<350)&&$('cal').hidden&&!promptBox.open&&$('long').hidden
  $('eye').hidden=!active
  if(!mouse&&!ready)start=null
  if(active&&start===null)start=t
  if(!offered&&active&&t-start>20000&&t-hit>3500&&t-run>2700)offer()
  if(t-hit>=3800)hit=-1e6
  if(t-run>=3400)run=-1e6
  if(t-roll>=2400&&hit<0)roll=-1e6
  const appleX=A.x+A.width*.33,appleY=A.y+A.height*.747
  const starX=A.x+A.width*.79,starY=A.y+A.height*.17
  const runnerX=B.x+B.width*.46,runnerY=B.y+B.height*.34
  const moonX=B.x+B.width*.854,moonY=B.y+B.height*.272
  // Keep trigger areas at home so a returning object cannot trigger itself.
  const face=$('face').getBoundingClientRect()
  let nearest='',best=Infinity
  function zone(id,cx,cy,r){
   let d=Math.hypot(x-cx,y-cy)
   if(active&&d<Math.max(mouse?32:64,r)&&d<best){best=d;nearest=id}
  }
  zone('star',starX,starY,w*.72)
  zone('apple',appleX,appleY,w*.62)
  zone('runner',runnerX,runnerY,B.width*.08)
  zone('moon',moonX,moonY,B.width*.088)
  zone('face',face.x+face.width/2,Math.min(H-25,face.y+face.height/2),Math.max(58,face.width*.36))
  if(nearest!==target){
   if(target)$(target).classList.remove('active')
   target=nearest
   entered=t;fired=false
   if(target){
    const el=$(target)
    el.classList.add("active")
    el.animate([{scale:"1"},{scale:"1.18",offset:.38},{scale:"1"}],{duration:320,easing:"ease-out"})
   }
  }
  if(target&&!fired&&t-entered>=dwellMs&&(mouse||performance.now()-last<=t-entered)){
   fired=true
   if(target==='runner'&&run<0)run=t
   if(target==='star'&&hit<0)hit=t
   if(target==='apple'&&hit<0&&roll<0)roll=t
  }
  if(fired&&target==='face')peek=t
  $('face').classList.toggle('up',t-peek<1700)
  if(fired&&target==='moon')angle=(angle+p.deltaTime*.025)%360
  else angle*=Math.exp(-p.deltaTime/220)
  place('moon',moonX,moonY,B.width*.14,angle)
  // Roll out and back. A star strike interrupts the roll.
  let elapsed=(hit>0?hit:t)-roll
  let f=ease(elapsed/1200)-ease((elapsed-1200)/1200)
  let ax=appleX+A.width*.43*f,ay=appleY+A.height*.054*f
  let sx=starX,sy=starY
  let flight=frac((t-hit)/870),fall=hit>0?frac((t-hit-870)/1650):0
  if(hit>0){
   sx+=(ax-sx)*flight;sy+=(ay-sy)*flight-80*Math.sin(Math.PI*flight)
   let ground=.958*H-w/2
   ax+=(.538*W-ax)*(1-(1-fall)**2)
   ay=fall<.55?ay+(ground-ay)*(fall/.55)**2:ground-40*Math.abs(Math.sin((fall-.55)*Math.PI*2/.45))*(1-fall)/.45
  }
  let back=hit>0?ease((t-hit-3000)/800):0
  place('apple',ax+(appleX-ax)*back,ay+(appleY-ay)*back,w,(360*f+fall*690)*(1-back))
  place('star',sx+(starX-sx)*back,sy+(starY-sy)*back,w*1.15)
  let v=frac((t-run)/2400)-ease((t-run-2750)/650)
  place('runner',runnerX-B.width*.24*v,runnerY+B.height*.32*v-4*Math.abs(Math.sin(v*10*Math.PI)),B.width*.128,6*Math.sin(v*20*Math.PI))
 }
})
