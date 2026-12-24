const $ = (id) => document.getElementById(id)
const promptBox = document.querySelector('dialog')
const statusLine = $('status')
const sounds = [
  'jtwayne-old-skool-piano-495397.mp3',
  'dragon-studio-cartoon-hyena-laugh-487674.mp3',
  'mightuser-gentle-ocean-waves-3-300839.mp3',
  'universfield-cow-moo-122255.mp3',
  'chrysalyn-sports-car-acceleration-and-driving-away-562433.mp3',
]
const audio = new Audio()
audio.volume = 0.32
let queue = [], timer, playing = false, asked = false, offered = false, round = 0

// Sound controls
function stop() {
  clearTimeout(timer)
  round++
  audio.pause()
  playing = false
  $('long').hidden = true
  $('music').textContent = '＋ Sound'
}
function next() {
  stop()
  if (!queue.length) return
  playing = true
  $('music').textContent = '■ Stop sound'
  audio.src = 'media/' + queue.pop()
  asked = false
  let ticket = round
  timer = setTimeout(
    () => {
      if (ticket === round)
        audio.play().catch(() => {
          if (ticket === round) {
            stop()
            statusLine.textContent = 'Playback blocked · try Sound again'
          }
        })
    },
    3000 + Math.random() * 2000,
  )
}
audio.onended = () => {
  if (playing) next()
}
audio.ontimeupdate = () => {
  if (playing && !asked && audio.duration > 15 && audio.currentTime >= 15) {
    asked = true
    $('long').hidden = false
    $('skip').textContent = queue.length ? 'Next sound' : 'End sound'
  }
}
$('keep').onclick = () => ($('long').hidden = true)
$('skip').onclick = next
function offer() {
  offered = true
  promptBox.showModal()
}
$('music').onclick = () => (playing ? stop() : offer())
$('no').onclick = () => promptBox.close()

// Mouse and gaze coordinates
let mouse = true
let x = -500
let y = -500
let last = 0
let seen = false
let ready = false
let hideEye = false
// Press H to show or hide the eye
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'h' && !e.repeat && !e.ctrlKey && !e.metaKey) { hideEye = !hideEye }
})
// Smooth gaze movement
function point(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return
  const now = performance.now()
  const dt = now - last
  // Smooth small errors but respond quickly to large shifts
  const weight = mouse || !seen || dt > 300 ? 1
    : Math.hypot(a - x, b - y) > 145 ? 0.82
    : 1 - Math.exp(-dt / 90)
  x += (a - x) * weight
  y += (b - y) * weight
  last = now
  seen = true
  $('eye').style.left = x + 'px'
  $('eye').style.top = y + 'px'
}
onpointermove = (e) => {
  if (mouse) point(e.clientX, e.clientY)
}

