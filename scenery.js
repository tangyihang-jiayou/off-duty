// All distances here are measured in screen heights, independent of the device.
(() => {
  'use strict';

  const plates = {};
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  let ready;

  // Crossfade the star field at the join. Mirroring the sky would
  // make a second copy of the ringed planet next to the first.
  function orbit(source) {
    const layer = document.createElement('canvas');
    const pad = Math.round(66 * source.width / 1983);
    const w = layer.width = source.width - pad, h = layer.height = source.height;
    const ctx = layer.getContext('2d');
    ctx.drawImage(source, w, 0, pad, h, 0, 0, pad, h);
    ctx.globalCompositeOperation = 'destination-in';
    const blend = ctx.createLinearGradient(0, 0, pad, 0);
    blend.addColorStop(0, '#fff');
    blend.addColorStop(1, '#fff0');
    ctx.fillStyle = blend;
    ctx.fillRect(0, 0, pad, h);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(source, 0, 0);

    // Anchor Earth's curved limb to the camera. As the stars drift, the
    // player still sees a single planet even on an ultrawide display.
    const limb = plates.earth = document.createElement('canvas');
    limb.width = source.width;
    const horizon = Math.round(558 * source.height / 793);
    limb.height = source.height - horizon;
    const e = limb.getContext('2d');
    e.drawImage(source, 0, -horizon);
    e.globalCompositeOperation = 'destination-in';
    const haze = e.createLinearGradient(0, 0, 0, 31);
    haze.addColorStop(0, '#fff0');
    haze.addColorStop(1, '#fff');
    e.fillStyle = haze;
    e.fillRect(0, 0, limb.width, limb.height);
    return layer;
  }

  // The same skyline at golden hour. Bake the colour ramp once instead of
  // applying CSS-style image filters to every frame on mobile.
  function duskCity(source) {
    const layer = document.createElement('canvas');
    const w = layer.width = source.width, h = layer.height = source.height;
    const ctx = layer.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#ca5392');
    gradient.addColorStop(.45, '#ff9561');
    gradient.addColorStop(.8, '#9d568d');
    gradient.addColorStop(1, '#633b88');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .32;
    ctx.drawImage(source, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(source, 0, 0);
    return layer;
  }

  function load() {
    return ready ||= Promise.all(['blue', 'city', 'dusk', 'cosmos'].map(async key => {
      const path = 'assets/world/' + key + '.webp';
      try {
        await progressiveImage(path, image => {
          plates[key] = key === 'cosmos' ? orbit(image) : image;
          if (key === 'city') plates.sunlit = duskCity(image);
        });
      } catch (err) {
        console.warn('Could not load the skyline layer', path, err);
      }
    }));
  }

  // Shared tile boundaries are snapped to physical pixels to prevent vertical
  // hairlines on fractional-DPR devices. Only draw what intersects the viewport.
  function panorama(c, img, w, height, top, center, alpha, dpr, scaleX = 1) {
    if (!img || alpha <= 0) return;
    const city = img === plates.city || img === plates.sunlit;
    const tile = height * img.width / img.height * scaleX;
    const offset = center * tile - w / 2;
    c.save();
    c.globalAlpha *= Math.min(1, alpha);
    for (let i = Math.floor(offset / tile); i * tile - offset < w; ++i) {
      const x0 = Math.round((i * tile - offset) * dpr) / dpr;
      const x1 = Math.round(((i + 1) * tile - offset) * dpr) / dpr;
      if (city) {
        // Adjacent city tiles meet at the apex of two glass roofs, with
        // landmarks farther apart than a normal landscape viewport.
        c.drawImage(img, 64, 0, 1920, img.height, x0, top, x1 - x0, height);
      } else if (img === plates.cosmos) {
        c.drawImage(img, 0, 0, img.width, 606, x0, top, x1 - x0, height * .764);
      } else if (i & 1) {
        c.save();
        c.translate(x1, top);
        c.scale(-1, 1);
        c.drawImage(img, 0, 0, x1 - x0, height);
        c.restore();
      } else {
        c.drawImage(img, x0, top, x1 - x0, height);
      }
    }
    if (img === plates.cosmos) {
      const width = Math.max(2.29 * height, w * 1.08);
      c.drawImage(plates.earth, (w - width) / 2, top + height * .625, width, height * .54);
    }
    c.restore();
  }

  function birds(c, aspect, scroll, t, night, rise) {
    const span = 1.65;
    const phase = (t * .06 - scroll * .13 + .71) % span;
    c.save();
    c.fillStyle = '#215ca5';
    c.globalAlpha *= .57 * (1 - night);
    for (let x = phase - span; x < aspect + .14; x += span) {
      if (x < -.08) continue;
      for (let i = 0; i < 5; ++i) {
        const dy = (i % 2 ? -.018 : .015) * i;
        const y = .27 + .062 * Math.sin(t * .54 + i * .09) + rise * .15 + dy;
        const wing = 2 + Math.sin(t * 6 + i * 1.94) * 2.5;
        const size = .00155 - .0001 * i;
        c.save();
        c.translate(x - i * .022, y);
        c.scale(size, size);
        c.rotate(-.29 + .28 * Math.sin(i + t * .8));
        c.beginPath();
        c.moveTo(-9, -wing);
        c.quadraticCurveTo(-3, -wing, 0, 0);
        c.quadraticCurveTo(4, -wing - 1, 9, -wing);
        c.quadraticCurveTo(4, -wing + 1, 0, 1.6);
        c.quadraticCurveTo(-4, -wing + 1, -9, -wing);
        c.fill();
        c.restore();
      }
    }
    c.restore();
  }

  function starlight(c, aspect, scroll, t, night, rise) {
    c.save();
    c.globalAlpha *= night;
    c.fillStyle = '#fffad6';
    for (let i = 0; i < 46; ++i) {
      const x = (i * 2.13 - scroll * .063) % 2.8;
      const y = (i * 1.132 % .68) + .052 + rise * .04;
      const light = .002 + .005 * Math.sin(t * 3.7 + i * 11);
      if (light <= 0) continue;
      for (let u = x < 0 ? x + 2.8 : x; u <= aspect; u += 2.8) {
        c.beginPath();
        c.moveTo(u, y - light);
        c.lineTo(u + light * .19, y - light * .16);
        c.lineTo(u + light * .8, y);
        c.lineTo(u + light * .19, y + light * .16);
        c.lineTo(u, y + light);
        c.lineTo(u - light * .19, y + light * .16);
        c.lineTo(u - light * .8, y);
        c.lineTo(u - light * .19, y - light * .16);
        c.fill();
      }
    }
    // Periodic meteor trails, well behind gameplay pickups.
    for (let i = 0; i < 3; ++i) {
      const f = ((t + i * .17) % 4.6) / .93;
      if (f >= 1) continue;
      const x = aspect * .83 - f * .78 + i * .126, y = f * .45 - i * .025;
      const dx = .24 * Math.sin(f * Math.PI);
      const trail = c.createLinearGradient(x, y, x + dx, y - dx * .58);
      trail.addColorStop(0, '#fff');
      trail.addColorStop(1, '#66ebff00');
      c.fillStyle = trail;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + dx, y - dx * .58);
      c.lineTo(x, y + .0045);
      c.fill();
    }
    c.restore();
  }

  function draw(c, w, h, scroll = 0, t = 0, stage = 0, rise = 0) {
    if (!(w > 0 && h > 0)) return;
    rise = clamp(rise);
    const dusk = smooth(stage), night = smooth(stage - 1);
    const aspect = w / h, wide = smooth((aspect - .5) / 1.3);
    const dpr = Math.max(.5, c.getTransform().a);
    c.save();
    c.imageSmoothingEnabled = true;
    if (!plates.blue || !plates.dusk || !plates.cosmos) {
      c.fillStyle = night > .5 ? '#1a2288' : dusk > .5 ? '#fd9876' : '#44cafe';
      c.fillRect(0, 0, w, h);
    }
    // Keep the sun and moon in frame on portrait devices, drifting more
    // slowly than the clouds. Each is part of its own painted sky.
    panorama(c, plates.blue, w, h * 1.11, h * (-.108 + rise * .092),
      .756 - .26 * wide + (scroll * .067 + t * .004) / 2.775, dusk < 1 ? 1 : 0, dpr, 1 - .207 * wide);
    if (dusk > 0 && dusk < 1) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha *= Math.sin(dusk * Math.PI) * .66;
      c.fillStyle = '#fc7351';
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    panorama(c, plates.cosmos, w, h * .912, h * (-.053 + rise * .05),
      .239 + .23 * wide + (scroll - 14) * .012, night > 0 ? 1 : 0, dpr);
    panorama(c, plates.dusk, w, h * 1.32, h * (-.319 + rise * .098),
      .66 - .144 * wide + (scroll - 8.7) * .016, dusk * (1 - night), dpr);
    c.save();
    c.scale(h, h);
    if (night < 1) birds(c, aspect, scroll, t, night, rise);
    if (night > 0) starlight(c, aspect, scroll, t, night, rise);
    c.restore();

    if (night < 1) {
      const height = h * .589;
      const y = h * (.414 + rise * (.12 + .27 * rise) + dusk * .054 + night * .37);
      const scale = 1 + .19 * wide;
      const phase = .496 - .125 * wide + scroll * .183 / (1.571 * scale);
      panorama(c, plates.city, w, height, y, phase, dusk < 1 ? 1 : 0, dpr, scale);
      panorama(c, plates.sunlit, w, height, y, phase, dusk * (1 - night), dpr, scale);
    }
    c.restore();
  }
  globalThis.Scenery = {load, draw};
})();
