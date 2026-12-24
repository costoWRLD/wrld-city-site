import { startDrive } from "./drive.js";

const { gsap, ScrollTrigger } = window;   // from /vendor
gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

startDrive({ canvas: $("#drive"), pad: $$(".pad button"), score: $("#score"), section: $("#try") });
playButtons();
garage();

/* The name and the small Play button wait until the big one has left the screen. */
new IntersectionObserver(([e]) => $("#bar").classList.toggle("on", !e.isIntersecting), { rootMargin: "-30% 0px 0px" })
  .observe($(".hero .play"));

const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => {
  hero();
  trip();
  gsap.fromTo(".last__city", { scale: 1.25, yPercent: -4 }, { scale: 1, yPercent: 0, ease: "none", scrollTrigger: { trigger: ".last", start: "top bottom", end: "bottom bottom", scrub: true } });
  gsap.from(".last__words", { xPercent: -100, ease: "power3.out", duration: .7, scrollTrigger: { trigger: ".last", start: "top 45%" } });
});
mm.add("(prefers-reduced-motion: reduce)", () => {
  $(".trip").classList.add("trip--still");
  return () => $(".trip").classList.remove("trip--still");
});

/* The yellow panel slams in, then the van pulls up. Scrolling away, the van drives off. */
function hero() {
  const slab = [".hero__bands i:nth-child(1)", ".hero__bands i:nth-child(2)", ".hero__slab"];
  const wide = !matchMedia("(max-width: 760px), (max-width: 1100px) and (orientation: portrait)").matches;
  gsap.timeline({ defaults: { ease: "power4.out" } })
    .from(slab, { [wide ? "xPercent" : "yPercent"]: -100, duration: .8, stagger: .09 })
    .from(".hero__name", { xPercent: -40, opacity: 0, duration: .6 }, .35)
    .from([".hero__kind", ".hero__lead", ".hero__fact"], { y: 26, opacity: 0, duration: .45, stagger: .07 }, .5)
    // Moves, but is never hidden. Its CSS transition is off until it lands, or the two fight over it.
    .fromTo(".hero .play", { y: 30, transition: "none" }, { y: 0, duration: .5, ease: "back.out(3)", clearProps: "transform,transition" }, .25)
    .from(".hero__van", { xPercent: 70, duration: 1.15, ease: "back.out(1.15)" }, .3);

  gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } })
    .to(".hero__city img", { scale: 1.16, ease: "none" }, 0)
    .to(".hero__van", { x: () => innerWidth * .55, ease: "power1.in", immediateRender: false }, 0);
}

