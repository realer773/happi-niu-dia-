/* ==========================================================================
   SCRAPBOOK-2027 — Interactive Motion, Audio & FX Controller
   Dành cho Nguyễn Hồng Như
   ========================================================================== */

(() => {
  "use strict";

  const TOTAL_SCENES = 6;
  const SCENE_TRANSITION_MS = 440;
  const MAX_PARTICLES = 260;

  const prefersReducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const state = {
    currentScene: 1,
    isTransitioning: false,
    audioMissing: false,
    pointerDownPos: null,
  };

  /* ------------------------------------------------------------------------
   * 1. ANTI-FONT-DRIFT: Kiểm tra font tiếng Việt sau khi tải (bọc try/catch)
   * ------------------------------------------------------------------------ */
  function verifyFonts() {
    const html = document.documentElement;
    if (!document.fonts || !document.fonts.ready) {
      html.classList.add("font-fallback-active");
      console.warn("[scrapbook-2027] Trình duyệt không hỗ trợ document.fonts — dùng font dự phòng.");
      return;
    }

    const applyCheck = () => {
      try {
        const scriptOk =
          document.fonts.check('600 28px "Dancing Script"') ||
          document.fonts.check('400 24px "Pacifico"');
        const bodyOk =
          document.fonts.check('500 16px "Quicksand"') ||
          document.fonts.check('500 16px "Nunito"') ||
          document.fonts.check('400 16px "Be Vietnam Pro"');

        if (!scriptOk || !bodyOk) {
          html.classList.add("font-fallback-active");
          console.warn(
            "[scrapbook-2027] Một số webfont tiếng Việt chưa tải kịp hoặc bị chặn mạng — đã kích hoạt .font-fallback-active."
          );
        } else {
          html.classList.remove("font-fallback-active");
        }
      } catch (err) {
        html.classList.add("font-fallback-active");
        console.warn("[scrapbook-2027] Lỗi kiểm tra font:", err);
      }
    };

    try {
      document.fonts.ready.then(applyCheck).catch(() => {
        html.classList.add("font-fallback-active");
      });
    } catch (_) {
      html.classList.add("font-fallback-active");
    }
    window.setTimeout(applyCheck, 2600);
  }

  /* ------------------------------------------------------------------------
   * 2. CANVAS HIỆU ỨNG: HOA NỞ, TIM BAY & PHÁO HOA 2027 (TIẾT CHẾ, AN TOÀN)
   * ------------------------------------------------------------------------ */
  const canvas = document.getElementById("fx-canvas");
  let ctx = null;
  try {
    ctx = canvas ? canvas.getContext("2d") : null;
  } catch (err) {
    console.warn("[scrapbook-2027] Không khởi tạo được Canvas 2D:", err);
  }

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let particles = [];
  let rafId = null;
  let lastFrameTime = 0;

  const FLOWER_PALETTE = ["#FFFDFA", "#DCE8EE", "#E8C9C3", "#F0DFB0", "#AFC8D4"];
  const FIREWORK_PALETTE = ["#F0DFB0", "#E8C9C3", "#AFC8D4", "#C47B6A", "#FFFDFA", "#D8C3A5"];
  const HEART_PALETTE = ["#E8A59E", "#F0B9B3", "#C47B6A", "#F4D6CF"];

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    try {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewWidth = window.innerWidth;
      viewHeight = window.innerHeight;
      canvas.width = Math.round(viewWidth * dpr);
      canvas.height = Math.round(viewHeight * dpr);
      canvas.style.width = `${viewWidth}px`;
      canvas.style.height = `${viewHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } catch (err) {
      console.warn("[scrapbook-2027] Lỗi resize canvas:", err);
    }
  }

  function trimParticles() {
    if (particles.length > MAX_PARTICLES) {
      particles.splice(0, particles.length - MAX_PARTICLES);
    }
  }

  function ensureLoop() {
    if (rafId !== null || !ctx || document.hidden) return;
    lastFrameTime = performance.now();
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Sinh vòng 6–10 bông hoa nhỏ nở quanh cú chạm
  function spawnFlowerRing(x, y) {
    if (!ctx) return;
    const count = prefersReducedMotion ? 5 : 6 + Math.floor(Math.random() * 5);
    const baseAngle = Math.random() * Math.PI * 2;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = prefersReducedMotion ? 16 : 36 + Math.random() * 32;
      const size = 5 + Math.random() * 4.5;

      particles.push({
        kind: "flower",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.92,
        gravity: 14,
        size,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 2.6,
        alpha: 0.95,
        decay: prefersReducedMotion ? 1.5 : 1.15 + Math.random() * 0.35,
        color: FLOWER_PALETTE[i % FLOWER_PALETTE.length],
        centerColor: "#A98667",
      });
    }

    trimParticles();
    ensureLoop();
  }

  // Sinh tim nhỏ bay lên nhẹ nhàng khi mở/đọc thư
  function spawnFloatingHearts(count = 10) {
    if (!ctx) return;
    const actualCount = prefersReducedMotion ? 4 : count;
    for (let i = 0; i < actualCount; i++) {
      window.setTimeout(() => {
        if (document.hidden || !ctx) return;
        const x = viewWidth * (0.14 + Math.random() * 0.72);
        const y = viewHeight * (0.72 + Math.random() * 0.22);
        particles.push({
          kind: "heart",
          x,
          y,
          vx: (Math.random() - 0.5) * 28,
          vy: -(48 + Math.random() * 38),
          drag: 0.992,
          gravity: -6,
          size: 7 + Math.random() * 6,
          rotation: (Math.random() - 0.5) * 0.5,
          vr: (Math.random() - 0.5) * 0.8,
          alpha: 0.88,
          decay: 0.38 + Math.random() * 0.18,
          color: HEART_PALETTE[i % HEART_PALETTE.length],
        });
        trimParticles();
        ensureLoop();
      }, i * 160);
    }
  }

  // Sinh một chùm pháo hoa nhẹ nhàng, tiết chế
  function spawnFireworkBurst(x, y, intensity = 1) {
    if (!ctx) return;
    const mainColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    const secondaryColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    const baseCount = prefersReducedMotion ? 10 : Math.round(22 * intensity);
    const innerCount = prefersReducedMotion ? 0 : Math.round(8 * intensity);

    for (let i = 0; i < baseCount; i++) {
      const angle = (Math.PI * 2 * i) / baseCount + (Math.random() - 0.5) * 0.14;
      const speed = (82 + Math.random() * 78) * (prefersReducedMotion ? 0.45 : 1);
      particles.push({
        kind: "spark",
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.96,
        gravity: 86,
        size: 1.8 + Math.random() * 2,
        alpha: 0.92,
        decay: 0.72 + Math.random() * 0.32,
        color: i % 3 === 0 ? secondaryColor : mainColor,
      });
    }

    for (let i = 0; i < innerCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 32 + Math.random() * 50;
      particles.push({
        kind: "spark",
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.94,
        gravity: 60,
        size: 1.4 + Math.random() * 1.4,
        alpha: 0.9,
        decay: 0.95 + Math.random() * 0.3,
        color: "#FFFDFA",
      });
    }

    trimParticles();
    ensureLoop();
  }

  function celebrateLetterOpen() {
    spawnFloatingHearts(10);
    window.setTimeout(() => {
      if (document.hidden) return;
      spawnFireworkBurst(viewWidth * 0.18, viewHeight * 0.24, 0.75);
    }, 180);
    window.setTimeout(() => {
      if (document.hidden) return;
      spawnFireworkBurst(viewWidth * 0.82, viewHeight * 0.22, 0.75);
    }, 520);
  }

  function drawMinimalFlower(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = Math.max(0, p.alpha);

    ctx.fillStyle = p.color;
    const petalCount = 5;
    const r = p.size * 0.56;
    const dist = p.size * 0.62;
    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = p.centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;

    const s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.6, -s * 0.15, -s * 1.15, s * 0.45, 0, s * 1.15);
    ctx.bezierCurveTo(s * 1.15, s * 0.45, s * 0.6, -s * 0.15, 0, s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSpark(p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.prevX, p.prevY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    ctx.fillStyle = "#FFFDFA";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function tick(now) {
    if (document.hidden || !ctx) {
      rafId = null;
      return;
    }

    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    ctx.clearRect(0, 0, viewWidth, viewHeight);

    const alive = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.alpha -= p.decay * dt;
      if (p.alpha <= 0) continue;

      if (p.kind === "spark") {
        p.prevX = p.x;
        p.prevY = p.y;
      }

      const damping = Math.pow(p.drag, dt * 60);
      p.vx *= damping;
      p.vy *= damping;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === "flower") {
        p.rotation += p.vr * dt;
        drawMinimalFlower(p);
      } else if (p.kind === "heart") {
        p.rotation += p.vr * dt;
        drawHeart(p);
      } else {
        drawSpark(p);
      }

      alive.push(p);
    }

    particles = alive;

    if (particles.length > 0) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, viewWidth, viewHeight);
      rafId = null;
    }
  }

  /* ------------------------------------------------------------------------
   * 3. ÂM THANH AN TOÀN (./assets/bgm.mp3 — First of the year - Cuco)
   *    Đồng bộ đĩa than & không crash nếu thiếu file mp3.
   * ------------------------------------------------------------------------ */
  const audio = document.getElementById("bgm-audio");
  const audioToggleBtn = document.getElementById("audio-toggle");
  const audioLabel = document.getElementById("audio-label");
  const audioStatus = document.getElementById("audio-status");
  const vinylPlayBtn = document.getElementById("vinyl-play-btn");
  const vinylStatus = document.getElementById("vinyl-status");
  const turntable = document.getElementById("turntable");
  const vinylDisc = document.getElementById("vinyl-disc");

  function syncAudioUI(playing, message = "") {
    if (audioToggleBtn) {
      audioToggleBtn.classList.toggle("is-playing", playing);
      audioToggleBtn.setAttribute("aria-pressed", String(playing));
    }
    if (audioLabel) {
      audioLabel.textContent = playing ? "Tạm dừng" : "Bật nhạc";
    }
    if (turntable) {
      turntable.classList.toggle("is-playing", playing);
    }
    if (vinylDisc) {
      vinylDisc.setAttribute("aria-label", playing ? "Đĩa than đang quay" : "Đĩa than đang dừng");
    }
    if (vinylPlayBtn) {
      vinylPlayBtn.textContent = playing ? "Tạm dừng nhạc" : "Phát nhạc nền";
      vinylPlayBtn.setAttribute("aria-pressed", String(playing));
    }
    if (audioStatus) {
      audioStatus.textContent = message;
    }
    if (vinylStatus && message) {
      vinylStatus.textContent = message;
    }
  }

  function toggleAudio() {
    if (!audio) return;

    if (!audio.paused && !audio.ended) {
      try {
        audio.pause();
      } catch (err) {
        console.warn("[scrapbook-2027] Không thể tạm dừng nhạc:", err);
      }
      return;
    }

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            state.audioMissing = false;
            syncAudioUI(true, "");
            if (vinylStatus) {
              vinylStatus.textContent = "Đang phát: First of the year - Cuco";
            }
          })
          .catch((err) => {
            console.warn("[scrapbook-2027] Chưa phát được ./assets/bgm.mp3:", err);
            state.audioMissing = true;
            syncAudioUI(false, "Chưa phát được ./assets/bgm.mp3 — hãy chạm lại hoặc kiểm tra file");
          });
      }
    } catch (err) {
      console.warn("[scrapbook-2027] Lỗi khi gọi audio.play():", err);
      state.audioMissing = true;
      syncAudioUI(false, "Chưa phát được ./assets/bgm.mp3 — hãy chạm lại hoặc kiểm tra file");
    }
  }

  if (audio) {
    audio.addEventListener("play", () => {
      state.audioMissing = false;
      syncAudioUI(true, "");
    });
    audio.addEventListener("pause", () => {
      if (!state.audioMissing) {
        syncAudioUI(false, "");
      }
    });
    audio.addEventListener("ended", () => {
      syncAudioUI(false, "");
    });
    audio.addEventListener("error", () => {
      state.audioMissing = true;
      syncAudioUI(false, "Chưa tìm thấy ./assets/bgm.mp3 — sẵn sàng khi bạn thêm");
    });
  }

  if (audioToggleBtn) audioToggleBtn.addEventListener("click", toggleAudio);
  if (vinylPlayBtn) vinylPlayBtn.addEventListener("click", toggleAudio);

  /* ------------------------------------------------------------------------
   * 4. CHUYỂN CẢNH AN TOÀN (KHÓA DOUBLE-CLICK & TIMEOUT FALLBACK)
   * ------------------------------------------------------------------------ */
  function getSceneEl(num) {
    return document.getElementById(`scene-${num}`);
  }

  function goToScene(targetNum) {
    const nextNum = Number(targetNum);
    if (
      !Number.isInteger(nextNum) ||
      nextNum < 1 ||
      nextNum > TOTAL_SCENES ||
      nextNum === state.currentScene ||
      state.isTransitioning
    ) {
      return;
    }

    const currentEl = getSceneEl(state.currentScene);
    const nextEl = getSceneEl(nextNum);
    if (!currentEl || !nextEl) return;

    state.isTransitioning = true;

    let finished = false;
    let fallbackTimer = null;

    const completeTransition = () => {
      if (finished) return;
      finished = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);

      currentEl.classList.remove("is-active", "is-leaving");
      currentEl.hidden = true;

      nextEl.hidden = false;
      void nextEl.offsetWidth;
      nextEl.classList.add("is-active");

      state.currentScene = nextNum;
      state.isTransitioning = false;

      try {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      } catch (_) {
        window.scrollTo(0, 0);
      }
    };

    const onEnd = (ev) => {
      if (ev.target === currentEl && ev.propertyName === "opacity") {
        currentEl.removeEventListener("transitionend", onEnd);
        completeTransition();
      }
    };

    currentEl.addEventListener("transitionend", onEnd);
    currentEl.classList.remove("is-active");
    currentEl.classList.add("is-leaving");

    const timeoutMs = prefersReducedMotion ? 40 : SCENE_TRANSITION_MS + 100;
    fallbackTimer = window.setTimeout(() => {
      currentEl.removeEventListener("transitionend", onEnd);
      completeTransition();
    }, timeoutMs);
  }

  // Gắn điều hướng cho mọi nút [data-goto]
  document.querySelectorAll("[data-goto]").forEach((el) => {
    el.addEventListener("click", () => {
      const fwMode = el.getAttribute("data-firework");
      const celebrateMode = el.getAttribute("data-celebrate");
      if (fwMode === "soft") {
        spawnFireworkBurst(viewWidth * 0.5, viewHeight * 0.32, 0.8);
      }
      if (celebrateMode === "letter") {
        celebrateLetterOpen();
      }
      goToScene(el.getAttribute("data-goto"));
    });
  });

  /* ------------------------------------------------------------------------
   * 5. LẮNG NGHE CHẠM / CLICK TOÀN TRANG (HOA NỞ) & RESIZE / VISIBILITY
   * ------------------------------------------------------------------------ */
  document.addEventListener(
    "pointerdown",
    (ev) => {
      state.pointerDownPos = { x: ev.clientX, y: ev.clientY };
    },
    { passive: true }
  );

  document.addEventListener(
    "pointerup",
    (ev) => {
      if (!state.pointerDownPos) return;
      const dx = ev.clientX - state.pointerDownPos.x;
      const dy = ev.clientY - state.pointerDownPos.y;
      state.pointerDownPos = null;

      if (Math.hypot(dx, dy) > 12) return;
      spawnFlowerRing(ev.clientX, ev.clientY);
    },
    { passive: true }
  );

  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener("orientationchange", () => {
    window.setTimeout(resizeCanvas, 120);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopLoop();
    } else if (particles.length > 0) {
      ensureLoop();
    }
  });

  // Khởi tạo
  resizeCanvas();
  verifyFonts();
})();
