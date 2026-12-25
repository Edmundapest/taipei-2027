// Taipei 2027 — small, deliberate interactions.
(function () {
  "use strict";

  // 1. Countdown to landing (Sat 27 Mar 2027, 14:10 Taipei time = UTC+8)
  var arrival = new Date("2027-03-27T14:10:00+08:00");
  var el = document.getElementById("countdown");
  if (el) {
    var render = function () {
      var now = new Date();
      var ms = arrival - now;
      if (ms <= 0) {
        var end = new Date("2027-04-04T15:10:00+08:00");
        el.textContent = now <= end ? "In Taipei — 台北" : "Trip complete — 台北 2027";
        return;
      }
      var days = Math.floor(ms / 86400000);
      var hours = Math.floor((ms % 86400000) / 3600000);
      el.textContent = days + (days === 1 ? " day" : " days") + " and " + hours + (hours === 1 ? " hour" : " hours") + " until touchdown — 台北";
    };
    render();
    setInterval(render, 60000);
  }

  // 2. Day rail: highlight the day currently in view.
  var links = Array.prototype.slice.call(document.querySelectorAll(".rail a"));
  var days = Array.prototype.slice.call(document.querySelectorAll(".day"));
  if (links.length && days.length && "IntersectionObserver" in window) {
    var setCurrent = function (id) {
      links.forEach(function (a) {
        if (a.getAttribute("data-day") === id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var io = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (e) { return e.isIntersecting; });
      if (!visible.length) return;
      visible.sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
      setCurrent(visible[0].target.id);
    }, { rootMargin: "-20% 0px -60% 0px", threshold: [0.05, 0.3, 0.6] });
    days.forEach(function (d) { io.observe(d); });
    setCurrent(days[0].id);
  }

  // 3. Booking checklist, remembered per browser.
  var boxes = Array.prototype.slice.call(document.querySelectorAll("#checklist input[type=checkbox]"));
  var KEY = "taipei2027.bookings";
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
  boxes.forEach(function (box) {
    var key = box.getAttribute("data-key");
    if (saved[key]) box.checked = true;
    box.addEventListener("change", function () {
      saved[key] = box.checked;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    });
  });
})();
