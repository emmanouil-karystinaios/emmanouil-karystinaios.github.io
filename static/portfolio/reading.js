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

  // Label positions follow the four change points in the published Correct view.
  const svg = document.querySelector("#reading svg"),
    labels = document.querySelector("#labels"),
    region = document.querySelector("#region"),
    explanation = document.querySelector("#explanation"),
    choices = document.querySelectorAll("[data-rn]");
  const original = labels.cloneNode(true),
    description = svg.getAttribute("aria-label");
  const notes = {
    original:
      "The model assigns V65 to 7 note rows and V6 to 5. Try one reading for the entire bar.",
    V65: "All 12 rows now carry V65. The seventh is part of the underlying chord, even when it isn’t sounding.",
    V6: "All 12 rows now carry V6. This reading treats the passage as a dominant triad in first inversion.",
  };
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  function choose(mode, animate = true) {
    const reset = mode === "original";
    for (const choice of choices)
      choice.setAttribute("aria-pressed", String(choice.dataset.rn === mode));
    labels.replaceChildren(...original.cloneNode(true).children);
    if (!reset) {
      const label = labels.firstElementChild;
      label.textContent = mode;
      label.setAttribute("x", "500");
      label.setAttribute("font-size", "14");
      label.setAttribute("y", "541");
      labels.replaceChildren(label);
    }
    svg.setAttribute(
      "aria-label",
      reset ? description : "Measure 32 now has a single " + mode + " label.",
    );
    explanation.textContent = notes[mode];
    document.querySelector(".tones").dataset.mode = mode;
    if (animate && motion.matches && labels.animate) {
      for (const node of [labels, region])
        node.getAnimations().forEach((a) => a.cancel());
      region.animate([{ opacity: 0.32 }, { opacity: 0.09 }], {
        duration: 500,
        easing: "ease-out",
      });
      labels.animate(
        [
          { opacity: 0, transform: "translateY(-5px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 300, easing: "ease-out" },
      );
    }
  }
  choices.forEach(
    (button) => (button.onclick = () => choose(button.dataset.rn)),
  );
  choose("original", false);
  document.querySelector("#editor").hidden = false;
})();
