(() => {
  const byId = (id) => document.getElementById(id);
  function choose(key, fn, initial = 0) {
    const items = document.querySelectorAll("[data-" + key + "]");
    function select(i) {
      items.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      fn(i);
    }
    items.forEach((b, i) => (b.onclick = () => select(i)));
    select(initial);
    return select;
  }
  const stages = [
    "Measure 32 · C major · V7. Beats 123–125 · V7. Beat 126 · V. Sampled notes · B2, D4, G3, D3, D5.",
    "The model identifies dominant harmony and a possible cadence approach. Flag a disagreement on the last beat and preserve the inversion from the note rows.",
    "Lead with the feeling of suspension. Explain the dominant’s role, then qualify the seventh. Avoid claiming a resolution without the next bar.",
    "The music leans towards a resting point. A dominant seventh holds much of the bar in tension, but the analysis drops the seventh on the final beat. We still need the next bar to hear how it resolves.",
  ];
  const phase = choose(
    "step",
    (i) => (byId("process").textContent = stages[i]),
    3,
  );
  let timer;
  function cancelTrace() {
    clearInterval(timer);
    timer = null;
    byId("trace").textContent = "Trace the answer";
  }
  byId("trace").onclick = () => {
    if (timer) {
      cancelTrace();
      return;
    }
    let i = 0;
    phase(i);
    byId("trace").textContent = "Stop trace";
    timer = setInterval(() => {
      phase(++i);
      if (i === 3) cancelTrace();
    }, 3200);
  };
  document
    .querySelectorAll("[data-step]")
    .forEach((b) => b.addEventListener("click", cancelTrace));
  const qa = [
    [
      /beat|agree|chang|126|last|end/i,
      0,
      "Beats 123–125 carry V7. Beat 126 carries V. That last beat is the detail a bar-level summary leaves out.",
    ],
    [
      /note|bass|pitch|inversion|voic/i,
      0,
      "The sampled pitches are B2, D4, G3, D3 and D5. B in the bass supports first inversion. The sampled rows carry V65, although the sample alone does not establish F.",
    ],
    [
      /cadence|resol|tension|why|resting/i,
      1,
      "The model marks a cadence approach. In C major the dominant points towards C. The prediction concerns the approach, so it does not prove a cadence has already landed.",
    ],
    [/plan|writer|organis|organiz/i, 2, stages[2]],
    [
      /key|chord|harmon|dominant|seventh|V7/i,
      1,
      "The local key is C major. G, B and D form the dominant triad. Adding F gives V7, the bar-level prediction.",
    ],
    [/describe|summar|piece|measure 32|passage/i, 3, stages[3]],
  ];
  function ask(q) {
    cancelTrace();
    const log = byId("dialogue");
    const [, tab, answer] = qa.find(([pattern]) => pattern.test(q)) || [
      null,
      3,
      "This example covers measure 32. Ask about its notes, harmony or beats, or open ScorePrompts for another passage.",
    ];
    phase(tab);
    const prompt = document.createElement("strong"),
      reply = document.createElement("p");
    prompt.textContent = q;
    reply.textContent = answer;
    log.append(prompt, reply);
    while (log.children.length > 6) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  byId("ask").onsubmit = (e) => {
    e.preventDefault();
    const input = e.target.querySelector("input");
    if (input.value.trim()) ask(input.value.trim());
    input.value = "";
  };
  document
    .querySelectorAll(".suggestions button")
    .forEach((b) => (b.onclick = () => ask(b.textContent)));
  const curves = [
    [0, -0.5, -0.8, -0.9],
    [0, -0.2, 0.4, 0.8],
    [0, 0.4, 1, 1],
  ];
  const shared = "A reasonable place to sleep for the price.";
  const reviews = [
    [
      shared,
      "The room, TV and pool fall short.",
      "The price feels excessive and the stay is a gamble.",
      "“Poor people have to suffer in this bad place.”",
    ],
    [
      shared,
      "A cramped room lacks a microwave, fridge and coffee maker.",
      "Better-equipped hotels cost less.",
      "The reviewer suggests comparing prices and amenities.",
    ],
    [
      shared,
      "The low price includes everything you need.",
      "The room is comfortable and the staff are welcoming.",
      "“I recommend this place to all my friends and they love it too, so it’s super popular!”",
    ],
  ];
  let arc = 2,
    sentence = 3;
  function paint() {
    const points = curves[arc].map((v, i) => [56 + i * 102, 64 - 50 * v]);
    byId("curve").setAttribute("points", points.join(" "));
    byId("arc")
      .querySelectorAll("circle")
      .forEach((c) => c.remove());
    points.forEach(([x, y], i) => {
      const dot = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "circle",
      );
      for (const [k, v] of Object.entries({
        cx: x,
        cy: y,
        r: i === sentence ? 7 : 4,
        fill: i === sentence ? "#a04430" : "#315f96",
      }))
        dot.setAttribute(k, v);
      byId("arc").append(dot);
    });
    const out = byId("excerpt"),
      label = document.createElement("small"),
      quote = document.createElement("p");
    label.textContent =
      ["8 edits", "Original", "6 edits"][arc] +
      " · Sentence " +
      (sentence + 1) +
      " · " +
      (arc === 1 ? "Score " : "Target ") +
      curves[arc][sentence].toFixed(1);
    quote.textContent = reviews[arc][sentence];
    out.replaceChildren(label, quote);
  }
  choose(
    "sentence",
    (i) => {
      sentence = i;
      paint();
    },
    3,
  );
  choose(
    "arc",
    (i) => {
      arc = i;
      paint();
    },
    2,
  );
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
