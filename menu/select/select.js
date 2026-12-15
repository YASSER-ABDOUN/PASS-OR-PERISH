// Character select screen, shown between the main menu and the game.
(() => {
  const ASSETS = "select/assets/";
  // id = the value department-walk.js reads from ?character=
  const CHARACTERS = [
    { key: "corazon", id: "abdesamed-new", name: "CORAZON", skills: ["Frost Crown", "Snowfall"], story: "\"CORAZON\" was a lonely student who spent his years chasing the secret of ice's power, hoping to use it to keep those he loved from being lost. But when he finally mastered the power of ice, he found he had lost everything." },
    { key: "manar", id: "manar", name: "ASTRAEA", skills: ["Bramble", "Heal"], story: "\"ASTRAEA\" was a quiet girl who didn't talk much, but she found in roses her own language and her silent strength. She turns her thorns into swords and her petals into healing, protecting those she loves and tending their wounds, and making anyone who hurts them pay the price." },
    { key: "yasser", id: "yasser", name: "AZEAL", skills: ["Shockwave", "Tempo"], story: "In a city whose noise never settles, \"AZEAL\" caught the echoes of the past that everyone else ignores, and learned to shape them into waves of sound. He no longer uses them to remember what has passed, but to stay alive in the face of what is yet to come." },
    { key: "anaghim", id: "anaghim", name: "MEL", skills: ["Storm", "Rift"], story: "\"MEL\" was a strange girl who drifted between worlds, chasing a forgotten truth whose features even she can't remember. She carries violet lightning and a restless wind in her hands, and goes after a secret that may reveal to her who she is." }
  ];

  function el(tag, className, props = {}) {
    return Object.assign(document.createElement(tag), { className }, props);
  }
  const img = (className, file, alt = "") => el("img", className, { src: ASSETS + file, alt, draggable: false });

  // Preload so switching characters is instant
  CHARACTERS.forEach(c => ["hero-", "panel-"].forEach(p => { new Image().src = `${ASSETS}${p}${c.key}.png`; }));

  window.openCharacterSelect = ({ onConfirm, onBack, menuStep, sound = () => {} }) => {
    const screen = el("div", "cs-screen");
    const box = el("div", "cs-box");
    const events = new AbortController();
    let current = 0;

    function close() {
      events.abort();
      screen.remove();
    }
    function confirm() {
      sound(880);
      close();
      onConfirm(CHARACTERS[current].id);
    }
    function back() {
      sound(330);
      close();
      onBack();
    }

    const views = CHARACTERS.map((c, index) => {
      const card = el("button", `cs-card cs-card-${index}`, { type: "button" });
      card.append(img("", `card-${c.key}.png`), el("span", "cs-card-name", { textContent: c.name }));
      card.onclick = () => { sound(440); select(index); };

      const hero = img("cs-hero", `hero-${c.key}.png`, c.name);
      const panel = el("section", "cs-panel");
      panel.append(img("", `panel-${c.key}.png`));
      panel.append(el("h2", "cs-name", { textContent: c.name }));
      const skills = el("div", "cs-skills");
      skills.append(
        el("span", "cs-skill", { textContent: `Q \u00b7 ${c.skills[0]}` }),
        el("span", "cs-skill", { textContent: `E \u00b7 ${c.skills[1]}` })
      );
      panel.append(skills);
      panel.append(el("p", "cs-story", { textContent: c.story }));
      box.append(card, hero, panel);
      return { card, hero, panel };
    });

    function select(index) {
      current = (index + views.length) % views.length;
      views.forEach(({ card, hero, panel }, i) => {
        const on = i === current;
        card.classList.toggle("selected", on);
        card.setAttribute("aria-pressed", on);
        hero.hidden = panel.hidden = !on;
      });
      views[current].card.focus();
    }

    const ok = el("button", "cs-confirm", { type: "button" });
    ok.append(img("", "confirm.png", "Confirm"));
    ok.onclick = confirm;
    const backButton = el("button", "cs-back", { type: "button", textContent: "Back" });
    backButton.onclick = back;

    box.append(img("cs-title", "title.png", "Character select"), ok, backButton);
    screen.append(box);
    document.body.append(screen);
    select(0);

    window.addEventListener("keydown", event => {
      const step = menuStep(event);
      if (step) {
        event.preventDefault();
        sound(440);
        select(current + step);
      } else if (event.key === "Escape") {
        back();
      } else if (event.key === "Enter" && document.activeElement !== backButton) {
        event.preventDefault();
        if (!event.repeat) confirm();
      }
    }, { signal: events.signal });
  };
})();