// WebGazer setup
$('cam').onclick = async () => {
  if (!mouse) {
    location.reload()
    return
  }
  if (!window.isSecureContext || location.protocol === 'file:') {
    statusLine.textContent = 'Use localhost or HTTPS for camera mode'
    return
  }
  stop()
  $('cam').disabled = true
  statusLine.textContent = 'Starting camera…'
  try {
    await webgazer
      .saveDataAcrossSessions(false)
      .showPredictionPoints(false)
      .showVideo(false)
      .setGazeListener((d) => {
        if (d && !mouse) point(d.x, d.y)
      })
      .begin()
    webgazer.removeMouseEventListeners()
    mouse = false
    seen = false
    $('cal').hidden = false

    // 13-point calibration
    const A = $('warm').getBoundingClientRect()
    const B = $('cold').getBoundingClientRect()

    // Original nine calibration points
    const points = [17, 50, 85].flatMap(y =>
      [12, 50, 88].map(x => [
        innerWidth * x / 100,
        innerHeight * y / 100
      ])
    )

    // Additional points at interactive elements
    points.push(
      // Apple
      [A.x + A.width * 0.33, A.y + A.height * 0.747],

      // Star
      [A.x + A.width * 0.79, A.y + A.height * 0.17],

      // Running man
      [B.x + B.width * 0.46, B.y + B.height * 0.34],

      // Moon
      [B.x + B.width * 0.854, B.y + B.height * 0.272]
    )

    let i = 0
    let allowClick = 0

    function locate() {
      allowClick = performance.now() + (i % 3 === 0 ? 450 : 240)

      const [x, y] = points[Math.floor(i / 3)]

      $('dot').style.left = x + 'px'
      $('dot').style.top = y + 'px'
      $('dot').textContent = 3 - (i % 3)
    }

    locate()

    $('dot').onclick = () => {
      if (performance.now() < allowClick) return

      let r = $('dot').getBoundingClientRect()

      webgazer.recordScreenPosition(
        r.x + r.width / 2,
        r.y + r.height / 2,
        'click'
      )

      if (++i < points.length * 3) return locate()

      $('cal').hidden = true
      ready = true
      offered = false
      $('cam').textContent = 'Exit gaze'
      statusLine.textContent = 'Gaze · H to toggle eye · Stay 0.2s'
    }
  } catch (e) {
    statusLine.textContent = 'Camera unavailable · pointer preview'
    console.warn(e)
  }
  $('cam').disabled = false
}
$('cancel').onclick = () => location.reload()
    
