// The simulation uses world units, independent of screen size and frame rate.
(() => {
  'use strict'
  const gravity = 15.6
  const order = ['clock', 'meeting', 'boss', 'desk', 'kpi', 'bed']
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
  const gifts = [15, 35, 60, 90]
  const feverTime = 2.45
  const words = {
    clock: ['撤回周一！', '闹钟闭嘴！', '睡到自然醒！'],
    desk: ['工位退订！', '电脑放假！', '删除工位！'],
    meeting: ['散会！', '有事发字！', '拒绝早会！'],
    boss: ['老板已读！', '饼你自己吃！', '给老板放假！'],
    kpi: ['拒绝内卷！', '指标归零！', '已读乱回！'],
    bed: ['带薪补觉！', '躺赢！', '再睡五分钟！']
  }
  class Flight {
    constructor(power = 1, seed = Date.now(), emit = () => {}) {
      this.emit = emit
      this.seed = seed >>> 0
      this.power = clamp(power, 0, 1)
      this.hearts = 3
      this.x = this.y = this.time = this.air = this.hits = this.combo = 0
      this.perfects = this.streak = this.coins = this.frenzies = this.bosses = 0
      this.bestCombo = this.freeze = this.fever = this.round = this.grade = 0
      this.nextCall = 996
      this.calls = this.rejects = 0
      this.takeoff = true
      this.mode = 'fly'
      this.pickups = []
      this.litter = []
      this.bounce()
    }
    rand() {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
      return this.seed / 4294967296
    }
    get meters() { return Math.floor(this.x * 10) }
    get stage() { return clamp((this.x - 45) / 25, 0, 1) + clamp((this.x - 99.6) / 30, 0, 1) }
    get difficulty() { return Math.min(1, this.x / 320) }
    get gap() { return this.target ? this.target.x - this.x : Infinity }
    get center() { return this.v * .16 }
    get radius() { return this.v * (.235 - this.difficulty * .098) }
    get ready() { return this.mode === 'fly' && Math.abs(this.gap - this.center) <= this.radius }
    get perfect() { return this.ready && Math.abs(this.gap - this.center) < this.radius * .37 }
    get canDive() { return this.mode === 'fly' && !this.freeze && this.air >= .34 }
    // The first two attack windows slow time to teach the one-button rhythm.
    get rate() {
      if (this.mode !== 'fly') return 1
      if (this.ready && this.round < 2) return this.round ? .72 : .45
      if (this.round === 0 && this.gap < this.v * .66 && this.gap > 0) return .8
      return this.ready && this.hearts === 1 ? .84 : 1
    }
    bounce(kind) {
      this.mode = 'fly'
      this.air = 0
      this.y = this.takeoff ? .14 : .21
      const d = this.difficulty
      this.v = this.takeoff ? 6.8 + this.power * 2.65 : 7.85 + 4.35 * d + Math.min(1.55, this.combo * .23) + (this.grade === 2 ? .55 : 0)
      this.vy = this.takeoff ? 10.6 + this.power * 1.82 : (kind === 'bed' ? 13.1 : 11.75 + this.rand() * .78)
      const r = this.round
      let span = r === 0 ? 1.18 : r === 1 ? 1.27 : 1.08 + this.rand() * .3 - .26 * d
      if (this.vy > 13) span += .12
      const type = r < 3 ? order[r] : r % 6 === 2 ? 'boss' : order[[0,1,3,4,5][Math.floor(this.rand()*5)]]
      this.target = { x: this.x + span * this.v, kind: type }
      // Fish form short arcs you can actually fly through. A later rocket is a choice
      // between staying aloft for an extra boost and a safer, earlier attack.
      const count = (r % 3 === 2) ? 4 : 3
      for (let i = 0; i < count; i++) {
        const a = (.27 + i * .125) * span
        this.pickups.push({ x: this.x + a * this.v, y: this.y + a * (this.vy - gravity * .5 * a) + .67, kind: 'coin' })
      }
      if (r % 9 === 6 && this.combo < 3) {
        const a = span - .065
        this.pickups.push({ x: this.x + a * this.v, y: this.y + a * (this.vy - gravity * .5 * a) + .55, kind: 'rocket' })
      }
    }
    incoming() {
      this.mode = 'call'
      this.calls++
      this.nextCall += 1992
      this.callMax = Math.min(10, 5 + this.calls)
      this.taps = 0
      this.left = 3.6
      this.emit('call')
    }
    dive() {
      if (this.mode === 'call') {
        this.taps++
        this.emit('tap')
        if(this.taps >= this.callMax){
          this.rejects++
          this.round++
          this.boost()
          this.emit('reject')
        }
        return true
      }
      if (!this.canDive) return false
      this.grade = this.perfect ? 2 : this.ready ? 1 : 0
      this.origin = {x:this.x, y:this.y}
      this.diveTime = .135 + this.y * .013
      this.destination = this.grade ? Math.max(this.x, this.target.x) : this.x + this.v * .105
      this.spent = 0
      this.mode = 'dive'
      this.emit('dive')
      return true
    }
    discard() {
      if (this.target && this.gap < 0) this.litter.push(this.target)
      this.pickups = this.pickups.filter(p => p.x < this.x)
      this.target = null
    }
    hit() {
      const kind = this.target.kind
      this.hits++
      this.combo++
      if (kind === 'boss') this.bosses++
      if (this.grade === 2) this.perfects++
      this.bestCombo = Math.max(this.combo, this.bestCombo)
      this.streak++
      this.target = null
      this.freeze = this.grade === 2 ? .092 : .068
      this.emit('hit', { kind, text: words[kind][Math.floor(this.rand()*3)], perfect:this.grade === 2 })
      this.round++
      this.takeoff = false
      if (this.streak === 3) return this.boost()
      this.bounce(kind)
    }
    miss() {
      const reason = this.mode === 'call' ? 'call' : this.gap > this.center ? 'early' : this.mode === 'dive' ? 'late' : 'skip'
      this.hearts--
      this.takeoff = false
      this.combo = this.streak = this.grade = 0
      this.freeze = .115
      this.y = 0
      this.discard()
      if (!this.hearts) {
        this.mode = 'land'
        this.emit('land', reason)
        return
      }
      this.emit('miss', reason)
      this.round++
      this.bounce()
    }
    boost() {
      this.discard()
      this.streak = 0
      this.frenzies++
      this.mode = 'fever'
      this.fever = feverTime
      this.v = 17.5 + this.difficulty * 5
      this.feverStart = this.y
      this.emit('fever')
      for (let i = 0; i < 5; i++) {
        const t = .42 + i * .424
        this.litter.push({x:this.x + this.v * t, kind:['desk','clock','meeting','kpi','boss'][i], crash:true})
        for(let n=0;n<2;n++) {
          const a = t - .18 + n*.105
          this.pickups.push({x:this.x + this.v * a, y:1.4 + .46*Math.sin(8*a), kind:'coin'})
        }
      }
    }
    step(delta) {
      if (this.mode === 'land') return
      if (this.mode === 'call') {
        const bell = Math.ceil(this.left)
        this.left -= delta
        if(this.left <= 0) this.miss()
        else if(Math.ceil(this.left)<bell)this.emit('ring')
        return
      }
      if (this.freeze > 0) { this.freeze = Math.max(0, this.freeze - delta); return }
      const dt = delta * this.rate
      this.time += dt
      if (this.mode === 'fever') {
        this.x += this.v * dt
        this.fever -= dt
        const a = feverTime - this.fever
        this.y = .66 + .46 * Math.sin(8*a) + (this.feverStart-.66)*Math.max(0,1-a*5)
        for(const item of this.litter) if(item.crash && item.x <= this.x+.58){
          item.gone = true
          this.hits++
          if (item.kind === 'boss') this.bosses++
          this.emit('crash',item)
        }
        if(this.fever<=0){
          this.fever = this.grade = 0
          this.bounce()
          this.emit('again')
        }
      } else if(this.mode === 'dive') {
        this.spent += dt
        const k = Math.min(1, this.spent / this.diveTime)
        this.x = this.origin.x + k * (this.destination - this.origin.x)
        this.y = this.origin.y * (1 - k*k)
        if(k===1) this.grade ? this.hit() : this.miss()
      } else {
        this.air += dt
        this.x += this.v * dt
        this.y += (this.vy - gravity * .5 * dt) * dt
        this.vy -= gravity * dt
        if (this.y <= 0) this.miss()
      }
      if(this.mode==='land') return
      for(const item of this.pickups){
        const dx = item.x - this.x, dy = item.y - this.y - .68
        if(Math.abs(dx) < .56 && Math.abs(dy) < 1.04){
          item.gone = true
          if (item.kind === 'rocket') {
            if (this.mode === 'dive') continue
            this.round++
            this.takeoff=false
            this.boost()
            break
          }
          this.coins++
          if (this.hearts < 3 && gifts.includes(this.coins)) {
            this.hearts++
            this.emit('heart')
          }
          this.emit('fish',item)
        }
      }
      this.pickups = this.pickups.filter(p => !p.gone && p.x > this.x-6)
      this.litter = this.litter.filter(p => !p.gone && p.x > this.x-6)
      if(this.mode === 'fly' && this.meters >= this.nextCall && !this.freeze) {
        this.incoming()
        return
      }
      const marker = this.meters >= 500 ? 1 : 0
      if (marker > (this.marker || 0)) {
        this.marker=marker
        this.emit('milestone',marker)
      }
    }
  }
  Flight.feverTime = feverTime
  globalThis.Flight = Flight
})()
