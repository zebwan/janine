// ---------- helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.add("js");

// Run after DOM is ready (safe even if you use defer)
window.addEventListener("DOMContentLoaded", () => {
  // ---------- header: class toggles only ----------
  try {
    (function headerMode() {
      const header = document.querySelector("[data-header]");
      const topbar = document.querySelector(".topbar");
      if (!header) return;

const logo = header.querySelector("[data-logo]") || header.querySelector(".brand__logo");

const setMode = () => {
  const y = window.scrollY || 0;
  const isTop = y < 18;

  header.classList.toggle("is-top", isTop);
  header.classList.toggle("is-scrolled", !isTop);

  // swap logo based on header state
  if (logo) {
    const topSrc = logo.getAttribute("data-logo-top") || "assets/img/logo/2.png";
    const scrolledSrc = logo.getAttribute("data-logo-scrolled") || "assets/img/logo/1.png";
    const nextSrc = isTop ? topSrc : scrolledSrc;

    if (logo.getAttribute("src") !== nextSrc) {
      logo.setAttribute("src", nextSrc);
    }
  }

  if (topbar) {
    header.classList.toggle("has-topbar", !topbar.classList.contains("is-hidden"));
  }
};


      setMode();
      window.addEventListener("scroll", setMode, { passive: true });
    })();
  } catch (e) {
    console.error("[headerMode]", e);
  }

  // Topbar close (class only)
  try {
    (function topbarClose() {
      const btn = document.querySelector("[data-close-topbar]");
      const topbar = document.querySelector(".topbar");
      if (!btn || !topbar) return;

      btn.addEventListener("click", () => {
        topbar.classList.add("is-hidden");
        document.querySelector("[data-header]")?.classList.remove("has-topbar");
      });
    })();
  } catch (e) {
    console.error("[topbarClose]", e);
  }

  // ---------- mobile nav ----------
  try {
    (function mobileNav() {
      const toggle = document.querySelector("[data-nav-toggle]");
      const panel = document.querySelector("[data-nav-panel]");
      if (!toggle || !panel) return;

      const close = () => {
        panel.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.classList.remove("is-open");
      };

      toggle.addEventListener("click", () => {
        const open = !panel.classList.contains("is-open");
        panel.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.classList.toggle("is-open", open);
      });

      document.addEventListener("click", (e) => {
        if (!panel.classList.contains("is-open")) return;
        if (panel.contains(e.target) || toggle.contains(e.target)) return;
        close();
      });

      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") close();
      });
    })();
  } catch (e) {
    console.error("[mobileNav]", e);
  }

