// The selling funnel's marks: paywall_shown the moment a paywall card becomes visible again for
// this visitor, cta_click on a press of the offer's button. SiteEvents installs it once per page
// load (components/SiteEvents.tsx); the cards' markup lives in components/Paywall.tsx.
// Props per mark: paywall_shown {where, offer, variant?}, cta_click {moment, offer, variant?}.
export function installShipsiteFunnel(report) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (typeof report !== "function") return;
  const w = window;
  if (w.__shipsiteFunnel) return;
  w.__shipsiteFunnel = true;

  const shown = new WeakSet();
  const read = (el) => {
    const get = (name) => el.getAttribute("data-shipsite-" + name) || "";
    const where = get("where") || get("reason") || get("moment");
    const offer = get("offer");
    const moment = get("moment") || where;
    const variant = get("variant");
    const props = {};
    if (offer) props.offer = offer;
    if (variant) props.variant = variant;
    return { where, moment, props };
  };
  const visible = (el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < (w.innerHeight || 0);
  };
  const show = (el) => {
    if (shown.has(el) || !visible(el)) return;
    shown.add(el);
    const { where, props } = read(el);
    report("paywall_shown", where ? { where, ...props } : props);
  };
  const scan = () => {
    document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => {
      if (!el.__shipsiteWatched) {
        el.__shipsiteWatched = true;
        observer.observe(el);
      }
    });
  };

  let observer;
  if (typeof w.IntersectionObserver === "function") {
    observer = new w.IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) show(entry.target);
      });
    }, { threshold: 0.35 });
  } else {
    observer = { observe: (el) => show(el) };
  }

  scan();
  if (typeof w.MutationObserver === "function") {
    new w.MutationObserver(() => scan()).observe(document.documentElement, { subtree: true, childList: true });
  }
  w.addEventListener("scroll", () => document.querySelectorAll("[data-shipsite-paywall]").forEach(show), { passive: true });

  document.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      const cta = target && target.closest ? target.closest("[data-shipsite-cta]") : null;
      if (!cta) return;
      const { moment, props } = read(cta);
      report("cta_click", moment ? { moment, ...props } : props);
    },
    true,
  );
}