// p5.js animation
new p5((p) => {
  // Gaze duration in milliseconds
  const dwellMs = 200
  let outside = 0
  let entered = 0
  let fired = false
  let start, target, roll, hit, run, peek, angle

  // Reset the scene
  function reset() {
    stop()
    offered = false
    start = null
    if (target) { $(target).classList.remove('active') }
    target = ''
    angle = 0
    roll = hit = run = peek = -1e6
  }
  $('reset').onclick = reset
  p.setup = () => {
    p.noCanvas()
    reset()
    // Choose how many sounds to play
    for (let n = 1; n <= 5; n++) {
      let b = document.createElement('button')
      b.textContent = n
      b.onclick = () => {
        queue = p.shuffle(sounds.slice()).slice(0, n)
        promptBox.close()
        next()
      }
      $('choices').append(b)
    }
  }
  const frac = (v) => Math.min(1, Math.max(0, v))
  const ease = (v) => 0.5 - 0.5 * Math.cos(Math.PI * frac(v))

  // Position and rotate objects
  function place(id, a, b, w, rotation = 0) {
    Object.assign($(id).style, {
      left: a + 'px',
      top: b + 'px',
      width: w + 'px',
      transform: 'translate(-50%,-50%) rotate(' + rotation + 'deg)',
    })
  }
  p.draw = () => {
    let t = p.millis()
    let A = $('warm').getBoundingClientRect()
    let B = $('cold').getBoundingClientRect()
    let W = innerWidth
    let H = innerHeight
    let w = A.width * 0.125
    let active =
      seen && (mouse || performance.now() - last < 350) && $('cal').hidden && !promptBox.open && $('long').hidden
    $('eye').hidden = !active || hideEye
    if (!mouse && !ready) start = null
    if (active && start === null) start = t
    // Offer sound after 20 seconds
    if (!offered && active && t - start > 20000 && t - hit > 3500 && t - run > 2700) { offer() }
    // Return objects to their original positions
    if (t - hit >= 3800) hit = -1e6
    if (t - run >= 3400) run = -1e6
    if (t - roll >= 2400 && hit < 0) roll = -1e6
    // Original positions
    const appleX = A.x + A.width * 0.33
    const appleY = A.y + A.height * 0.747
    const starX = A.x + A.width * 0.79
    const starY = A.y + A.height * 0.17
    const runnerX = B.x + B.width * 0.46
    const runnerY = B.y + B.height * 0.34
    const moonX = B.x + B.width * 0.854
    const moonY = B.y + B.height * 0.272
    const face = $('face').getBoundingClientRect()
    let nearest = ''
    let best = Infinity
    let inside = false

    // Larger detection areas for eye tracking
    function zone(id, cx, cy, r) {
      let d = Math.hypot(x - cx, y - cy)
      const radius = mouse ? Math.max(32, r) : Math.max(id === 'star' ? 94 : 76, r)
      if (active && id === target && d < radius + (mouse ? 0 : 20)) { inside = true }
      if (active && d < radius && d < best) {
        best = d
        nearest = id
      }
    }
    zone('star', starX, starY, w * 0.72)
    zone('apple', appleX, appleY, w * 0.62)
    zone('runner', runnerX, runnerY, B.width * 0.08)
    zone('moon', moonX, moonY, B.width * 0.088)
    zone('face', face.x + face.width / 2, Math.min(H - 25, face.y + face.height / 2), Math.max(58, face.width * 0.36))
    // Allow brief gaze tracking errors
    if (inside) nearest = target
    if (!mouse && active && target && !nearest) {
      if (!outside) outside = t
      if (t - outside < 125) { nearest = target }
    } else {
      outside = 0
    }
    // Enlarge an object when the gaze passes over it
    if (nearest !== target) {
      if (target) { $(target).classList.remove('active') }
      target = nearest
      entered = t
      fired = false
      if (target) {
        const el = $(target)
        el.classList.add('active')
        el.animate([{ scale: '1' }, { scale: '1.18', offset: 0.38 }, { scale: '1' }], {
          duration: 320,
          easing: 'ease-out',
        })
      }
    }

    // Trigger the complete animation after 0.2 seconds
    if (
      target &&
      inside &&
      !fired &&
      t - entered >= dwellMs &&
      (mouse || performance.now() - last <= t - entered - dwellMs)
    ) {
      fired = true
      if (target === 'runner' && run < 0) { run = t }
      if (target === 'star' && hit < 0) { hit = t }
      if (target === 'apple' && hit < 0 && roll < 0) { roll = t }
    }
    // Face animation
    if (fired && target === 'face') { peek = t }
    $('face').classList.toggle('up', t - peek < 1700)
    // Moon rotation
    if (fired && target === 'moon') {
      angle = (angle + p.deltaTime * 0.025) % 360
    } else {
      angle *= Math.exp(-p.deltaTime / 220)
    }
    place('moon', moonX, moonY, B.width * 0.14, angle)

    // Apple rolling animation
    let elapsed = (hit > 0 ? hit : t) - roll
    let f = ease(elapsed / 1200) - ease((elapsed - 1200) / 1200)
    let ax = appleX + A.width * 0.43 * f
    let ay = appleY + A.height * 0.054 * f
    let sx = starX
    let sy = starY
    // Star and apple collision
    let flight = frac((t - hit) / 870)
    let fall = hit > 0 ? frac((t - hit - 870) / 1650) : 0
    if (hit > 0) {
      sx += (ax - sx) * flight
      sy += (ay - sy) * flight - 80 * Math.sin(Math.PI * flight)
      let ground = 0.958 * H - w / 2
      ax += (0.538 * W - ax) * (1 - (1 - fall) ** 2)
      ay =
        fall < 0.55
          ? ay + (ground - ay) * (fall / 0.55) ** 2
          : ground - (40 * Math.abs(Math.sin(((fall - 0.55) * Math.PI * 2) / 0.45)) * (1 - fall)) / 0.45
    }
    // Return apple and star
    let back = hit > 0 ? ease((t - hit - 3000) / 800) : 0
    place('apple', ax + (appleX - ax) * back, ay + (appleY - ay) * back, w, (360 * f + fall * 690) * (1 - back))
    place('star', sx + (starX - sx) * back, sy + (starY - sy) * back, w * (mouse ? 1.15 : 1.36))
    // Businessman running down the stairs
    let v = frac((t - run) / 2400) - ease((t - run - 2750) / 650)
    place(
      'runner',
      runnerX - B.width * 0.24 * v,
      runnerY + B.height * 0.32 * v - 4 * Math.abs(Math.sin(v * 10 * Math.PI)),
      B.width * 0.128,
      6 * Math.sin(v * 20 * Math.PI),
    )
  }
})
