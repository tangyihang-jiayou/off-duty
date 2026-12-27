// 240 ink units wide. All linework is rasterized once, including the roof tiles.
;(() => {
  'use strict';
  const ink = '#17162d', navy = '#332b53', blue = '#545e91', steel = '#9fb4d8';
  const cyan = '#60e0ff', sea = '#1a9eee', sun = '#ffda31', honey = '#ff9220';
  const red = '#ff3646', cherry = '#b31442', paper = '#fffbe9', white = '#fff';
  const tau = Math.PI * 2;
  const sprites = Object.create(null), tiles = [];
  let g;

  function surface(w, h, scale) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    g = c.getContext('2d');
    g.scale(scale, scale);
    g.lineJoin = g.lineCap = 'round';
    return c;
  }

  function paint(p, fill, line, weight) {
    if (fill) { g.fillStyle = fill; g.fill(p); }
    if (line && weight) { g.strokeStyle = line; g.lineWidth = weight; g.stroke(p); }
  }
  function path(d, fill, line = ink, weight = 5) {
    paint(new Path2D(d), fill, line, weight);
  }
  function stroke(d, weight = 4, line = ink) { path(d, null, line, weight); }
  function oval(x, y, rx, ry, fill, line = ink, weight = 5, turn = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, turn, 0, tau);
    paint(p, fill, line, weight);
  }
  function box(x, y, w, h, r, fill, line = ink, weight = 5) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    paint(p, fill, line, weight);
  }
  function rect(x, y, w, h, fill) {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
  }
  function local(x, y, turn, fn) {
    g.save(); g.translate(x, y); g.rotate(turn); fn(); g.restore();
  }
  function field(d, fill, spacing = 6, radius = 1.65) {
    g.save(); g.clip(new Path2D(d));
    g.fillStyle = fill; g.beginPath();
    for (let j = 0; j < 200 / spacing; j++)
      for (let i = -1; i < 250 / spacing; i++) {
        const x = (i + (j & 1) * .5) * spacing, y = j * spacing;
        g.moveTo(x + radius, y); g.arc(x, y, radius, 0, tau);
      }
    g.fill(); g.restore();
  }
  function label(s, x, y, size, color, outline = 0) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '1000 ' + size + 'px "Arial Black", Impact, sans-serif';
    g.fillStyle = g.strokeStyle = color;
    if (outline) { g.lineWidth = outline; g.strokeText(s, x, y); }
    g.fillText(s, x, y);
  }
  function shine(x, y, r, fill = paper) {
    local(x, y, 0, () => {
      g.scale(r/10, r/10);
      path('M0-14 Q1-2 10 0 Q1 2 0 14 Q-1 2 -10 0 Q-1-2 0-14Z', fill, null);
    });
  }

  function clock() {
    // Ears and firing pin
    stroke('M96 46 C95 -5 145 -5 144 46 M58 26L88 53 M183 26L152 53', 13);
    stroke('M96 46 C95 -5 145 -5 144 46 M58 26L88 53 M183 26L152 53', 5, steel);
    for (let i = 0; i < 2; i++) {
      g.save();
      if (i) { g.translate(240, 0); g.scale(-1, 1); }
      path('M70 135L53 159Q50 170 59 170L75 170L91 146Z', navy);
      oval(41, 16, 7, 7, sun, ink, 4);
      path('M32 63Q10 35 44 15Q65 5 83 26Z', red);
      path('M32 63L25 45L72 17L83 26Z', cherry, null);
      stroke('M33 37Q34 29 45 24', 6, paper);
      stroke('M29 63L84 24', 9);
      stroke('M11 46Q8 28 25 15 M4 33L8 19', 5);
      g.restore();
    }
    oval(120, 97, 78, 71, cherry, ink, 6);
    oval(119, 91, 77, 70, red, ink, 6);
    oval(119, 91, 62, 57, paper);
    path('M60 89C60 22 168 18 178 84C153 33 79 45 60 89Z', '#ccd8e9', null);
    stroke('M119 43V51 M65 92H72 M167 92H173 M119 130V139', 6);
    stroke('M131 28Q149 31 161 40 M168 46L171 49', 5, white);
    stroke('M119 93V65 M119 93L86 77', 10);
    stroke('M119 93L145 111', 4, red);
    oval(119, 93, 8, 8, sun, ink, 4);
    stroke('M78 54L81 58 M153 56L150 61 M83 125L87 121 M151 125L147 120', 3, blue);
    path('M150 121L168 116L173 93L191 105L213 99L208 120L225 138L203 141L195 162L177 149L158 155L163 135Z', sun, ink, 4);
    local(186, 127, .24, () => {
      path('M-6 -18H6L4 3H-4Z', ink, null);
      oval(0, 11, 4.5, 4.5, ink, null);
    });
  }

  function coffee(x, y, scale = 1) {
    local(x, y, 0, () => {
      g.scale(scale, scale);
      stroke('M5 -22Q-3 -28 4 -34 M14 -25Q8 -34 13 -37', 4, white);
      oval(19, -11, 8, 7, null, ink, 4);
      path('M-1-20H19V-4Q19 0 14 0H5Q-1 0 -1 -4Z', red, ink, 3.5);
      stroke('M4 -15V-8', 3, paper);
    });
  }
  function desk() {
    // Casters, swivel chair and keyboard
    stroke('M171 129V156H140 M170 156H210', 11);
    oval(140, 162, 8, 8, blue); oval(210, 162, 8, 8, blue);
    path('M149 129L194 129Q211 128 216 113L232 59Q236 38 213 37L185 37L166 108Z', navy);
    path('M148 128L183 128Q198 127 201 113L219 52Q222 38 202 37H182L160 106Z', blue);
    stroke('M206 46H192 M220 79L210 109', 4, steel);
    box(116, 112, 86, 20, 9, blue);
    box(18, 107, 134, 42, 6, blue);
    box(16, 112, 53, 58, 3, steel);
    box(140, 112, 13, 58, 2, steel);
    rect(19, 116, 47, 13, blue);
    field('M18 167L66 134V167Z', '#7184ac', 6, 1.4);
    stroke('M22 132V138 M22 148V161 M146 124V158', 3, paper);
    stroke('M19 143H66 M33 131H51 M33 151H51', 4);
    box(5, 100, 164, 17, 4, honey);
    stroke('M10 106H163', 5, sun);
    path('M61 75H96V93L112 100H46L61 92Z', steel, ink, 4);
    path('M85 93H127L142 100H78Z', white, ink, 3);
    box(17, 7, 133, 78, 7, blue, ink, 6);
    box(10, 6, 133, 79, 7, navy);
    box(18, 14, 116, 60, 3, cyan, ink, 3);
    path('M22 72L69 16H82L36 72Z M44 72L90 16H94L50 72Z', '#adf6ff', null);
    rect(20, 16, 112, 10, sea);
    stroke('M27 20H28 M35 20H36 M43 20H44', 4, paper);
    for (let i = 0; i < 5; i++) rect(29 + i * 19, 67 - i * 6, 11, 5 + i * 6, sea);
    const graph = 'M32 58L57 40L72 53L103 31';
    stroke(graph, 10, paper); stroke(graph, 6, red);
    path('M92 30L114 27L105 46Z', red, null);
    local(120, 74, .19, () => {
      box(-11, -8, 23, 20, 1, sun, ink, 3);
      stroke('M-5 -2H6 M-5 4H2', 2);
    });
    coffee(158, 100, 1.17);
    box(174, 94, 29, 11, 4, navy, ink, 4);
    stroke('M192 106L189 117', 7);
    shine(12, 14, 7);
  }

  function shriek(x, y, r, look = -1) {
    local(x, y, 0, () => {
      g.scale(r / 25, r / 25);
      for (let i of [-1, 1]) {
        oval(i * 10, -4, 9, 11, white, ink, 3);
        oval(i * 10 + look * 3, -6, 2.8, 4, ink, null);
      }
      oval(0, 13, 11, 9, ink, ink, 2);
      oval(0, 17, 7, 4, '#ff6576', null);
    });
  }
  function meeting() {
    // Three regular attendees, who definitely read the agenda
    for (let x of [11, 164]) {
      box(x, 63, 61, 65, 13, navy);
      stroke(`M${x+10} 123V166 M${x+52} 123V166`, 8);
    }
    box(89, 51, 56, 53, 18, paper);
    path('M101 76L117 91L132 76L135 101H98Z', sea);
    local(118, 54, -.09, () => {
      path('M-25-7Q-41-57 -25-52Q-15-51 -7-23H7Q13-58 25-54Q37-51 25-10C52 30 -49 40 -25-7Z', paper);
      stroke('M-24 -42L-19 -25 M23 -44L18 -26', 5, '#ff8d9f');
      shriek(0, -1, 23);
    });
    path('M23 120V89Q30 76 64 82L76 117Z', cyan);
    path('M166 118V85L209 83L215 123Z', sun);
    local(48, 73, -.18, () => {
      path('M-31 2 C-27 -34 22 -40 31 -4 C45 34 -39 35 -31 2Z', navy);
      path('M-22 5Q-13 -18 0 -9Q22 -17 25 9Q27 20 8 21Q-25 25 -22 5', paper, null);
      oval(-7, -2, 4, 6, ink, null); oval(11, -2, 4, 6, ink, null);
      path('M-9 10L2 4L19 10L4 22Z', honey, ink, 3);
      stroke('M-7 11H15', 2.5);
    });
    local(191, 69, .12, () => {
      path('M-31 -4 Q-31 -38 -10 -24L9 -24Q36 -39 31 -3Q38 9 28 18Q-3 34 -30 16Q-37 5 -31 -4Z', '#79d642');
      shriek(0, -1, 30);
    });
    stroke('M81 15L88 27 M65 39L78 41 M173 17L169 30 M188 27L180 34', 5);
    box(34, 127, 170, 40, 5, blue);
    box(44, 133, 149, 37, 2, steel);
    rect(47, 133, 143, 14, blue);
    path('M4 124L47 96H193L236 124V137H4Z', honey);
    path('M4 124L47 96H193L236 124Z', sun, ink, 4);
    stroke('M11 130H228', 4, paper);
    path('M27 120L52 102L79 106L62 120Z M160 104L181 103L206 117L177 120Z', paper, ink, 3);
    path('M80 84L151 84L159 115H89Z', navy, ink, 4);
    stroke('M94 116H164', 6);
    oval(120, 99, 6, 6, paper, null);
    box(77, 137, 86, 30, 3, red, ink, 4);
    // 开会中, drawn as lettering so this stays legible without system CJK fonts.
    stroke('M88 144H104 M87 152H105 M93 145V154Q93 159 89 161 M100 145V161 M111 150L120 143L129 150 M116 150H124 M112 154H128 M120 154L114 161L126 160 M124 157L128 162 M135 147H151V156H135Z M143 143V162', 2.9, paper);
  }

  function binder(x, y, w, h, color, turn) {
    local(x, y, turn, () => {
      box(0, 0, w, h, 3, color);
      box(10, 4, w * .43, h - 8, 1, paper, ink, 2);
      stroke(`M16 ${h/2}H${w*.39}`, 3, blue);
      oval(w-15, h/2, 5, 5, ink, null);
      rect(w - 46, 3, 13, h-6, '#ffffff77');
    });
  }
  function kpi() {
    binder(12, 133, 209, 37, sea, 0);
    binder(26, 112, 189, 28, red, -.038);
    local(34, 31, -.06, () => {
      box(0, 5, 166, 83, 4, honey);
      box(0, 5, 143, 83, 4, sun);
      rect(3, 14, 140, 15, honey);
      field('M94 88L143 41V87Z', honey, 8, 2.2);
      rect(58, 6, 24, 80, '#fff2a4');
      path('M32 9L23 -15H143L150 11Z', paper);
      stroke('M30 -8H135 M33 0H137', 3, steel);
      box(-6, 0, 178, 18, 3, sun);
      box(143, 0, 29, 18, 2, honey);
      stroke('M4 7H130', 4, paper);
      stroke('M153 37H157', 7);
      label('KPI', 71, 57, 51, ink, 3);
    });
    local(196, 27, .21, () => {
      box(-11, -19, 29, 34, 3, paper, ink, 4);
      stroke('M-3 -10H10 M-3 -4H10 M-3 3H4', 3, blue);
    });
    path('M15 95L7 69L29 74L36 100Z', red, ink, 4);
    stroke('M21 78L23 86 M25 92L25 92.5', 3, paper);
  }

  function boss() {
    const blush = '#ff9999', pink = '#ffbbb4';
    box(38, 31, 164, 106, 27, '#983148', ink, 6);
    box(47, 39, 146, 91, 19, '#d7484e', ink, 3);
    path('M27 125Q22 88 81 78H159Q217 87 211 125Z', navy, ink, 6);
    path('M43 124Q53 85 83 84H155Q191 93 196 124Z', blue, ink, 3);
    path('M79 83L99 129H146L158 83Z', paper, ink, 4);
    path('M107 100L115 110L108 126H135L127 110L136 100Z', red, ink, 3);
    for (let i of [0, 1]) {
      g.save();
      if (i) {g.translate(240, 0);g.scale(-1, 1);}
      path('M67 59Q44 26 57 18Q65 17 91 43Z', pink);
      path('M68 45L61 29L83 41Z', '#de5b75', null);
      path('M23 107Q19 86 36 89Q50 80 58 93Q67 103 57 111L31 113Z', pink);
      stroke('M37 90L40 98', 4);
      g.restore();
    }
    path('M70 51Q77 16 122 16Q167 16 173 51Q196 67 175 88Q157 105 120 104Q79 105 62 87Q45 67 70 51Z', blush, ink, 6);
    path('M75 49Q81 21 122 21Q157 19 169 50Q181 53 176 70Q169 90 118 91Q75 90 63 70Q60 62 75 49Z', pink, null);
    field('M64 79Q77 86 106 92L95 101Q69 95 64 79Z M149 97L145 90L176 80Q168 91 149 97Z', '#e8748a', 5, 1.3);
    oval(122, 82, 23, 18, ink, null);
    oval(122, 90, 15, 7, '#ff5b73', null);
    for (let x of [93, 150]) {
      oval(x, 52, 17, 15, paper, ink, 4);
      oval(x-3, 50, 3, 5, ink, null);
      stroke(`M${x-8} 33Q${x} 27 ${x+8} 33`, 5);
    }
    stroke('M74 69L71 73 M80 72L77 76 M162 72L165 76 M168 69L171 73', 3, '#d34c68');
    oval(121, 63, 24, 13, '#ff7b90', ink, 4);
    oval(112, 63, 4, 7, ink, null); oval(130, 63, 4, 7, ink, null);
    // The toupee is already airborne
    local(118, 14, -.11, () => {
      path('M-40 6Q-49 -15 -22 -11Q-4 -19 20 -10Q34 -7 44 -12Q39 8 18 6Q35 7 35 16Q15 13 3 9Q-16 -3 -40 6Z', navy);
      stroke('M-28 -4Q-14 -10 0 -4T27 0', 4, blue);
    });
    path('M5 110H235V129H5Z', honey);
    stroke('M12 116H228', 6, sun);
    box(17, 129, 206, 40, 3, '#ae4222');
    rect(27, 132, 186, 13, '#773143');
    field('M45 164L72 144V165Z M174 164L195 144V165Z', '#803230', 6, 1.6);
    for (let x of [26, 196]) box(x, 130, 17, 38, 2, sun, ink, 4);
    box(69, 121, 102, 42, 6, honey, ink, 5);
    box(69, 120, 102, 37, 5, sun, ink, 4);
    label('BOSS', 120, 140, 27, ink, 1.5);
    shine(72, 119, 10);
    path('M210 58Q208 48 215 39Q232 64 210 58Z M25 63Q17 69 15 60L20 41Q27 50 25 63', cyan, ink, 3.5);
  }

  function bed() {
    box(14, 119, 212, 50, 6, navy);
    box(11, 148, 218, 22, 4, red);
    stroke('M20 155H219', 5, '#ffac8b');
    for (let x = 21; x < 210; x += 50) {
      const spring = 'M'+x+' 116l37 7 -37 8 37 8 -37 9';
      stroke(spring, 11); stroke(spring, 6, sun);
    }
    box(5, 20, 31, 100, 10, honey, ink, 6);
    oval(20, 17, 15, 14, sun);
    oval(15, 12, 5, 4, paper, null);
    box(8, 92, 226, 24, 8, honey, ink, 6);
    stroke('M15 100H227', 6, sun);
    box(21, 59, 207, 40, 13, paper);
    path('M23 77Q47 90 102 82V95H36Q21 95 23 77Z', steel, null);
    local(65, 44, -.35, () => {
      path('M-34-27Q-22 -19 0-24Q19 -26 32 -18L41 -24Q36 -6 39 26Q16 18 -10 22L-44 17Q-37 1 -34 -27Z', paper);
      path('M-36 -3Q-27 13 31 8L35 20L-35 15Z', steel, null);
      stroke('M-34 -5L-25 -1 M34 3L24 0', 3, blue);
    });
    path('M86 51Q95 19 129 29Q154 19 175 37Q211 34 227 56Q239 79 226 100H83Z', sea, ink, 6);
    path('M90 52Q96 24 130 31Q156 24 174 40Q213 37 224 57Q193 70 150 56L116 76Z', cyan, null);
    field('M146 86L228 64L227 95H135Z', '#3379d8', 7, 2);
    path('M79 44Q97 21 120 26Q103 54 111 99H76Q67 66 79 44Z', paper);
    path('M143 48L150 56L163 56L155 66L157 78L143 72L131 79L133 66L124 57L136 56Z', sun, ink, 3);
    local(193, 18, .17, () => label('Z', 0, 0, 31, ink, 2));
    local(222, 32, -.24, () => label('z', 0, 0, 22, ink, 2));
  }

  function coin() {
    oval(120, 124, 107, 108, '#eb7312', ink, 9);
    for (let x of [47, 72, 101, 134, 162, 190]) {
      const y = 121 + Math.sqrt(105*105 - (x-120)**2);
      stroke('M'+x+' '+(y-14)+'v13', 5, '#ad3d14');
    }
    oval(120, 110, 105, 103, sun, ink, 8);
    oval(120, 110, 84, 82, honey, '#fff28a', 7);
    oval(120, 119, 78, 73, '#ffbd13', null);
    field('M59 120Q89 193 170 149Q99 223 59 120Z', honey, 8, 2);
    stroke('M43 64Q62 34 92 28 M153 198Q179 191 196 163', 9, paper);
    local(122, 114, -.35, () => {
      path('M-72-40L-31 -16Q21-71 74 0Q27 62-31 17L-72 39Q-57 1-72-40Z', '#fff69a', '#813419', 9);
      path('M-25 8Q17 21 62 5Q26 50-25 8Z', sun, null);
      stroke('M17 -29Q-5 -3 16 29', 7, '#813419');
      oval(34, -5, 7, 8, '#813419', null);
    });
    shine(49, 48, 24);
  }

  function rocket() {
    local(120, 110, .61, () => {
      path('M-29 65Q-37 105-5 137L0 122L16 132Q44 83 26 60Z', red, ink, 7);
      path('M-19 70L-13 106L0 94L9 119Q29 84 14 65Z', sun, null);
      stroke('M-41 -86Q-83 -79-66 -21L-59 6', 18);
      stroke('M-41 -86Q-83 -79-66 -21L-59 6', 6, blue);
      path('M-76 -14L-53 -17L-43 21L-78 29Z', navy, ink, 7);
      box(-14, -90, 28, 41, 6, steel, ink, 7);
      path('M-48 -96H7L54-109L56 -92L12 -84L58 -75L54 -64L2 -79H-48Z', navy, ink, 7);
      box(-43, -63, 88, 143, 32, cherry, ink, 8);
      box(-36, -59, 63, 131, 25, red, null);
      box(-45, 54, 93, 26, 7, navy, ink, 7);
      rect(-27, 59, 18, 16, blue);
      box(-42, -29, 86, 63, 2, paper, ink, 5);
      path('M0 -21L-21 6H-6L-15 28L23-6L6-5L18-22Z', sun, ink, 5);
      stroke('M-19 -44Q-26 -41-27 -34 M-27 -20V16', 8, '#fff9d999');
      oval(-21, -87, 17, 16, paper, ink, 6);
      stroke('M-21 -85L-15 -93', 5);
    });
    shine(111, 53, 19);
  }

  const roofW = 720, roofH = 172;
  function rooftop(stage) {
    const slab = ['#d4e5fa', '#f5d3c3', '#a4a2d2'][stage];
    const light = ['#fffef2', '#fff6cb', '#e0e2fc'][stage];
    const low = ['#8fa6cc', '#cc8996', '#7871aa'][stage];
    const rim = ['#475986', '#88476a', '#373362'][stage];
    const wall = ['#273760', '#5e2f56', '#282648'][stage];
    const glass = ['#4382b5', '#b6586d', '#44377f'][stage];
    const gleam = ['#77c5ea', '#fd9768', '#6860ae'][stage];
    const glow = ['#ffef96', '#ffe688', '#ffd259'][stage];

    // Facade with alternating offices, reflected sky and a few occupied cubicles.
    rect(0, 0, roofW, roofH, ink);
    rect(0, 39, roofW, roofH - 39, wall);
    for (let i = 0; i < 12; i++) {
      const x = i * 60, lit = (i === 4 || (stage > 0 && i === 10) || (stage === 2 && i === 6));
      local(x, 0, 0, () => {
        rect(0, 44, 4, 119, rim);
        box(7, 52, 47, 103, 2, lit ? glow : glass, ink, 2.2);
        if (!lit) {
          path('M8 99L53 74V89L8 114Z M8 118L53 93V98L8 123Z', gleam, null);
          rect(8, 55, 45, 17, '#15193855');
        } else {
          oval(36, 94, 9, 9, wall, null);
          path('M28 96L25 84L35 90L46 83L44 97Z M21 124L28 104Q45 93 46 120L50 124Z', wall, null);
          path('M9 103H21L26 118H30V121H12Z', wall, null);
          rect(8, 121, 45, 4, wall);
          for (let y = 55; y < 74; y += 4) rect(8, y, 45, 2.5, honey);
        }
      });
    }
    rect(0, 40, 720, 18, '#10152e66');
    rect(0, 37, 720, 9, ink);
    rect(0, 40, 720, 4, rim);

    stroke('M98 140V109Q98 94 81 94H48Q30 94 30 106V173 M484 42Q484 111 512 94T592 104T681 42', 6);
    stroke('M98 140V109Q98 94 81 94H48Q30 94 30 106V173', 2, low);
    for (const x of [78, 390]) {
      box(x, 52, 69, 45, 3, rim, ink, 2);
      box(x-6, 50, 68, 44, 3, low, ink, 2);
      rect(x-4, 52, 64, 4, slab);
      for (let y = 62; y < 85; y += 5) rect(x + 39, y, 16, 2.7, wall);
      oval(x + 15, 72, 16, 16, rim, wall, 2);
      for (let i = 0; i < 3; i++) local(x + 15, 72, i * tau / 3, () => {
        path('M1 0Q-6 -7-3 -11Q8 -15 8 -7Q8 0 1 0Z', wall, null);
      });
      oval(x+15, 72, 3.5, 3.5, low, null);
    }
    for (const x of [208, 605]) {
      rect(x-2, 41, 14, 134, ink); rect(x, 45, 10, 130, rim); rect(x+2, 45, 4, 130, low);
      for (let y = 63; y < 157; y += 61) box(x-3, y, 16, 7, 1, rim, ink, 1.8);
    }

    // Repeating warning paint is broken up into spans to avoid strobing.
    rect(0, 0, roofW, 40, ink);
    rect(0, 2, roofW, 22, slab);
    rect(0, 2, roofW, 4, light);
    rect(0, 19, roofW, 5, low);
    rect(0, 19, roofW, 2, light);
    rect(0, 27, roofW, 9, rim);
    for (let i = 0; i < 8; i++) local(i * 90, 0, 0, () => {
      stroke('M18 3L7 19V23', 1.6, rim);
      stroke('M22 4L13 17', 2.5, light);
      path('M45 11H66L70 7H49Z M41 14H56L54 16H39Z', light, null);
      if (i % 2) {
        // Painted motion wedges
        path('M23 6H30L37 11L25 17H18L30 11Z M35 6H42L49 11L37 17H30L42 11Z', low, null);
      }
      if (i % 4 === 0 || i % 4 === 3) {
        oval(7, 31, 1.7, 1.7, low, null); oval(82, 31, 1.7, 1.7, low, null);
        rect(19, 29, 52, 2.5, wall);
      }
    });
    for (const x of [90, 450]) local(x, 0, 0, () => {
      rect(0, 26, 180, 11, ink);
      for (let i = 0; i < 9; i++) local(20*i + 1, 0, 0, () => {
        path('M0 36L7 27H18L11 36Z', sun, null);
        path('M0 36L2 33H13L11 36Z', honey, null);
      });
    });
  }

  const artists = { clock, desk, meeting, kpi, boss, bed, coin, rocket };
  const pad = 12, artW = 240;
  function cacheFigure(kind) {
    const h = kind === 'coin' || kind === 'rocket' ? 240 : 172;
    const c = surface(artW + pad * 2, h + pad * 2, 2);
    g.translate(pad, pad);
    artists[kind]();
    sprites[kind] = { c, h };
  }

  async function load() {
    for (const kind of Object.keys(artists)) if (!sprites[kind]) cacheFigure(kind);
    for (let i = 0; i < 3; i++) if (!tiles[i]) {
      tiles[i] = surface(roofW, roofH, 2);
      rooftop(i);
    }
    g = null;
  }

  function draw(ctx, kind, x, y, width, t = 0, pressed = 0) {
    if (!Object.prototype.hasOwnProperty.call(artists, kind) || width <= 0) return;
    if (!sprites[kind]) cacheFigure(kind);
    const {c, h} = sprites[kind];
    const s = width / artW;
    const press = Math.max(0, Math.min(1, pressed));
    ctx.save();
    ctx.translate(x, y);
    if (h === 240) {
      const wave = Math.sin(t * 6.4);
      ctx.translate(0, -width * .5);
      if (kind === 'coin') ctx.scale(1 - .23 * wave * wave, 1);
      else ctx.rotate(.105 * wave);
      ctx.scale(s, s);
      ctx.drawImage(c, -120-pad, -120-pad, 240+2*pad, 240+2*pad);
    } else {
      ctx.scale(s, s);
      ctx.beginPath(); ctx.ellipse(0, -1, 119, 9, 0, 0, tau);
      ctx.fillStyle = 'rgba(25,22,63,0.28)'; ctx.fill();
      const jiggle = kind === 'clock' ? .041 * Math.sin(t * 35) : 0;
      const bounce = kind === 'bed' ? .045 : kind === 'boss' ? .025 : .009;
      const pulse = Math.sin(t * 6) * bounce * (1 - press);
      ctx.rotate(jiggle);
      ctx.scale(1 + press * .22 - pulse * .5, 1 - press * .75 + pulse);
      ctx.drawImage(c, -120-pad, -h-pad, 240+2*pad, h+2*pad);
    }
    ctx.restore();
  }

  function floor(ctx, w, h, groundY, offset, unit, t, stage = 0) {
    if (groundY >= h || !(unit > 0)) return;
    if (!tiles[0]) load();
    const tw = unit * roofW / 100;
    const th = Math.max(1, Math.round(unit * roofH / 100));
    const y = Math.round(groundY);
    const startX = -(offset - tw * Math.floor(offset / tw));
    const a = Math.max(0, Math.min(2, stage));
    const layer = Math.floor(a);
    ctx.save();
    const opacity = ctx.globalAlpha;
    const floorHeight = Math.max(1, Math.round(unit * (roofH - 37) / 100));
    for (let i = layer; i <= Math.ceil(a); i++) {
      ctx.globalAlpha = opacity * (i === layer ? 1 : a-layer);
      for (let x = startX; x < w; x += tw) {
        const left = Math.round(x), right = Math.round(x + tw);
        ctx.drawImage(tiles[i], left, y, right - left, th);
        // When zoomed out, only the windowed storeys repeat below the roof.
        for (let row = y + th; row < h; row += floorHeight) {
          ctx.drawImage(tiles[i], 0, 74, roofW * 2, (roofH - 37) * 2,
                        left, row, right - left, floorHeight);
        }
      }
    }
    ctx.restore();
  }
  globalThis.Props = { load, draw, floor };
})();
