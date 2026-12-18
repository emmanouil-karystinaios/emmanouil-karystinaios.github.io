(() => {
  const copy = document.querySelector("#copy"),
    feedback = document.querySelector("#feedback");
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(
          document.querySelector(".email").textContent,
        );
        feedback.textContent = "Copied.";
      } catch {
        feedback.textContent = "Select the address to copy it.";
      }
    };
  }
  const button = document.querySelector("#listen"),
    cursor = document.querySelector("#cursor"),
    options = document.querySelectorAll("[data-part]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const parts = [
    { id: "up", color: "#245d9c", pitches: [60, 62, 64, 65, 69, 70, 71, 72] },
    { id: "down", color: "#a04430", pitches: [72, 71, 69, 67, 65, 64, 62, 60] },
  ];
  function svg(parent, name, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs))
      node.setAttribute(key, value);
    parent.append(node);
    return node;
  }
  for (const part of parts) {
    part.group = svg(document.querySelector("#lines"), "g", {
      fill: part.color,
    });
    const points = part.pitches.map((p, i) => [
      30 + 60 * i,
      148 - (p - 60) * 10,
    ]);
    svg(part.group, "polyline", {
      points: points.join(" "),
      fill: "none",
      stroke: part.color,
      "stroke-width": 1.7,
      "stroke-dasharray": part.id === "up" ? "none" : "5 3",
    });
    part.notes = points.map(([x, y]) =>
      svg(part.group, "rect", {
        x: x - 21,
        y: y - 5,
        width: 42,
        height: 10,
        rx: 2,
      }),
    );
  }
  let ctx,
    start,
    raf,
    mode = "both",
    playing = false;
  const step = 0.48;
  function select(id) {
    mode = id;
    options.forEach((o) =>
      o.setAttribute("aria-pressed", o.dataset.part === mode),
    );
    for (const part of parts) {
      const enabled = id === "both" || part.id === id;
      part.group.style.opacity = enabled ? 1 : 0.13;
      if (part.gain)
        part.gain.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 0.012);
    }
  }
  options.forEach((o) => (o.onclick = () => select(o.dataset.part)));
  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    cursor.style.opacity = 0;
    button.textContent = "Play";
    for (const part of parts) {
      part.notes.forEach((n) => n.removeAttribute("stroke"));
      if (part.gain) {
        part.gain.disconnect();
        part.gain = null;
      }
    }
  }
  function update() {
    const beat = (ctx.currentTime - start) / step;
    if (beat >= 8) {
      stop();
      return;
    }
    if (!reduced.matches) {
      cursor.style.opacity = 0.6;
      cursor.setAttribute(
        "transform",
        "translate(" + Math.max(0, beat * 60) + " 0)",
      );
    }
    for (const part of parts)
      part.notes.forEach((note, i) =>
        note.setAttribute(
          "stroke",
          Math.floor(beat) === i ? part.color : "none",
        ),
      );
    raf = requestAnimationFrame(update);
  }
  button.onclick = async () => {
    if (playing) {
      stop();
      return;
    }
    try {
      ctx ??= new AudioContext();
      await ctx.resume();
      if (playing) return;
      playing = true;
      button.textContent = "Stop";
      start = ctx.currentTime + 0.04;
      for (const part of parts) {
        part.gain = ctx.createGain();
        part.gain.connect(ctx.destination);
        part.gain.gain.value = mode === "both" || mode === part.id ? 1 : 0;
        part.pitches.forEach((midi, i) => {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain(),
            t = start + i * step;
          osc.type = part.id === "up" ? "sine" : "triangle";
          osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.105, t + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + step);
          osc.connect(gain).connect(part.gain);
          osc.start(t);
          osc.stop(t + step);
        });
      }
      update();
    } catch {
      stop();
      button.textContent = "Audio unavailable";
      button.disabled = true;
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
})();
