/* Reads the part you are looking at out loud, for anyone who would rather listen than read. */
export function startSpeak(button, parts) {
  if (!("speechSynthesis" in window)) return;
  const icon = button.querySelector("use"), word = button.querySelector("span");
  button.hidden = false;
  let on = false;

  const show = v => {
    on = v;
    button.setAttribute("aria-pressed", v);
    icon.setAttribute("href", v ? "#i-stop" : "#i-speak");
    word.textContent = v ? "Stop" : "Listen";
  };
  const here = () => {
    const mid = innerHeight / 2;
    return parts.find(p => { const r = p.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; }) ?? parts[0];
  };

  button.addEventListener("click", () => {
    speechSynthesis.cancel();
    if (on) return show(false);
    const say = new SpeechSynthesisUtterance(here().dataset.say);
    say.lang = "en";
    say.rate = .9;
    say.onend = say.onerror = () => show(false);
    show(true);
    speechSynthesis.speak(say);
  });
  addEventListener("pagehide", () => speechSynthesis.cancel());
}
