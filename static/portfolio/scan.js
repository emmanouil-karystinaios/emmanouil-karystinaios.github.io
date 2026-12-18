(() => {
  const get = (id) => document.getElementById(id),
    scan = get("scan"),
    ctx = scan.getContext("2d", { willReadFrequently: true }),
    svg = get("clean").querySelector("svg");
  const notes = Array.from(svg.querySelectorAll(".note"));
  const scale = ["E4", "F4", "G4", "A4", "B4", "C5", "D5"],
    midi = [64, 65, 67, 69, 71, 72, 74];
  const xs = [149, 231, 313, 395, 477, 559, 641],
    y = (p) => 176 - 9 * p;
  const source = [0, 2, 3, 5, 4, 2, 0];
  let pitches = [],
    found = [],
    selected = 3,
    raw,
    audio,
    channel,
    timer;
  const xml =
    '<score-partwise version="4.0"><part-list><score-part id="P1"><part-name> </part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><beam number="1">begin</beam></note><note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><beam number="1">continue</beam></note><note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><beam number="1">continue</beam></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type>eighth</type><beam number="1">end</beam></note><note><pitch><step>B</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><beam number="1">begin</beam></note><note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><beam number="1">end</beam></note><note><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note></measure></part></score-partwise>';
  const original = notes.map((n) =>
    n.querySelector(".stem path").getAttribute("d"),
  );
  const image = new Image();
  image.onload = () => {
    ctx.fillStyle = "#efe9dc";
    ctx.fillRect(0, 0, 766, 280);
    ctx.filter = "blur(1.45px)";
    ctx.globalAlpha = 0.78;
    ctx.drawImage(image, 0, 0, 766, 280);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    raw = ctx.getImageData(0, 0, 766, 280);
    let seed = 127;
    for (let i = 0; i < raw.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const d = seed / 4294967296,
        grain =
          d < 0.006 ? -125 : (d - 0.5) * 43 - 22 * Math.cos((i % 3064) / 505);
      for (let j = 0; j < 3; j++) raw.data[i + j] += grain;
    }
    // Fixed staff and horizontal positions. Choose the most ink inside each candidate notehead.
    found = xs.map((x) => {
      const scores = scale.map((_, p) => {
        let ink = 0;
        for (let dx = -7; dx <= 7; dx++)
          for (let dy = -5; dy <= 5; dy++)
            ink += 255 - raw.data[4 * ((y(p) + dy) * 766 + x + dx)];
        return ink;
      });
      return scores.indexOf(Math.max(...scores));
    });
    pitches = found.slice();
    view(0);
  };
  const clone = svg.cloneNode(true);
  clone.setAttribute("width", 766);
  clone.setAttribute("height", 280);
  image.src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(clone));
  function view(i) {
    if (!raw) return;
    stop();
    get("edit").hidden = i !== 2;
    scan.hidden = i === 2;
    get("clean").hidden = i !== 2;
    document
      .querySelectorAll("[data-view]")
      .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    ctx.putImageData(raw, 0, 0);
    if (i === 1)
      found.forEach((p, j) => {
        ctx.strokeStyle = "#a04430";
        ctx.lineWidth = 3;
        ctx.strokeRect(xs[j] - 15, y(p) - 12, 30, 24);
        ctx.fillStyle = "#112d4e";
        ctx.font = "22px sans-serif";
        ctx.fillText(scale[p], xs[j] - 13, 232);
      });
    get("guide").textContent = [
      "Simulated paper texture, fading and blur. Select Detect to read the pitches.",
      "At each onset, the darkest candidate notehead determines pitch. Open Edit score to check the reading.",
      "",
    ][i];
    if (i === 2) render();
  }
  document
    .querySelectorAll("[data-view]")
    .forEach((b, i) => (b.onclick = () => view(i)));
  function render() {
    const keys = get("keys");
    keys.replaceChildren();
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    pitches.forEach((p, i) => {
      const dy = (source[i] - p) * 90;
      notes[i]
        .querySelector(".notehead")
        .setAttribute("transform", "translate(0 " + dy + ")");
      notes[i].querySelector(".stem path").setAttribute(
        "d",
        original[i].replace(
          /^M([\d.e+]+) (\d+)/,
          (_, x, v) => "M" + x + " " + (+v + dy),
        ),
      );
      notes[i].style.color = i === selected ? "#a04430" : "#112d4e";
      notes[i].style.fill = notes[i].style.color;
      const b = document.createElement("button");
      b.textContent = scale[p];
      b.setAttribute("aria-pressed", selected === i);
      b.setAttribute("aria-label", "Note " + (i + 1) + ", " + scale[p]);
      b.onclick = () => {
        stop();
        selected = i;
        render();
        keys.children[i].focus({ preventScroll: true });
      };
      keys.append(b);
      const pitch = doc.querySelectorAll("pitch")[i];
      pitch.querySelector("step").textContent = scale[p][0];
      pitch.querySelector("octave").textContent = scale[p][1];
    });
    get("save").href =
      "data:application/vnd.recordare.musicxml+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(doc));
    get("lower").disabled = pitches[selected] === 0;
    get("raise").disabled = pitches[selected] === 6;
    get("guide").textContent =
      "Note " +
      (selected + 1) +
      " · " +
      scale[pitches[selected]] +
      " · " +
      (selected === 6 ? "quarter note" : "eighth note") +
      " · " +
      pitches.filter((p, i) => p !== found[i]).length +
      " edits";
  }
  notes.forEach(
    (n, i) =>
      (n.onclick = () => {
        stop();
        selected = i;
        render();
      }),
  );
  for (const [id, d] of [
    ["lower", -1],
    ["raise", 1],
    ["undo", 0],
  ])
    get(id).onclick = () => {
      stop();
      if (d) pitches[selected] += d;
      else pitches = found.slice();
      render();
    };
  function stop() {
    if (channel) channel.disconnect();
    channel = null;
    clearTimeout(timer);
    get("hear").textContent = "Play";
  }
  get("hear").onclick = async () => {
    if (channel) return stop();
    audio ??= new AudioContext();
    await audio.resume();
    channel = audio.createGain();
    channel.connect(audio.destination);
    const start = audio.currentTime;
    pitches.forEach((p, i) => {
      const o = audio.createOscillator(),
        g = audio.createGain(),
        t = start + i * 0.29,
        end = t + (i === 6 ? 0.58 : 0.29);
      o.type = "triangle";
      o.frequency.value = 440 * 2 ** ((midi[p] - 69) / 12);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.17, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(g).connect(channel);
      o.start(t);
      o.stop(end);
    });
    get("hear").textContent = "Stop";
    timer = setTimeout(stop, 2400);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
})();