// ---------- HERO: autoplay slideshow (3s), smooth fade + copy sync + zoom re-trigger ----------
try {
  (function heroSlideshow() {
    const hero = document.querySelector("[data-hero]");
    if (!hero) return;

    const slides = Array.from(hero.querySelectorAll(".heroSlide[data-slide]"));
    if (slides.length < 2) {
      console.warn("[hero] Not enough slides found:", slides.length);
      return;
    }

    // Copy hooks
    const copyWrap = hero.querySelector("[data-hero-copy]");
    const kickerEl = hero.querySelector("[data-hero-kicker]");
    const titleEl  = hero.querySelector("[data-hero-title]");
    const accentEl = hero.querySelector("[data-hero-accent]");
    const subEl    = hero.querySelector("[data-hero-sub]");

    // Preload hero images
    slides.forEach((s, i) => {
      const img = s.querySelector("img");
      if (!img) return;

      try { img.loading = "eager"; } catch {}
      img.decoding = "async";

      const pre = new Image();
      pre.src = img.currentSrc || img.src;

      if (i === 0) {
        try { img.fetchPriority = "high"; } catch {}
      }
    });

    let idx = slides.findIndex((s) => s.classList.contains("is-active"));
    if (idx < 0) idx = 0;

    const intervalMs = 3000; // requested
    let timer = null;

    const animateCopy = () => {
      if (!copyWrap) return;
      copyWrap.classList.remove("is-swap");
      void copyWrap.offsetWidth; // restart animation
      copyWrap.classList.add("is-swap");
      window.setTimeout(() => copyWrap.classList.remove("is-swap"), 520);
    };

    const syncCopy = (slide) => {
      const { kicker, title, accent, sub } = slide.dataset;

      if (kickerEl) kickerEl.textContent = kicker || "";
      if (titleEl)  titleEl.textContent  = title  || "";
      if (accentEl) accentEl.textContent = accent || "";
      if (subEl)    subEl.textContent    = sub    || "";

      animateCopy();
    };

    const restartZoom = (slide) => {
      // Re-trigger CSS animation on the active slide image
      const img = slide.querySelector("img");
      if (!img) return;
      img.style.animation = "none";
      void img.offsetHeight; // force reflow
      img.style.animation = "";
    };

    const setActive = (i) => {
      idx = (i + slides.length) % slides.length;

      slides.forEach((s, k) => s.classList.toggle("is-active", k === idx));
      syncCopy(slides[idx]);
      restartZoom(slides[idx]);
    };

    const loop = () => {
      timer = window.setTimeout(() => {
        setActive(idx + 1);
        loop();
      }, intervalMs);
    };

    const start = () => {
      if (prefersReduced) return;
      stop();
      loop();
    };

    const stop = () => {
      if (timer) window.clearTimeout(timer);
      timer = null;
    };

    // init
    setActive(idx);
    start();

    // pause on hover (desktop)
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);

    // pause when tab hidden
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    console.log("[hero] slideshow running. slides:", slides.length);
  })();
} catch (e) {
  console.error("[heroSlideshow]", e);
}


  // ---------- ticker marquee ----------
  try {
    (function ticker() {
      const track = document.querySelector("[data-ticker]");
      if (!track || prefersReduced) return;

      const items = Array.from(track.children);
      items.forEach((it) => track.appendChild(it.cloneNode(true)));

      let x = 0;
      const speed = 0.35; // px per frame
      const loop = () => {
        x -= speed;
        const w = track.scrollWidth / 2;
        if (Math.abs(x) >= w) x = 0;
        track.style.transform = `translateX(${x}px)`;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    })();
  } catch (e) {
    console.error("[ticker]", e);
  }

  // ---------- reveal on scroll ----------
  try {
    (function reveal() {
      const els = $$(".reveal");
      if (els.length === 0) return;

      if (!("IntersectionObserver" in window) || prefersReduced) {
        els.forEach((el) => el.classList.add("is-in"));
        return;
      }

      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("is-in");
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.12 }
      );

      els.forEach((el) => io.observe(el));

      setTimeout(() => {
        els.forEach((el) => el.classList.add("is-in"));
      }, 2000);
    })();
  } catch (e) {
    console.error("[reveal]", e);
  }

  // ---------- parallax ----------
  try {
    (function parallax() {
      const els = $$("[data-parallax]");
      if (els.length === 0 || prefersReduced) return;

      let mx = 0,
        my = 0;
      window.addEventListener(
        "mousemove",
        (e) => {
          mx = e.clientX / window.innerWidth - 0.5;
          my = e.clientY / window.innerHeight - 0.5;
        },
        { passive: true }
      );

      const onScroll = () => {
        els.forEach((el) => {
          const rect = el.getBoundingClientRect();
          const center = rect.top + rect.height / 2;
          const v = center / window.innerHeight - 0.5;

          const tx = mx * 8;
          const ty = v * -10 + my * 8;

          el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        });
      };

      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    })();
  } catch (e) {
    console.error("[parallax]", e);
  }

