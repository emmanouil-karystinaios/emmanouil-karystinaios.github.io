(() => {
  // ScorePrompts, Figure 1a. These rows come from the same query.
  const evidence = [
    [
      ["V7"],
      "The measure summary assigns V7 in C major and marks an approach to a cadence.",
    ],
    [
      ["V7", "V7", "V7", "V"],
      "Beats 123–125 agree with the summary. Beat 126 drops the seventh. A single label for the whole bar hides that change.",
    ],
    [
      ["B2", "D4", "G3", "D3", "D5"],
      "The sampled rows carry V65. The low B supports a first inversion. These sampled pitches alone do not establish the seventh.",
    ],
  ];
  const byId = (id) => document.getElementById(id);
  const panel = byId("evidence");
  function choices(key, update) {
    const buttons = document.querySelectorAll("[data-" + key + "]");
    function activate(item) {
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === item)),
      );
      update(item.dataset[key]);
    }
    buttons.forEach((b) => (b.onclick = () => activate(b)));
    activate(buttons[0]);
  }
  choices("level", (level) => {
    const [items, description] = evidence[level];
    panel.firstElementChild.replaceChildren(
      ...items.map((value, i) => {
        const part = document.createElement("span");
        part.textContent = value;
        if (level === "1") {
          const beat = document.createElement("small");
          beat.textContent = "Beat " + (123 + i);
          part.append(beat);
        }
        return part;
      }),
    );
    panel.querySelector("p").textContent = description;
  });

  // One original bar. Both MusicXML files are engraved with Verovio.
  const readings = {
    treble: ["E4", "G4", "A4", "C5", "B4", "G4", "E4"],
    bass: ["G2", "B2", "C3", "E3", "D3", "B2", "G2"],
  };
  const hear = byId("hear"),
    strip = byId("pitches");
  let context, selected, output, request;
  function silence() {
    cancelAnimationFrame(request);
    if (output) {
      output.disconnect();
      output = null;
    }
    for (const n of strip.children) n.classList.remove("sounding");
    hear.textContent = "Play passage";
  }
  choices("clef", (clef) => {
    silence();
    selected = clef;
    document
      .querySelectorAll("[data-engraving],[data-score]")
      .forEach(
        (n) => (n.hidden = (n.dataset.engraving || n.dataset.score) !== clef),
      );
    strip.replaceChildren(
      ...readings[clef].map((pitch) => {
        const note = document.createElement("span");
        note.textContent = pitch;
        return note;
      }),
    );
  });
  hear.onclick = async () => {
    if (output) {
      silence();
      return;
    }
    try {
      context ??= new AudioContext();
      await context.resume();
      if (output) return;
      output = context.createGain();
      output.connect(context.destination);
      const start = context.currentTime + 0.03,
        step = 0.32;
      readings[selected].forEach(([name, octave], i) => {
        const pitch =
          12 * (Number(octave) + 1) +
          { C: 0, D: 2, E: 4, G: 7, A: 9, B: 11 }[name];
        const tone = context.createOscillator(),
          gain = context.createGain(),
          t = start + i * step,
          end = t + (i === 6 ? 2 : 1) * step;
        tone.type = "triangle";
        tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.17, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        tone.connect(gain).connect(output);
        tone.start(t);
        tone.stop(end);
      });
      hear.textContent = "Stop";
      function tick() {
        const i = Math.floor((context.currentTime - start) / step);
        if (i >= 8) {
          silence();
          return;
        }
        Array.from(strip.children).forEach((n, j) =>
          n.classList.toggle("sounding", j === Math.min(i, 6)),
        );
        request = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      silence();
      hear.disabled = true;
      hear.textContent = "Audio unavailable";
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) silence();
  });

  // Restore, Separate, Restore, Table 2. Pairs compare stages 1+2 with 1+2+3.
  const scores = {
    Drums: [5.604, 5.55, 0.015, 0.014, 0.399, 0.368],
    Vocals: [1.486, 1.535, 0.017, 0.017, 0.295, 0.306],
    Bass: [6.956, 6.43, 0.01, 0.01, 0.391, 0.339],
    Guitars: [3.045, 3.07, 0.013, 0.013, 0.226, 0.222],
    Keyboards: [6.66, 6.618, 0.011, 0.01, 0.325, 0.339],
    Synthesizers: [3.102, 3.131, 0.016, 0.016, 0.583, 0.541],
    Percussion: [0.823, 0.783, 0.016, 0.016, 0.878, 0.785],
    Orchestral: [4.698, 4.662, 0.015, 0.015, 0.409, 0.433],
    Overall: [4.047, 3.972, 0.014, 0.014, 0.293, 0.274],
  };
  const stem = byId("stem");
  for (const name of Object.keys(scores)) stem.add(new Option(name, name));
  function compare() {
    const values = scores[stem.value],
      table = byId("results");
    table.replaceChildren();
    const changes = ["MMSNR ↑", "ZIMT ↓", "FAD ↓"].map((name, i) => {
      const [a, b] = values.slice(i * 2, i * 2 + 2),
        delta = (b - a) * (i === 0 ? 1 : -1);
      const row = table.insertRow(),
        title = document.createElement("th");
      title.scope = "row";
      title.textContent = name;
      row.append(title);
      for (const value of [a, b]) {
        const cell = row.insertCell();
        cell.textContent = value.toFixed(3);
        if (delta !== 0 && value === (delta > 0 ? b : a))
          cell.classList.add("better");
      }
      return (
        name.split(" ")[0] +
        (delta > 0 ? " improves" : delta < 0 ? " worsens" : " is unchanged")
      );
    });
    byId("verdict").textContent = changes.join(", ") + ".";
  }
  stem.onchange = compare;
  compare();
})();
