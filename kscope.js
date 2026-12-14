(() => {
  'use strict';
  const SIZE = 1400;
  const canvas = document.getElementById('view');
  const ctx = canvas.getContext('2d', { alpha: false });
  const status = document.getElementById('status');
  const values = document.getElementById('values');
  const preset = document.getElementById('preset');
  const upload = document.getElementById('upload');
  const pauseButton = document.getElementById('pause');

  const state = {};
  function resetState() {
    Object.assign(state, {
      rotate1:true, rotate2:true, rotate3:true, flip:true,
      slices:6, angle:Math.PI/6, nudge:0.009,
      rotspeed1:0.0002, rotspeed2:-0.0002, rotspeed3:-0.0002,
      sclfact:0, rot:0, r:0, r2:0, sh1:0, sh2:0, scl:1,
      mouseX:SIZE/2, mouseY:SIZE/2, paused:false
    });
    pauseButton.textContent = 'Rotation anhalten';
    pauseButton.classList.add('primary');
  }
  resetState();

  let sourceImage = null;
  let stampCanvas = null;
  let pattern = null;
  let lastValues = 0;
  const diag = Math.sqrt(2 * SIZE * SIZE) * 0.62;

  function makeStamp(image) {
    const w = image.naturalWidth || image.width;
    const h = image.naturalHeight || image.height;
    const stamp = document.createElement('canvas');
    stamp.width = w; stamp.height = h;
    const s = stamp.getContext('2d');
    // Entspricht den vier halb skalierten, horizontal/vertikal gespiegelten
    // draw()-Operationen der ursprünglichen Flash-BitmapData.
    s.drawImage(image, 0, 0, w/2, h/2);
    s.save(); s.translate(w, 0); s.scale(-1, 1); s.drawImage(image, 0, 0, w/2, h/2); s.restore();
    s.save(); s.translate(0, h); s.scale(1, -1); s.drawImage(image, 0, 0, w/2, h/2); s.restore();
    s.save(); s.translate(w, h); s.scale(-1, -1); s.drawImage(image, 0, 0, w/2, h/2); s.restore();
    stampCanvas = stamp;
    pattern = ctx.createPattern(stampCanvas, 'repeat');
    status.textContent = `${w} × ${h} Pixel geladen`;
  }

  function loadImage(url) {
    status.textContent = 'Bild wird geladen …';
    const img = new Image();
    img.onload = () => { sourceImage = img; makeStamp(img); };
    img.onerror = () => { status.textContent = 'Bild konnte nicht geladen werden.'; };
    img.src = url;
  }

  function makePatternMatrix(i) {
    // Entspricht der alten Flash-Matrix: Scherung, Rotation, Verschiebung,
    // Rotation, Skalierung. Die Mausposition steuert den Bildausschnitt.
    const m = new DOMMatrix();
    m.b = state.sh1;
    m.c = state.sh2;
    m.rotateSelf(state.r2 * 180 / Math.PI);
    m.translateSelf(2 * state.mouseX / state.scl,
      2 * state.mouseY / state.scl + i * state.sclfact * 10);
    m.rotateSelf(0.5 * state.r * 180 / Math.PI);
    m.scaleSelf(state.scl, state.scl);
    return m;
  }

  function render() {
    if (!pattern) {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE);
      requestAnimationFrame(render); return;
    }
    if (!state.paused) {
      if (state.rotate1) state.r += state.rotspeed1;
      if (state.rotate2) state.r2 -= state.rotspeed2;
      if (state.rotate3) state.rot += state.rotspeed3;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE);
    const half = state.angle + state.nudge;

    for (let i = 0; i < state.slices; i++) {
      pattern.setTransform(makePatternMatrix(i));
      ctx.save();
      ctx.translate(SIZE/2, SIZE/2);
      ctx.rotate(state.rot + i * state.angle * 2);
      if (state.flip && i % 2 === 1) ctx.scale(-1, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(half - Math.PI/2) * diag, Math.sin(half - Math.PI/2) * diag);
      ctx.lineTo(Math.cos(-half - Math.PI/2) * diag, Math.sin(-half - Math.PI/2) * diag);
      ctx.closePath();
      ctx.fillStyle = pattern;
      ctx.fill();
      ctx.restore();
    }
    const now = performance.now();
    if (now - lastValues > 180) {
      values.textContent = `Segmente: ${state.slices} · Zoom: ${state.scl.toFixed(2)} · Scherung: ${state.sh1.toFixed(2)} / ${state.sh2.toFixed(2)} · Spiralversatz: ${state.sclfact.toFixed(2)}`;
      lastValues = now;
    }
    requestAnimationFrame(render);
  }

  function adjust(key) {
    switch (key) {
      case 'ArrowUp': state.scl = Math.min(8, state.scl * 1.03); break;
      case 'ArrowDown': state.scl = Math.max(0.08, state.scl * 0.96); break;
      case 'ArrowLeft': state.r -= 0.01; break;
      case 'ArrowRight': state.r += 0.01; break;
      case '+': case '=': state.slices = Math.min(80, state.slices + 2); state.angle = Math.PI/state.slices; break;
      case '-': case '_': if (state.slices > 4) { state.slices -= 2; state.angle = Math.PI/state.slices; } break;
      case '1': state.rotate1 = !state.rotate1; break;
      case '2': state.rotate2 = !state.rotate2; break;
      case '3': state.rotate3 = !state.rotate3; break;
      case '4': state.flip = !state.flip; break;
      case '5': state.sh1 += 0.04; break;
      case '6': state.sh1 -= 0.04; break;
      case '7': state.sh2 += 0.04; break;
      case '8': state.sh2 -= 0.04; break;
      case 'n': state.sclfact += 0.01; break;
      case 'm': state.sclfact -= 0.01; break;
      case '0': state.sclfact = 0; break;
      case 'q': state.rotspeed1 += 0.001; break;
      case 'w': state.rotspeed1 -= 0.001; break;
      case 'a': state.rotspeed2 += 0.001; break;
      case 's': state.rotspeed2 -= 0.001; break;
      case 'y': state.rotspeed3 += 0.001; break;
      case 'x': state.rotspeed3 -= 0.001; break;
      case 'e': state.rotspeed1 = 0; break;
      case 'd': state.rotspeed2 = 0; break;
      case 'c': state.rotspeed3 = 0; break;
      default: return false;
    }
    return true;
  }

  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = (e.clientX - rect.left) / rect.width * SIZE;
    state.mouseY = (e.clientY - rect.top) / rect.height * SIZE;
  });
  canvas.addEventListener('pointerdown', () => canvas.focus());
  window.addEventListener('keydown', e => {
    if (['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (adjust(key)) { e.preventDefault(); }
  });
  // Touch-Tasten verwenden dieselbe Logik wie die Tastatursteuerung.
  document.querySelectorAll('.touch-controls [data-key]').forEach(button => {
    button.addEventListener('click', () => adjust(button.dataset.key));
  });

  preset.addEventListener('change', () => loadImage(preset.value));
  upload.addEventListener('change', () => {
    const file = upload.files && upload.files[0];
    if (file) loadImage(URL.createObjectURL(file));
  });
  pauseButton.addEventListener('click', () => {
    state.paused = !state.paused;
    pauseButton.textContent = state.paused ? 'Rotation fortsetzen' : 'Rotation anhalten';
    pauseButton.classList.toggle('primary', !state.paused);
  });
  document.getElementById('reset').addEventListener('click', resetState);
  document.getElementById('save').addEventListener('click', () => {
    const a = document.createElement('a'); a.download = 'kaleidoskop.png'; a.href = canvas.toDataURL('image/png'); a.click();
  });

  loadImage('kscope1.jpg');
  requestAnimationFrame(render);
})();