// ---------- drag gallery + auto marquee (IG rail) ----------
try {
  (function dragGallery() {
    const g = document.querySelector("[data-drag-gallery]");
    if (!g) return;

    // 1) Duplicate items once for a seamless loop
    const originals = Array.from(g.children);
    originals.forEach((node) => {
      const clone = node.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.classList.add("is-clone");
      g.appendChild(clone);
    });

    let loopWidth = 0;
    const recalc = () => {
      // After cloning once, half of scrollWidth is the “real” loop length
      loopWidth = g.scrollWidth / 2;
    };
    requestAnimationFrame(recalc);
    window.addEventListener("resize", () => requestAnimationFrame(recalc));

    // 2) Auto-scroll (pauses on hover/drag, resumes from current position)
    const SPEED = 45; // px per second (adjust 30–70 to taste)
    let raf = 0;
    let lastT = 0;

    let paused = false;
    let isDown = false;
    let startX = 0;
    let startScroll = 0;

    const tick = (t) => {
      if (!lastT) lastT = t;
      const dt = t - lastT;
      lastT = t;

      if (!paused && !isDown && loopWidth > 0) {
        g.scrollLeft += (SPEED * dt) / 1000;

        // wrap seamlessly
        if (g.scrollLeft >= loopWidth) g.scrollLeft -= loopWidth;
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const pauseAuto = () => { paused = true; };
    const resumeAuto = () => { paused = false; lastT = 0; };

    // Optional: pause when hovering/focusing
    g.addEventListener("mouseenter", pauseAuto);
    g.addEventListener("mouseleave", resumeAuto);
    g.addEventListener("focusin", pauseAuto);
    g.addEventListener("focusout", resumeAuto);

    // 3) Drag-to-scroll (mouse + touch)
    const down = (e) => {
      isDown = true;
      g.classList.add("dragging");
      pauseAuto();

      startX = e.pageX || e.touches?.[0]?.pageX || 0;
      startScroll = g.scrollLeft;

      // prevent image ghost drag on desktop
      if (e.type === "mousedown") e.preventDefault();
    };

    const move = (e) => {
      if (!isDown) return;

      const x = e.pageX || e.touches?.[0]?.pageX || 0;
      const dx = x - startX;

      g.scrollLeft = startScroll - dx;

      // keep scrollLeft inside loop range for seamless behavior
      if (loopWidth > 0) {
        if (g.scrollLeft < 0) g.scrollLeft += loopWidth;
        if (g.scrollLeft >= loopWidth) g.scrollLeft -= loopWidth;
      }
    };

    const up = () => {
      if (!isDown) return;
      isDown = false;
      g.classList.remove("dragging");

      // resume from the exact point where user stopped
      resumeAuto();
    };

    g.addEventListener("mousedown", down);
    g.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);

    g.addEventListener("touchstart", down, { passive: true });
    g.addEventListener("touchmove", move, { passive: true });
    g.addEventListener("touchend", up);

    // Pause when tab is hidden (keeps CPU low)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pauseAuto();
      else resumeAuto();
    });
  })();
} catch (e) {
  console.error("[dragGallery]", e);
}


  // ---------- product rail buttons ----------
  try {
    (function railButtons() {
      const rail = document.querySelector("[data-rail]");
      if (!rail) return;

      const left = document.querySelector("[data-scroll-left]");
      const right = document.querySelector("[data-scroll-right]");
      const step = () => Math.min(rail.clientWidth * 0.9, 520);

      left?.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: "smooth" }));
      right?.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: "smooth" }));
    })();
  } catch (e) {
    console.error("[railButtons]", e);
  }

  // ---------- toast ----------
  function showToast(msg) {
    const t = document.querySelector("[data-toast]");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove("is-show"), 2400);
  }

  try {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-toast]");
      if (btn && btn !== document.querySelector("[data-toast]")) {
        const msg = btn.getAttribute("data-toast") || "Done.";
        showToast(msg);
      }
    });
  } catch (e) {
    console.error("[toast]", e);
  }

  // ---------- search modal ----------
  try {
    (function searchModal() {
      const modal = document.querySelector("[data-search-modal]");
      const open = document.querySelector("[data-open-search]");
      const closes = $$("[data-close-search]");
      if (!modal || !open) return;

      const set = (state) => {
        modal.classList.toggle("is-open", state);
        modal.setAttribute("aria-hidden", state ? "false" : "true");
        if (state) setTimeout(() => $(".modal__input", modal)?.focus(), 50);
      };

      open.addEventListener("click", () => set(true));
      closes.forEach((b) => b.addEventListener("click", () => set(false)));
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") set(false);
      });
    })();
  } catch (e) {
    console.error("[searchModal]", e);
  }

  // ---------- cart drawer ----------
  try {
    (function cart() {
      const drawer = document.querySelector("[data-cart]");
      const open = document.querySelector("[data-open-cart]");
      const closes = $$("[data-close-cart]");
      const itemsEl = document.querySelector("[data-cart-items]");
      const totalEl = document.querySelector("[data-cart-total]");
      const badge = document.querySelector("[data-cart-badge]");

      if (!drawer || !open || !itemsEl || !totalEl || !badge) return;

      const cart = [];

      const formatRM = (n) => {
        const x = Number(n || 0);
        return "RM " + x.toLocaleString("en-MY", { maximumFractionDigits: 0 });
      };

      const render = () => {
        badge.textContent = String(cart.length);

        if (cart.length === 0) {
          itemsEl.innerHTML = `<p class="muted">Your cart is empty.</p>`;
          totalEl.textContent = formatRM(0);
          return;
        }

        let total = 0;
        itemsEl.innerHTML = cart
          .map((p, i) => {
            total += p.price;
            return `
              <div class="cartItem" style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid rgba(18,18,18,.10);">
                <img src="${p.img}" alt="" style="width:68px;height:78px;object-fit:cover;border-radius:14px;border:1px solid rgba(18,18,18,.12);background:#fff;">
                <div style="flex:1;">
                  <div style="display:flex;justify-content:space-between;gap:10px;">
                    <strong style="font-family:var(--serif);font-weight:500;">${p.name}</strong>
                    <button type="button" data-remove="${i}" class="iconBtn" style="width:34px;height:34px;border-radius:12px;">×</button>
                  </div>
                  <div style="margin-top:6px;font-size:12px;letter-spacing:.10em;text-transform:uppercase;color:rgba(18,18,18,.65);">
                    ${formatRM(p.price)}
                  </div>
                </div>
              </div>
            `;
          })
          .join("");

        totalEl.textContent = formatRM(total);
      };

      const setOpen = (state) => {
        drawer.classList.toggle("is-open", state);
        drawer.setAttribute("aria-hidden", state ? "false" : "true");
      };

      open.addEventListener("click", () => setOpen(true));
      closes.forEach((b) => b.addEventListener("click", () => setOpen(false)));
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
      });

      document.addEventListener("click", (e) => {
        const add = e.target.closest("[data-add]");
        const enquire = e.target.closest("[data-enquire]");
        const rm = e.target.closest("[data-remove]");

        if (add) {
          const card = add.closest("[data-product]");
          if (!card) return;
          cart.push({
            name: card.dataset.name,
            price: Number(card.dataset.price || 0),
            img: card.dataset.img,
          });
          render();
          setOpen(true);
          showToast("Added to cart.");
        }

        if (enquire) {
          showToast("Enquiry request sent (mock).");
        }

        if (rm) {
          const i = Number(rm.getAttribute("data-remove"));
          cart.splice(i, 1);
          render();
          showToast("Removed.");
        }
      });

      render();
    })();
  } catch (e) {
    console.error("[cart]", e);
  }

  // ---------- quickview ----------
  try {
    (function quickview() {
      const modal = document.querySelector("[data-quickview]");
      if (!modal) return;

      const nameEl = document.querySelector("[data-qv-name]");
      const priceEl = document.querySelector("[data-qv-price]");
      const imgEl = document.querySelector("[data-qv-img]");
      const descEl = document.querySelector("[data-qv-desc]");
      const actions = document.querySelector("[data-qv-actions]");
      const closes = $$("[data-close-quickview]");

      const formatRM = (n) => {
        const x = Number(n || 0);
        return "RM " + x.toLocaleString("en-MY", { maximumFractionDigits: 0 });
      };

      const setOpen = (state) => {
        modal.classList.toggle("is-open", state);
        modal.setAttribute("aria-hidden", state ? "false" : "true");
      };

      document.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-quickview]");
        if (!btn) return;

        const card = btn.closest("[data-product]");
        if (!card) return;

        const name = card.dataset.name || "Product";
        const price = Number(card.dataset.price || 0);
        const img = card.dataset.img || "assets/img/7.png";
        const mode = card.dataset.mode || "add";

        nameEl.textContent = name;
        imgEl.src = img;
        imgEl.alt = name;

        if (mode === "enquire" || price === 0) {
          priceEl.innerHTML = `<span class="tag">Bespoke</span> Request Quote`;
          descEl.textContent =
            "Made-to-order item. Visit showroom for fabric selection and sizing. Enquire for availability and quotation.";
          actions.innerHTML = `
            <button class="btn" type="button" data-toast="Enquiry request sent (mock).">Enquire</button>
            <button class="btn btn--ghost" type="button" data-close-quickview>Close</button>
          `;
        } else {
          priceEl.textContent = formatRM(price);
          descEl.textContent =
            "Crafted for comfort and proportion — a refined piece designed to elevate your space.";
          actions.innerHTML = `
            <button class="btn" type="button" data-toast="Added to cart.">Add to cart</button>
            <button class="btn btn--ghost" type="button" data-close-quickview>Close</button>
          `;
        }

        setOpen(true);
      });

      closes.forEach((b) => b.addEventListener("click", () => setOpen(false)));
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
      });
    })();
  } catch (e) {
    console.error("[quickview]", e);
  }