/* One delivery, driven by the scroll wheel: van, bread, three rings, money. */
function trip() {
  const stage = $(".trip__stage"), world = $(".trip__world"), van = $(".trip__van"), load = $(".trip__load");
  const steps = $$(".step"), rings = Object.fromEntries($$(".ring").map(r => [r.dataset.at, r]));
  const stops = { bread: .26, r1: .47, r2: .66, r3: .9 };
  const purse = { v: 0 };
  let far = 0, vanX = 0;

  // The rings stand where the van will be at each stop.
  const measure = () => {
    far = world.scrollWidth - stage.clientWidth;
    vanX = van.offsetLeft + van.offsetWidth * .5;
    for (const [k, at] of Object.entries(stops)) rings[k].style.left = `${vanX + far * at}px`;
  };
  measure();

  gsap.set(steps, { xPercent: 0, autoAlpha: 0 });
  gsap.set(load, { scale: 0, transformOrigin: "50% 100%" });

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".trip", start: "top top", end: () => `+=${Math.max(far * .85, innerHeight * 3)}`, pin: stage, scrub: .5, invalidateOnRefresh: true, onRefreshInit: measure }
  });
  tl.to(world, { x: () => -far, duration: 1 }, 0)
    .to(".trip__clouds", { xPercent: -28, duration: 1 }, 0)
    .fromTo(van, { x: () => -vanX - van.offsetWidth }, { x: 0, duration: .09, ease: "power2.out" }, 0);

  const show = (i, from, to) => {
    tl.fromTo(steps[i], { x: 120, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .03, ease: "power2.out" }, from);
    if (to) tl.to(steps[i], { x: -120, autoAlpha: 0, duration: .025, ease: "power2.in" }, to);
  };
  show(0, .02, .15);
  show(1, .18, .345);
  show(2, .375, .8);
  show(3, .83);

  tl.to(rings.bread, { scale: 1.35, autoAlpha: 0, duration: .03 }, stops.bread + .012)
    .to(load, { scale: 1, duration: .03, ease: "back.out(3)" }, stops.bread + .005);
  for (const k of ["r1", "r2", "r3"]) tl.to(rings[k], { scale: 1.35, autoAlpha: 0, duration: .03 }, stops[k] + .012);
  tl.to(load, { scale: 0, duration: .02 }, stops.r3 + .005)
    .to(purse, { v: 200, duration: .05, onUpdate: () => { $("#purse").textContent = Math.round(purse.v); } }, stops.r3 + .02);

  // Coins fly from the van to the purse when the last ring is reached.
  const box = $(".coins");
  box.innerHTML = Array.from({ length: 9 }, () => '<svg><use href="#i-coin"/></svg>').join("");
  $$("svg", box).forEach((c, i) => {
    const a = -Math.PI * (.12 + .76 * (i / 8));
    tl.fromTo(c, { x: 0, y: 0, scale: 0 }, { x: Math.cos(a) * 240, y: Math.sin(a) * 230, scale: 1, duration: .03, ease: "power2.out" }, stops.r3 + .008 + i * .002)
      .to(c, { y: "+=120", scale: 0, duration: .03, ease: "power1.in" }, stops.r3 + .05 + i * .002);
  });

  // A small bounce, only while the wheels are turning.
  const bob = gsap.to([van, load], { y: -4, duration: .13, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });
  let rest;
  ScrollTrigger.create({ trigger: ".trip", start: "top top", end: () => tl.scrollTrigger.end, onUpdate: () => { bob.play(); clearTimeout(rest); rest = setTimeout(() => bob.pause(), 160); } });
  addEventListener("load", () => ScrollTrigger.refresh());
}

/* Pick a car: the old one drives out, the new one drives in, and the wall takes its colour. */
function garage() {
  const paint = { van: "#4FD3E6", hatch: "#FF5A3C", muscle: "#FFC629" };
  const el = $(".garage"), cars = $$("[data-car]"), picks = $$("[data-pick]");
  let now = "van";
  picks.forEach(b => b.addEventListener("click", () => {
    const next = b.dataset.pick;
    if (next === now) return;
    const out = cars.find(c => c.dataset.car === now), into = cars.find(c => c.dataset.car === next);
    now = next;
    picks.forEach(p => p.setAttribute("aria-pressed", p === b));
    cars.forEach(c => { gsap.killTweensOf(c); if (c !== out && c !== into) c.hidden = true; });
    into.hidden = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(el, { "--paint": paint[next], duration: calm ? 0 : .4 });
    gsap.to(out, { x: -innerWidth, duration: calm ? 0 : .45, ease: "power2.in", onComplete: () => { out.hidden = now !== out.dataset.car; } });
    gsap.fromTo(into, { x: innerWidth }, { x: 0, duration: calm ? 0 : .7, delay: calm ? 0 : .18, ease: "back.out(1.2)" });
  }));
}

/* Phones have no keyboard, so Play offers to send the link to a computer. */
function playButtons() {
  const box = $("#phone"), send = $("#send"), url = $("[data-play]").href;
  const phone = matchMedia("(hover: none) and (pointer: coarse)");
  $$("[data-play]").forEach(a => a.addEventListener("click", e => {
    if (!phone.matches) return;
    e.preventDefault();
    box.showModal();
  }));
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  send.addEventListener("click", async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Wrld City", url });
      else { await navigator.clipboard.writeText(url); send.textContent = "Link copied"; }
    } catch { /* closed without sending */ }
  });
}
