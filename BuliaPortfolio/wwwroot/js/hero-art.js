/* ==========================================================
   Bulynx — абстрактный герой-портал.
   Генеративное полотно: световые ленты, контурная топография,
   тёмное ядро и орбитальная пыль. Без интерфейсов и текста.
   ========================================================== */
(() => {
    "use strict";

    const canvas = document.getElementById("heroArtCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const stage = canvas.closest(".hero-stage") || canvas.parentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const TAU = Math.PI * 2;
    const COLORS = {
        coral: "255, 126, 72",
        rose: "255, 94, 124",
        blue: "136, 156, 255",
        cream: "255, 222, 196",
        mint: "132, 232, 178"
    };

    /* Ленты: радиус, амплитуда, гармоники, скорость, фаза, толщина, цвет. */
    const BANDS = [
        { radius: 0.46, amp: 0.075, f: [4, 6, 3], speed: 0.16, phase: 3.1, width: 0.055, c1: COLORS.rose, c2: COLORS.coral, alpha: 0.18 },
        { radius: 0.63, amp: 0.105, f: [3, 5, 9], speed: -0.12, phase: 0.4, width: 0.075, c1: COLORS.coral, c2: COLORS.rose, alpha: 0.16 },
        { radius: 0.80, amp: 0.125, f: [2, 5, 7], speed: 0.1, phase: 2.1, width: 0.09, c1: COLORS.blue, c2: COLORS.rose, alpha: 0.14 },
        { radius: 0.98, amp: 0.145, f: [3, 7, 4], speed: -0.075, phase: 4.0, width: 0.11, c1: COLORS.cream, c2: COLORS.coral, alpha: 0.11 },
        { radius: 1.16, amp: 0.12, f: [5, 3, 8], speed: 0.06, phase: 1.2, width: 0.07, c1: COLORS.blue, c2: COLORS.cream, alpha: 0.1 }
    ];

    const state = {
        t: 0,
        px: 0,
        py: 0,
        tx: 0,
        ty: 0,
        pulse: 0,
        visible: true
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let raf = 0;
    let last = 0;

    function rgba(color, alpha) {
        return "rgba(" + color + ", " + alpha + ")";
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function seedStars() {
        const count = Math.round(clamp((width * height) / 5200, 60, 170));
        stars = [];

        for (let i = 0; i < count; i++) {
            const rnd = Math.random();
            stars.push({
                x: Math.random(),
                y: Math.random(),
                radius: 0.4 + Math.random() * 1.25,
                alpha: 0.16 + Math.random() * 0.5,
                speed: 0.25 + Math.random() * 0.9,
                phase: Math.random() * TAU,
                color: rnd > 0.86 ? COLORS.cream : (rnd > 0.68 ? COLORS.blue : COLORS.coral)
            });
        }
    }

    function resize() {
        const host = canvas.parentElement || canvas;
        const nextWidth = Math.max(1, host.clientWidth);
        const nextHeight = Math.max(1, host.clientHeight);
        const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

        if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;

        width = nextWidth;
        height = nextHeight;
        dpr = nextDpr;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        seedStars();

        if (reduceMotion.matches) {
            state.t = 2.4;
            paint();
        }
    }

    function radiusAt(angle, band, t, R) {
        const flow = t * band.speed;
        const wobble =
            Math.sin(band.f[0] * angle + flow + band.phase) +
            0.62 * Math.sin(band.f[1] * angle - flow * 0.7 + band.phase * 1.7) +
            0.34 * Math.sin(band.f[2] * angle + flow * 1.3 + band.phase * 0.4);
        const pointer = (state.px * Math.cos(angle) + state.py * Math.sin(angle)) * 0.05;

        return Math.max(R * 0.16, R * band.radius * (1 + band.amp * wobble + pointer));
    }

    function traceBand(band, t, cx, cy, R) {
        const steps = 168;

        ctx.beginPath();

        for (let i = 0; i <= steps; i++) {
            const angle = (i / steps) * TAU;
            const radius = radiusAt(angle, band, t, R);
            const x = cx + Math.cos(angle) * radius * 1.06;
            const y = cy + Math.sin(angle) * radius * 0.94;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }

        ctx.closePath();
    }

    function drawBand(band, t, cx, cy, R, gradient) {
        traceBand(band, t, cx, cy, R);

        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        /* Мягкое свечение вокруг ленты. */
        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = gradient;
        ctx.lineWidth = Math.max(2, band.width * R * 2.1);
        ctx.stroke();

        /* Тело ленты. */
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = Math.max(1.2, band.width * R);
        ctx.stroke();

        /* Светлая кромка — эффект шёлкового блика. */
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = rgba(COLORS.cream, 1);
        ctx.lineWidth = Math.max(0.8, band.width * R * 0.07);
        ctx.stroke();
    }

    function drawContours(t, cx, cy, R) {
        const count = 30;

        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";

        for (let i = 0; i < count; i++) {
            const color = i % 3 === 0 ? COLORS.cream : (i % 3 === 1 ? COLORS.blue : COLORS.coral);
            const band = {
                radius: 0.52 + i * 0.026,
                amp: 0.028 + (i % 4) * 0.007,
                f: [3 + (i % 3), 5 + (i % 4), 2 + (i % 5)],
                speed: (i % 2 === 0 ? 1 : -1) * (0.05 + (i % 5) * 0.008),
                phase: i * 1.37,
                width: 0,
                c1: color,
                c2: color,
                alpha: 0
            };

            traceBand(band, t, cx, cy, R);

            ctx.globalAlpha = 0.055 + (i % 4) * 0.012;
            ctx.strokeStyle = rgba(color, 1);
            ctx.lineWidth = 0.75;
            ctx.stroke();
        }
    }

    function drawStars(t, cx, cy, R) {
        ctx.globalCompositeOperation = "lighter";

        for (let i = 0; i < stars.length; i++) {
            const star = stars[i];
            const twinkle = 0.55 + 0.45 * Math.sin(t * star.speed + star.phase);
            const x = star.x * width + Math.cos(t * 0.12 + star.phase) * 2.4;
            const y = star.y * height + Math.sin(t * 0.1 + star.phase) * 2.4;
            const dx = x - cx;
            const dy = y - cy;

            /* Пыль у самого ядра почти не видна — оставляем объём по краям. */
            if (dx * dx + dy * dy < R * R * 0.34) continue;

            ctx.globalAlpha = star.alpha * twinkle;
            ctx.fillStyle = rgba(star.color, 1);
            ctx.beginPath();
            ctx.arc(x, y, star.radius, 0, TAU);
            ctx.fill();
        }
    }

    function drawOrbitalDust(t, cx, cy, R) {
        const count = 34;

        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";

        for (let i = 0; i < count; i++) {
            const seed = i * 2.399963;
            const speed = 0.035 + (i % 7) * 0.009;
            const angle = seed + t * speed * (i % 2 === 0 ? 1 : -1);
            const orbit = 0.42 + ((i * 13) % 100) / 100 * 0.78;
            const wobble = Math.sin(t * 0.42 + seed) * 0.028;
            const radius = R * (orbit + wobble);
            const x = cx + Math.cos(angle) * radius * 1.06;
            const y = cy + Math.sin(angle) * radius * 0.94;
            const color = i % 4 === 0 ? COLORS.cream : (i % 4 === 1 ? COLORS.blue : COLORS.coral);
            const alpha = 0.22 + 0.46 * (0.5 + 0.5 * Math.sin(t * 0.9 + seed));
            const trail = 0.035 + (i % 5) * 0.006;

            ctx.globalAlpha = alpha * 0.75;
            ctx.strokeStyle = rgba(color, 1);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, cy, radius * 1.0, angle - trail, angle);
            ctx.stroke();

            ctx.globalAlpha = alpha;
            ctx.fillStyle = rgba(color, 1);
            ctx.beginPath();
            ctx.arc(x, y, 1 + (i % 3) * 0.45, 0, TAU);
            ctx.fill();
        }
    }

    function drawCore(t, cx, cy, R) {
        /* Тёмное ядро-линза, вокруг которого закручиваются ленты. */
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;

        const core = ctx.createRadialGradient(cx, cy, R * 0.02, cx, cy, R * 0.56);
        core.addColorStop(0, "rgba(4, 4, 8, 0.985)");
        core.addColorStop(0.55, "rgba(7, 6, 12, 0.94)");
        core.addColorStop(0.79, "rgba(9, 8, 14, 0.66)");
        core.addColorStop(1, "rgba(9, 8, 14, 0)");

        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.56, 0, TAU);
        ctx.fill();

        /* Тёплый обод с одной стороны и холодный — с другой. */
        ctx.globalCompositeOperation = "lighter";

        const warm = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 0.58);
        warm.addColorStop(0, rgba(COLORS.coral, 0));
        warm.addColorStop(0.72, rgba(COLORS.coral, 0.09));
        warm.addColorStop(0.9, rgba(COLORS.cream, 0.24));
        warm.addColorStop(1, rgba(COLORS.coral, 0));

        ctx.fillStyle = warm;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.58, 0, TAU);
        ctx.fill();

        ctx.lineCap = "round";

        const arcs = [
            { from: -0.9, to: 1.05, color: COLORS.cream, alpha: 0.52, width: 1.5 },
            { from: 1.22, to: 2.45, color: COLORS.rose, alpha: 0.36, width: 1.1 },
            { from: 2.7, to: 3.5, color: COLORS.blue, alpha: 0.34, width: 1 },
            { from: 3.8, to: 5.35, color: COLORS.coral, alpha: 0.3, width: 1 }
        ];

        for (let i = 0; i < arcs.length; i++) {
            const arc = arcs[i];
            const shift = Math.sin(t * 0.18 + i * 1.7) * 0.06;

            ctx.globalAlpha = arc.alpha;
            ctx.strokeStyle = rgba(arc.color, 1);
            ctx.lineWidth = arc.width;
            ctx.beginPath();
            ctx.arc(cx, cy, R * 0.505, arc.from + shift, arc.to + shift);
            ctx.stroke();
        }

        /* Едва заметная холодная дымка у нижней кромки ядра. */
        const haze = ctx.createRadialGradient(cx, cy + R * 0.2, 0, cx, cy + R * 0.2, R * 0.42);
        haze.addColorStop(0, rgba(COLORS.blue, 0.07));
        haze.addColorStop(1, rgba(COLORS.blue, 0));

        ctx.globalAlpha = 1;
        ctx.fillStyle = haze;
        ctx.beginPath();
        ctx.arc(cx, cy + R * 0.2, R * 0.42, 0, TAU);
        ctx.fill();
    }

    function drawPulse(cx, cy, R) {
        if (state.pulse <= 0) return;

        const progress = 1 - state.pulse;
        const radius = R * (0.38 + progress * 1.02);

        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = state.pulse * 0.42;
        ctx.strokeStyle = rgba(COLORS.cream, 1);
        ctx.lineWidth = 1.2 + state.pulse * 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, TAU);
        ctx.stroke();
    }

    function drawGlow(x, y, radius, color, alpha) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, rgba(color, alpha));
        glow.addColorStop(0.55, rgba(color, alpha * 0.34));
        glow.addColorStop(1, rgba(color, 0));

        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 1;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fill();
    }

    function paint() {
        if (!width || !height) return;

        const t = state.t;
        const cx = width * 0.5 + state.px * 16;
        const cy = height * 0.47 + state.py * 13;
        const base = Math.min(width, height);
        const R = base * 0.37 * (1 + Math.sin(t * 0.42) * 0.012);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;

        /* Глубокий фон. */
        const bg = ctx.createRadialGradient(cx, cy - base * 0.06, base * 0.02, cx, cy, base * 1.02);
        bg.addColorStop(0, "#18141f");
        bg.addColorStop(0.42, "#0d0b14");
        bg.addColorStop(1, "#05050a");

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        /* Цветной туман по краям. */
        drawGlow(cx + R * 0.58, cy - R * 0.48, R * 1.55, COLORS.coral, 0.13);
        drawGlow(cx - R * 0.68, cy + R * 0.52, R * 1.5, COLORS.blue, 0.12);
        drawGlow(cx, cy, R * 0.92, COLORS.rose, 0.045);

        drawStars(t, cx, cy, R);

        /* Контурная топография. */
        drawContours(t, cx, cy, R);

        /* Шёлковые ленты. */
        for (let i = 0; i < BANDS.length; i++) {
            const band = BANDS[i];
            const gradient = ctx.createLinearGradient(cx - R * 1.12, cy - R, cx + R * 1.12, cy + R * 0.92);

            gradient.addColorStop(0, rgba(band.c1, 0));
            gradient.addColorStop(0.26, rgba(band.c1, band.alpha * 0.9));
            gradient.addColorStop(0.54, rgba(band.c2, band.alpha * 1.15));
            gradient.addColorStop(0.8, rgba(band.c1, band.alpha * 0.55));
            gradient.addColorStop(1, rgba(band.c2, 0));

            drawBand(band, t, cx, cy, R, gradient);
        }

        drawOrbitalDust(t, cx, cy, R);
        drawCore(t, cx, cy, R);
        drawPulse(cx, cy, R);

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
    }

    function frame(now) {
        if (!state.visible || reduceMotion.matches) return;

        if (!last) last = now;

        let dt = (now - last) / 1000;
        last = now;

        if (dt > 0.06) dt = 0.06;
        if (dt < 0) dt = 0;

        state.t += dt;

        const ease = 1 - Math.pow(0.0012, dt);
        state.px += (state.tx - state.px) * ease;
        state.py += (state.ty - state.py) * ease;
        state.pulse = Math.max(0, state.pulse - dt * 1.15);

        paint();

        raf = window.requestAnimationFrame(frame);
    }

    function start() {
        if (raf || reduceMotion.matches || !state.visible) return;
        last = 0;
        raf = window.requestAnimationFrame(frame);
    }

    function stop() {
        if (raf) window.cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
    }

    function onPointerMove(event) {
        const rect = stage.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        state.tx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        state.ty = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);

        if (reduceMotion.matches) {
            state.px = state.tx;
            state.py = state.ty;
            state.t = 2.4;
            paint();
        }
    }

    function onPointerLeave() {
        state.tx = 0;
        state.ty = 0;

        if (reduceMotion.matches) {
            state.px = 0;
            state.py = 0;
            state.t = 2.4;
            paint();
        }
    }

    function onPointerDown(event) {
        onPointerMove(event);
        state.pulse = 1;
    }

    if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(() => resize());
        observer.observe(canvas.parentElement || canvas);
    } else {
        window.addEventListener("resize", resize);
    }

    if (typeof IntersectionObserver !== "undefined") {
        const observer = new IntersectionObserver((entries) => {
            state.visible = entries.some((entry) => entry.isIntersecting);

            if (state.visible) start();
            else stop();
        }, { threshold: 0.05 });

        observer.observe(stage);
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else start();
    });

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });
    stage.addEventListener("pointercancel", onPointerLeave, { passive: true });
    stage.addEventListener("pointerdown", onPointerDown, { passive: true });

    const onMotionChange = () => {
        if (reduceMotion.matches) {
            stop();
            state.px = 0;
            state.py = 0;
            state.t = 2.4;
            paint();
        } else {
            start();
        }
    };

    if (typeof reduceMotion.addEventListener === "function") {
        reduceMotion.addEventListener("change", onMotionChange);
    } else if (typeof reduceMotion.addListener === "function") {
        reduceMotion.addListener(onMotionChange);
    }

    resize();
    state.t = 1.2;
    paint();
    start();
})();