// ---------- footer year ----------
try {
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
} catch (e) {
  console.error("[year]", e);
}
// ---------- Inspiration Gallery pager ----------
(function inspoPager(){
  const viewport = document.querySelector("[data-inspo-viewport]");
  const track = document.querySelector("[data-inspo-track]");
  const btnPrev = document.querySelector("[data-inspo-prev]");
  const btnNext = document.querySelector("[data-inspo-next]");
  if(!viewport || !track || !btnPrev || !btnNext) return;

  const items = Array.from(track.children).filter(el => el.classList.contains("inspoCard"));
  if(items.length <= 1) return;

  let index = 0;
  let step = 0;
  let maxIndex = 0;

  const calc = () => {
    const first = items[0].getBoundingClientRect();
    const second = items[1] ? items[1].getBoundingClientRect() : null;
    const gap = second ? Math.max(0, second.left - first.right) : 24;
    step = first.width + gap;

    const visible = Math.max(1, Math.round(viewport.clientWidth / step));
    maxIndex = Math.max(0, items.length - visible);

    index = Math.min(index, maxIndex);
    apply();
  };

  const apply = () => {
    track.style.transform = `translateX(${-index * step}px)`;
    btnPrev.disabled = (index <= 0);
    btnNext.disabled = (index >= maxIndex);
  };

  btnPrev.addEventListener("click", () => {
    index = Math.max(0, index - 1);
    apply();
  });

  btnNext.addEventListener("click", () => {
    index = Math.min(maxIndex, index + 1);
    apply();
  });

  window.addEventListener("resize", () => requestAnimationFrame(calc));
  requestAnimationFrame(calc);
})();


});
