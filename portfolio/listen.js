(() => {
  const get = (id) => document.getElementById(id),
    play = get("listen"),
    seek = get("seek"),
    wave = get("wave"),
    pen = wave.getContext("2d");
  const rate = 24000,
    count = rate * 8,
    arr = () => new Float32Array(count);
  const keys = arr(),
    drums = arr(),
    mix = arr(),
    repair = arr(),
    isolated = [arr(), arr()],
    restored = [arr(), arr()];
  const chords = [
    [50, 57, 60, 64, 65],
    [43, 55, 59, 62, 69],
    [48, 55, 59, 62, 64],
    [45, 55, 60, 64, 71],
  ];
  let seed = 314;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  const sin = (t) => Math.sin(2 * Math.PI * t);
  for (let bar = 0; bar < 4; bar++) {
    const chord = chords[bar];
    for (const [offset, notes] of [
      [0, chord],
      [0.77, chord.slice(1)],
      [1.26, [chord[3] + 12]],
      [1.54, [chord[2] + 12]],
    ]) {
      notes.forEach((note, j) => {
        const freq = 440 * 2 ** ((note - 69) / 12),
          start = Math.round((2 * bar + offset + j * 0.009) * rate);
        for (let k = 0; k < rate * 1.6; k++) {
          const t = k / rate,
            a = freq * t;
          keys[(start + k) % count] +=
            0.085 *
            (1 - Math.exp(-350 * t)) *
            Math.exp(-t * (offset ? 5 : 3.4)) *
            (sin(a + 0.38 * Math.exp(-10 * t) * sin(2 * a)) +
              0.32 * sin(2.003 * a) +
              0.17 * Math.exp(-7 * t) * sin(5 * a));
        }
      });
    }
    for (let step = 0; step < 16; step++) {
      const start = Math.round(
        (bar * 2 + step * 0.125 + (step % 2 ? 0.012 : 0)) * rate,
      );
      let last = 0;
      for (let j = 0; j < rate * 0.32; j++) {
        const t = j / rate,
          n = random();
        let d = 0;
        if ([0, 6, 8, 11].includes(step))
          d +=
            0.44 *
              sin(54 * t + 1.6 * (1 - Math.exp(-55 * t))) *
              Math.exp(-19 * t) +
            0.18 * n * Math.exp(-500 * t);
        if (step === 4 || step === 12)
          d += (0.2 * n + 0.21 * sin(184 * t)) * Math.exp(-18 * t);
        if (step % 2 === 0 || step === 15)
          d +=
            (n - last) *
            (step % 4 === 2 ? 0.14 : 0.07) *
            Math.exp(-t * (step === 14 ? 19 : 50));
        last = n;
        drums[(start + j) % count] += d;
      }
    }
  }
  // The two synthetic sources have known pan coefficients. Undo the
  // mix saturation, invert the panning matrix, then compensate for roll-off.
  let d = 0,
    k = 0;
  for (let i = 0; i < count; i++) {
    d += 0.22 * (drums[i] - d);
    k += 0.075 * (keys[i] - k);
    const left = Math.tanh(2.8 * (d + 0.4 * k)),
      right = Math.tanh(2.8 * (k + 0.4 * d));
    mix[i] = (left + right) * 0.23;
    const l = Math.atanh(left) / 2.8,
      r = Math.atanh(right) / 2.8;
    repair[i] = (l + r) / 1.4;
    isolated[0][i] = (l - 0.4 * r) / 0.84;
    isolated[1][i] = (r - 0.4 * l) / 0.84;
    for (let s = 0; s < 2; s++) {
      const v = isolated[s][i],
        delta = v - (isolated[s][i - 1] || 0);
      restored[s][i] = v + delta * (s ? 8 : 2.7);
    }
  }
  let stage = 0,
    ctx,
    source,
    gain,
    offset = 0,
    start = 0,
    raf;
  const stem = () => get("instrument").selectedIndex;
  const samples = () =>
    [mix, repair, isolated[stem()], restored[stem()], [drums, keys][stem()]][
      stage
    ];
  const position = () =>
    source ? (ctx.currentTime - start + offset + 8) % 8 : offset;
  const peaks = [];
  function show() {
    const a = samples();
    peaks.length = 0;
    for (let x = 0; x < wave.width; x++) {
      let peak = 0;
      for (
        let i = Math.floor((x * count) / wave.width);
        i < ((x + 1) * count) / wave.width;
        i++
      )
        peak = Math.max(peak, Math.abs(a[i]));
      peaks.push(peak);
    }
    const name = stem() ? "keys" : "drums";
    get("audio-note").textContent = [
      "Filtered drums and keys, mixed together and driven into saturation.",
      "Undo the known saturation curve. The two instruments still overlap.",
      "Use their stereo positions to isolate the " +
        name +
        ". Listen for the missing high frequencies.",
      "Compensate for lost high frequencies in the " +
        name +
        ". Compare with Target.",
      "The original " + name + " before filtering or mixing.",
    ][stage];
    document
      .querySelectorAll("[data-stage]")
      .forEach((b, i) => b.setAttribute("aria-pressed", i === stage));
    draw();
  }
  function draw() {
    const t = position();
    seek.value = Math.round(t * 1000);
    get("clock").textContent = "0:0" + Math.floor(t) + " / 0:08";
    pen.clearRect(0, 0, wave.width, wave.height);
    peaks.forEach((v, x) => {
      pen.fillStyle = x < (t * wave.width) / 8 ? "#a04430" : "#315f96";
      const h = Math.min(66, 1 + v * 130);
      pen.fillRect(x, 67 - h, 1, 2 * h);
    });
  }
  function tick() {
    draw();
    raf = requestAnimationFrame(tick);
  }
  function pause() {
    if (!source) return;
    offset = position();
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.004);
    source.stop(now + 0.03);
    source = null;
    cancelAnimationFrame(raf);
    play.textContent = "Play";
  }
  function run() {
    pause();
    const buf = ctx.createBuffer(1, count, rate);
    buf.copyToChannel(samples(), 0);
    source = ctx.createBufferSource();
    source.buffer = buf;
    source.loop = true;
    gain = ctx.createGain();
    source.connect(gain).connect(ctx.destination);
    start = ctx.currentTime;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.8, start + 0.012);
    source.start(start, offset);
    play.textContent = "Pause";
    tick();
  }
  play.onclick = async () => {
    if (source) return pause();
    ctx ??= new AudioContext();
    await ctx.resume();
    run();
  };
  function refresh() {
    if (source) run();
    show();
  }
  get("instrument").onchange = refresh;
  document.querySelectorAll("[data-stage]").forEach(
    (b, i) =>
      (b.onclick = () => {
        stage = i;
        refresh();
      }),
  );
  seek.oninput = () => {
    const v = +seek.value,
      active = !!source;
    pause();
    offset = Math.min(7.999, v / 1000);
    if (active) run();
    draw();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  show();
})();
