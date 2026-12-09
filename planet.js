// Simplified coastlines, drawn from longitude/latitude pairs onto the globe texture.
const land = [
  [-168,66,-152,71,-136,69,-120,74,-108,72,-100,66,-89,69,-81,78,-66,77,-59,68,-62,59,-78,54,-71,45,-77,35,-81,24,-89,29,-97,23,-86,15,-82,9,-88,9,-99,17,-108,24,-117,33,-124,46,-135,56,-151,60,-163,55,-171,56,-161,62],
  [-82,12,-72,12,-61,8,-52,4,-46,-1,-35,-7,-39,-18,-49,-28,-57,-37,-66,-55,-74,-52,-75,-39,-70,-29,-72,-18,-79,-6,-81,4],
  [-73,76,-64,83,-33,83,-14,79,-19,70,-32,64,-44,60,-51,65,-57,74],
  [-25,65,-22,67,-14,66,-13,63,-20,63],
  [-10,51,-8,58,-4,59,0,52,-5,50],
  [-9,43,-8,36,-3,36,2,43,8,44,12,37,17,40,20,42,24,36,28,42,38,43,43,49,47,48,52,40,49,30,56,25,58,20,51,15,45,13,43,20,36,29,32,31,34,37,30,42,34,45,38,48,39,53,26,59,28,66,20,71,11,64,8,56,2,51,-6,48],
  [-17,34,-6,36,8,37,12,32,26,32,32,29,37,19,43,11,51,12,46,2,40,-10,38,-20,32,-28,25,-34,18,-35,13,-26,13,-18,9,-6,10,3,2,6,-8,4,-15,10,-18,19],
  [43,-13,50,-12,49,-23,45,-26,43,-20],
  [29,59,40,69,52,69,66,73,82,73,99,77,115,73,134,73,150,70,169,69,179,64,166,59,161,52,154,52,142,61,137,52,142,46,134,42,131,33,121,31,120,23,109,20,108,13,103,8,100,3,98,7,97,15,92,21,87,22,82,10,77,8,73,19,68,23,66,26,61,25,56,28,52,37,42,43,39,52],
  [130,31,134,34,139,36,142,43,146,45,144,38,139,34,133,32],
  [120,19,124,18,126,10,123,7,120,13],
  [95,5,105,-3,114,-7,120,-8,117,-11,108,-8,100,-3],
  [109,7,117,7,119,1,113,-4,109,-2],
  [132,-2,140,-1,151,-5,146,-9,138,-6],
  [114,-22,121,-17,126,-14,134,-12,137,-17,142,-11,146,-17,153,-27,151,-34,145,-39,138,-36,134,-32,125,-33,117,-35,114,-30],
  [165,-46,173,-40,176,-35,179,-38,175,-44,169,-47],
  [-180,-71,-157,-74,-134,-73,-117,-74,-104,-72,-86,-74,-71,-63,-62,-65,-60,-73,-36,-76,-18,-72,11,-70,36,-68,65,-67,89,-66,116,-66,142,-68,169,-72,180,-71,180,-90,-180,-90],
];

const SIZE = 96;
const RAD = Math.PI / 180;
const MAP_W = 360;
const MAP_H = 180;

function earthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#234fb4';
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  ctx.fillStyle = '#69a760';
  for (const outline of land) {
    ctx.beginPath();
    ctx.moveTo(180 + outline[0], 90 - outline[1]);
    for (let index = 2; index < outline.length; index += 2) {
      ctx.lineTo(180 + outline[index], 90 - outline[index + 1]);
    }
    ctx.closePath();
    ctx.fill();
  }

  const data = ctx.getImageData(0, 0, MAP_W, MAP_H);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const index = (y * MAP_W + x) * 4;
      const isLand = data.data[index + 1] > 115;
      const speckle = ((x * 997 ^ y * 239) & 15) - 7;
      const northAfrica = x > 164 && x < 217 && y > 60 && y < 78;
      const westAsia = x >= 217 && x < 248 && y > 58 && y < 70;
      const australia = x > 298 && x < 330 && y > 109 && y < 120;
      if (isLand && (northAfrica || westAsia || australia)) {
        data.data[index] = 159;
        data.data[index + 1] = 142;
        data.data[index + 2] = 78;
      }
      if (isLand && (y < 19 || y > 155)) {
        data.data.set([187, 218, 223], index);
      }
      for (let channel = 0; channel < 3; channel++) data.data[index + channel] += speckle;
    }
  }
  return data.data;
}

