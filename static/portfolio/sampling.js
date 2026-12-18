const el = (id) => document.getElementById(id),
  bar = document.querySelector("#timeline"),
  btn = document.querySelector("#sampling button"),
  caption = document.querySelector("#sampling output");
function add(id, tag, attrs) {
  let a = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (let k in attrs) a.setAttribute(k, attrs[k]);
  el(id).append(a);
  return a;
}
const smooth = (v) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  },
  jobs = [];
// Coordinates follow Figure 3 in GraphMuse (1150 by 1030). Targets first, then one- and two-hop neighbors.
const pts = [
  [471, 67],
  [471, 276],
  [502, 178],
  [502, 213],
  [533, 164],
  [533, 178],
  [533, 199],
  [564, 73],
  [564, 283],
  [595, 178],
  [595, 213],
  [627, 94],
  [627, 164],
  [627, 178],
  [627, 199],
  [440, 60],
  [440, 157],
  [440, 185],
  [425, 192],
  [671, 60],
  [671, 290],
  [703, 178],
  [703, 213],
  [388, 67],
  [388, 185],
  [388, 206],
  [734, 87],
  [734, 164],
  [734, 178],
  [734, 199],
];
pts.forEach(([x, y], i) => {
  let start =
    i == 0
      ? 0
      : i < 15
        ? 1200 + (x - 471) * 8
        : i < 23
          ? 4300 + (i - 15) * 90
          : 6150 + (i - 23) * 90;
  let color =
    i == 0 ? "#ab8100" : i < 15 ? "#b82f66" : i < 23 ? "#457bc5" : "#474bb6";
  let ring = add("dots", "circle", {
    cx: x,
    cy: y,
    r: 12,
    stroke: color,
    "stroke-width": 3,
  });
  let dot = add("dots", "circle", {
    cx: x,
    cy: y,
    r: 7,
    style: "fill:" + color,
  });
  jobs.push((t) => {
    let v = smooth((t - start) / 800);
    ring.setAttribute("r", 11 + v * 18);
    ring.style.opacity = Math.sin(v * Math.PI);
    let p = smooth((t - start - 170) / 640);
    dot.setAttribute("cy", y + 366 * p);
    dot.style.opacity = Math.sin(p * Math.PI);
  });
});
// Expand each layer from its centre, keeping the score stationary.
function band(group, x, y, w, h, r, c, start, duration) {
  let a = add(group, "rect", { y, height: h, rx: r, fill: c });
  jobs.push((t) => {
    let v = smooth((t - start) / duration);
    a.setAttribute("x", x + (w * (1 - v)) / 2);
    a.setAttribute("width", w * v);
    a.style.opacity = v;
  });
}
let colors = ["#fa88b2", "#b9cbf2", "#9698f5"];
for (let i = 2; i >= 0; i--) {
  band(
    "highlights",
    [449, 411, 374][i],
    [415, 398, 373][i],
    [192, 272, 378][i],
    [271, 302, 351][i],
    34,
    colors[i],
    [1470, 4160, 6000][i],
    1000,
  );
  band(
    "bands",
    [442, 353, 345][i],
    [768, 758, 747][i],
    [204, 366, 410][i],
    [80, 89, 110][i],
    16,
    colors[i],
    9600 + i * 320,
    900,
  );
  band(
    "bands",
    [250, 246, 236][i],
    [900, 891, 869][i],
    [392, 800, 827][i],
    [62, 79, 124][i],
    16,
    colors[i],
    11300 + i * 320,
    950,
  );
}
el("highlights").parentNode.insertBefore(el("highlights"), el("edges"));
el("highlights").style.mixBlendMode = "multiply";
const groups = [
  [0, 1],
  [2, 3],
  [4, 5, 6],
  [7, 8],
  [9, 10],
  [11, 12, 13, 14],
];
function edge(i, j, col, start) {
  let [x, y] = pts[i],
    [u, v] = pts[j];
  let a = add("edges", "path", {
    d: "M" + x + " " + (y + 366) + "L" + u + " " + (v + 366),
    stroke: col,
    "stroke-width": 3,
    pathLength: 1,
    "stroke-dasharray": 1,
  });
  jobs.push((t) => (a.style.strokeDashoffset = 1 - smooth((t - start) / 620)));
}
groups.forEach((g, k) => {
  let time = 1960 + k * 260;
  g.slice(1).forEach((j, i) => edge(g[i], j, "#254fc8", time));
  if (k > 0)
    groups[k - 1].forEach((i) =>
      g.forEach((j) => {
        if (i !== 0 && i !== 7) edge(i, j, "#ed4e54", time + 100);
      }),
    );
  if (k === 1 || k === 2 || k === 4 || k === 5)
    g.forEach((j) => edge(k < 3 ? 0 : 7, j, "#548c39", time));
});
const stages = [
  [0, "Begin with the yellow note."],
  [1200, "Select the target notes within a budget of 15."],
  [2850, "Connect notes by their timing."],
  [4100, "Add the notes one hop away."],
  [6000, "Extend to two hops."],
  [7700, "Locate the sample in the full score graph."],
  [9600, "Follow the same region across beats."],
  [11300, "Extend the sample to measures."],
  [13200, "One sample at three levels: notes, beats and measures."],
];
let pos = 0,
  frame = 0,
  last;
function draw(t) {
  pos = t;
  bar.value = t;
  jobs.forEach((fn) => fn(t));
  let w = el("window"),
    r = 200 * smooth((t - 5100) / 2300) + 450 * smooth((t - 7400) / 2050);
  w.setAttribute("x", 545 - r);
  w.setAttribute("width", 2 * r);
  let msg = stages.filter((s) => s[0] <= t).pop()[1];
  if (caption.textContent !== msg) caption.textContent = msg;
}
function stopAnim() {
  cancelAnimationFrame(frame);
  frame = 0;
  btn.textContent = pos >= 14000 ? "Replay" : "Resume";
}
function tick(now) {
  draw(Math.min(14000, pos + Math.max(0, now - last)));
  last = now;
  if (pos >= 14000) stopAnim();
  else frame = requestAnimationFrame(tick);
}
function play() {
  if (pos >= 14000) draw(0);
  last = performance.now();
  btn.textContent = "Pause";
  frame = requestAnimationFrame(tick);
}
btn.onclick = () => (frame ? stopAnim() : play());
bar.oninput = () => {
  draw(+bar.value);
  stopAnim();
};
document.onvisibilitychange = () => {
  if (document.hidden && frame) stopAnim();
};
if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  draw(14000);
  stopAnim();
} else play();