function moonTexture() {
  const craters = [[24,43,14],[44,54,14],[54,64,10],[80,39,10],[67,30,8],[17,78,5],[94,77,7],[117,25,10],[138,61,16],[176,34,10],[199,100,20],[232,57,11],[262,83,15],[287,30,10],[302,99,14],[328,51,13],[352,111,16],[107,124,13],[149,140,15],[239,130,10],[275,151,9],[323,145,14],[63,115,12],[34,135,9],[45,86,8],[78,99,6],[201,62,6],[254,112,6],[282,53,5],[337,119,6]];
  const pixels = new Uint8Array(MAP_W * MAP_H * 4);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let value = 174 + 13 * Math.sin(x * .06 + y * .11) + 10 * Math.cos(x * .11 - y * .09);
      value += ((x * 859 ^ y * 977) & 31) - 15;
      for (const [cx, cy, radius] of craters) {
        const dx = Math.min(Math.abs(x - cx), MAP_W - Math.abs(x - cx));
        const distance = Math.hypot(dx * Math.cos((y - 90) * RAD), y - cy);
        if (distance < radius * .77) value -= 28;
        else if (distance < radius) value += y < cy ? -10 : 19;
      }
      pixels.set([value + 5, value + 4, value + 13, 255], (y * MAP_W + x) * 4);
    }
  }
  return pixels;
}

// Cache the projected coordinates and lighting so each frame just samples the map.
function spherePixels() {
  const pixels = [];
  const tilt = 13 * RAD;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const px = (x + .5 - SIZE / 2) / (SIZE / 2 - 3);
      const py = (SIZE / 2 - y - .5) / (SIZE / 2 - 3);
      const z2 = 1 - px * px - py * py;
      if (z2 <= 0) continue;
      const z = Math.sqrt(z2);
      const latitude = Math.asin(py * cos + px * sin);
      const longitude = Math.atan2(px * cos - py * sin, z);
      pixels.push({
        index: (y * SIZE + x) * 4,
        x: Math.floor(180 + longitude / RAD),
        row: Math.min(179, Math.floor(90 - latitude / RAD)) * MAP_W,
        light: .56 + .46 * Math.max(0, -.35 * px + .39 * py + .85 * z),
        alpha: Math.min(255, z2 * 4200),
      });
    }
  }
  return pixels;
}

function createPlanet(canvas, handle, reducedMotion) {
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(SIZE, SIZE);
  const earth = earthTexture();
  const moon = moonTexture();
  const points = spherePixels();
  let isMoon = false;
  let lastAngle;
  let pointer;
  let startX;
  let startY;
  let moved = false;

  function draw(time) {
    const angle = reducedMotion.matches ? 0 : Math.floor(time / 34) % MAP_W;
    if (lastAngle !== angle) {
      lastAngle = angle;
      const texture = isMoon ? moon : earth;
      const data = image.data;
      for (const point of points) {
        const source = (point.row + (point.x + angle) % MAP_W) * 4;
        data[point.index] = texture[source] * point.light;
        data[point.index + 1] = texture[source + 1] * point.light;
        data[point.index + 2] = texture[source + 2] * point.light;
        data[point.index + 3] = point.alpha;
      }
      ctx.putImageData(image, 0, 0);
    }
    requestAnimationFrame(draw);
  }

  function bounce() {
    canvas.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.21,.83)' },
      { transform: 'scale(.96,1.05)' },
      { transform: 'scale(1)' },
    ], { duration: reducedMotion.matches ? 0 : 420, easing: 'ease-out' });
  }

  handle.addEventListener('pointerdown', (event) => {
    if (pointer !== undefined || event.button !== 0) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    moved = false;
    canvas.getAnimations().forEach((animation) => animation.cancel());
    handle.setPointerCapture(pointer);
    handle.classList.add('dragging');
  });
  handle.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const distance = Math.hypot(dx, dy);
    if (distance < 3 && !moved) return;
    moved = true;
    const stretch = Math.min(distance / 95, .9);
    const angle = Math.atan2(dy, dx);
    canvas.style.transform = `translate(${Math.cos(angle) * stretch * 18}px,${Math.sin(angle) * stretch * 18}px) rotate(${angle}rad) scale(${1 + stretch},${1 - stretch * .33}) rotate(${-angle}rad)`;
  });

  function release(event) {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    handle.classList.remove('dragging');
    const from = canvas.style.transform;
    canvas.style.transform = '';
    if (moved && !reducedMotion.matches) {
      canvas.animate([
        { transform: from },
        { transform: 'scale(.94,1.06)', offset: .65 },
        { transform: 'none' },
      ], { duration: 410, easing: 'cubic-bezier(.2,.7,.4,1)' });
    }
  }

  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('lostpointercapture', release);
  handle.addEventListener('click', (event) => { if (!moved || event.detail === 0) bounce(); });
  requestAnimationFrame(draw);

  return {
    setMoon(enabled) {
      isMoon = enabled;
      lastAngle = undefined;
      handle.setAttribute('aria-label', enabled ? 'Stretch the Moon' : 'Stretch the Earth');
    },
  };
}
