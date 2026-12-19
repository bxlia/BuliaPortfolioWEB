/* ==========================================================
   Bulynx — абстрактный герой-объект.
   Парящая тёмная сфера в объятиях объёмных световых лент.
   Полотно прозрачное: никакой карточки, рамки или фона —
   объект живёт прямо в сцене.
   ========================================================== */
(() => {
    "use strict";

    const canvas = document.getElementById("heroArtCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const stage = canvas.closest(".hero-stage") || canvas.parentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const TAU = Math.PI * 2;
    const SEGMENTS = 112;
    const BINS = 4;
    const DUST = 32;
    const MAX_DPR = 1.5;

    const COLORS = {
        coral: "255, 126, 72",
        rose: "255, 94, 124",
        blue: "136, 156, 255",
        cream: "255, 222, 196",
        mint: "132, 232, 178"
    };

    /* Объёмные ленты: радиус кольца, вертикальная волна, гармоники,
       скорость, фаза, толщина и цвет. */
    const BANDS = [
        { radius: 0.56, vert: 0.18, f: 1, speed: 0.26, wave: 0.04, f2: 3, phase: 5.1, width: 0.042, c1: COLORS.coral, c2: COLORS.cream, alpha: 0.72 },
        { radius: 0.68, vert: 0.30, f: 2, speed: 0.21, wave: 0.075, f2: 3, phase: 0.4, width: 0.09, c1: COLORS.coral, c2: COLORS.rose, alpha: 0.95 },
        { radius: 0.80, vert: 0.22, f: 3, speed: -0.17, wave: 0.065, f2: 2, phase: 2.1, width: 0.07, c1: COLORS.blue, c2: COLORS.cream, alpha: 0.88 },
        { radius: 0.93, vert: 0.28, f: 2, speed: 0.13, wave: 0.085, f2: 4, phase: 4.0, width: 0.11, c1: COLORS.cream, c2: COLORS.coral, alpha: 0.86 },
        { radius: 1.05, vert: 0.15, f: 3, speed: 0.08, wave: 0.06, f2: 2, phase: 3.3, width: 0.038, c1: COLORS.blue, c2: COLORS.rose, alpha: 0.55 }
    ];

    const ribbons = BANDS.map((band) => ({
        band,
        x: new Float32Array(SEGMENTS + 1),
        y: new Float32Array(SEGMENTS + 1),
        z: new Float32Array(SEGMENTS + 1),
        grad: null
    }));

    /* Спрайты рисуются один раз при изменении размера:
       сфера и сияние не пересоздают градиенты каждый кадр. */
    let ribbonGrads = [];
    let glows = [];
    let sphereSprite = null;
    let spherePad = 0;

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
    let dprCap = MAX_DPR;
    let raf = 0;
    let last = 0;
    let lastPaint = 0;

    /* Адаптация под слабые машины: если кадры стабильно дольше ~22 мс,
       снижаем разрешение полотна и рисуем через кадр (~30 fps). */
    const perf = { frames: 0, sum: 0, degraded: false };

    function rgba(color, alpha) {
        return "rgba(" + color + ", " + alpha + ")";
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function resize() {
        const host = canvas.parentElement || canvas;
        const nextWidth = Math.max(1, host.clientWidth);
        const nextHeight = Math.max(1, host.clientHeight);
        const nextDpr = Math.min(window.devicePixelRatio || 1, dprCap);
        if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;

        width = nextWidth;
        height = nextHeight;
        dpr = nextDpr;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        buildSprites();

        if (reduceMotion.matches) {
            state.t = 2.4;
            paint();
        }
    }

    function makeGlowSprite(radius, color) {
        const size = Math.max(2, Math.ceil(radius * 2 * dpr));
        const sprite = document.createElement("canvas");
        sprite.width = size;
        sprite.height = size;

        const sctx = sprite.getContext("2d");
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const gradient = sctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
        gradient.addColorStop(0, rgba(color, 1));
        gradient.addColorStop(0.5, rgba(color, 0.38));
        gradient.addColorStop(1, rgba(color, 0));

        sctx.fillStyle = gradient;
        sctx.beginPath();
        sctx.arc(radius, radius, radius, 0, TAU);
        sctx.fill();

        return sprite;
    }

    function buildSprites() {
        const base = Math.min(width, height);
        const R = base * 0.37;
        const cx = width * 0.5;
        const cy = height * 0.5;

        ribbonGrads = BANDS.map((band) => {
            const grad = ctx.createLinearGradient(cx - R * 1.12, cy - R * 1.05, cx + R * 1.12, cy + R * 1.05);
            grad.addColorStop(0, rgba(band.c1, 1));
            grad.addColorStop(0.5, rgba(band.c2, 1));
            grad.addColorStop(1, rgba(band.c1, 1));
            return grad;
        });

        glows = [
            { sprite: makeGlowSprite(R * 1.32, COLORS.coral), r: R * 1.32, dx: -R * 0.05, dy: R * 0.05, alpha: 0.1 },
            { sprite: makeGlowSprite(R * 0.95, COLORS.blue), r: R * 0.95, dx: R * 0.5, dy: R * 0.32, alpha: 0.11 },
            { sprite: makeGlowSprite(R * 0.85, COLORS.rose), r: R * 0.85, dx: -R * 0.42, dy: -R * 0.36, alpha: 0.08 }
        ];

        const Rs = R * 0.43;
        spherePad = Rs * 0.05;
        const span = (Rs + spherePad) * 2;
        const size = Math.max(2, Math.ceil(span * dpr));
        const sprite = document.createElement("canvas");
        sprite.width = size;
        sprite.height = size;

        const sctx = sprite.getContext("2d");
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintSphere(sctx, Rs + spherePad, Rs + spherePad, Rs);

        sphereSprite = sprite;
    }

    function drawGlows(cx, cy) {
        ctx.globalCompositeOperation = "lighter";

        for (let i = 0; i < glows.length; i++) {
            const g = glows[i];
            const alpha = g.alpha + (i === 0 ? state.pulse * 0.05 : 0);

            ctx.globalAlpha = alpha;
            ctx.drawImage(g.sprite, cx + g.dx - g.r, cy + g.dy - g.r, g.r * 2, g.r * 2);
        }

        ctx.globalAlpha = 1;
    }

    function buildRibbons(t, view) {
        const { cx, cy, R, cam, cosX, sinX, cosZ, sinZ, cosY, sinY } = view;

        for (let r = 0; r < ribbons.length; r++) {
            const data = ribbons[r];
            const band = data.band;

            for (let i = 0; i <= SEGMENTS; i++) {
                const u = (i / SEGMENTS) * TAU;
                const wave = 1 + band.wave * Math.sin(band.f2 * u + t * band.speed * 0.45 + band.phase * 1.4);
                const radius = R * band.radius * wave;

                const ox = radius * Math.cos(u);
                const oz = radius * Math.sin(u);
                const oy =
                    R * band.vert * Math.sin(band.f * u + t * band.speed + band.phase) +
                    R * 0.055 * Math.sin(2 * u - t * 0.1 + band.phase * 0.6);

                const y1 = oy * cosX - oz * sinX;
                const z1 = oy * sinX + oz * cosX;
                const x2 = ox * cosZ - y1 * sinZ;
                const y2 = ox * sinZ + y1 * cosZ;
                const x3 = x2 * cosY + z1 * sinY;
                const z3 = -x2 * sinY + z1 * cosY;
                const perspective = cam / (cam + z3);

                data.x[i] = cx + x3 * perspective;
                data.y[i] = cy + y2 * perspective;
                data.z[i] = z3;
            }

            data.grad = ribbonGrads[r] || data.grad;
        }
    }

    function drawRibbonSide(data, near, view) {
        const band = data.band;
        const R = view.R;
        const baseWidth = band.width * R;

        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let bin = 0; bin < BINS; bin++) {
            ctx.beginPath();
            let started = false;
            let any = false;

            for (let i = 0; i < SEGMENTS; i++) {
                const zMid = (data.z[i] + data.z[i + 1]) * 0.5;
                const segmentNear = zMid < 0;

                if (segmentNear !== near) {
                    started = false;
                    continue;
                }

                const depth = Math.min(1, Math.abs(zMid) / (R * 1.05));
                const segmentBin = Math.min(BINS - 1, Math.floor(depth * BINS));

                if (segmentBin !== bin) {
                    started = false;
                    continue;
                }

                if (!started) {
                    ctx.moveTo(data.x[i], data.y[i]);
                    started = true;
                }

                ctx.lineTo(data.x[i + 1], data.y[i + 1]);
                any = true;
            }

            if (!any) continue;

            const level = (bin + 0.5) / BINS;
            const widthScale = near ? 0.78 + 0.42 * level : 0.76 - 0.3 * level;
            const alpha = band.alpha * (near ? 0.64 + 0.36 * level : 0.62 - 0.26 * level);
            const lineWidth = Math.max(1.2, baseWidth * widthScale);

            /* Дальние ленты — только плотное тело: экономит десятки широких штрихов. */
            if (near) {
                /* Мягкое свечение вокруг ленты. */
                ctx.globalCompositeOperation = "lighter";
                ctx.strokeStyle = data.grad;
                ctx.globalAlpha = alpha * 0.18;
                ctx.lineWidth = lineWidth * 2.4;
                ctx.stroke();
            }

            /* Тело ленты: плотный цвет, чтобы пересечения не выгорали в белый. */
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = data.grad;
            ctx.lineWidth = lineWidth;
            ctx.stroke();

            if (near) {
                /* Шёлковый блик по кромке. */
                ctx.globalAlpha = alpha * 0.46;
                ctx.strokeStyle = "rgba(255, 236, 215, 1)";
                ctx.lineWidth = Math.max(0.75, lineWidth * 0.13);
                ctx.stroke();
            }
        }
    }

    /* Сфера рисуется один раз в отдельный спрайт: в каждом кадре — только drawImage. */
    function paintSphere(c, cx, cy, Rs) {
        /* Тёмная обсидиановая сфера. */
        c.globalCompositeOperation = "source-over";
        c.globalAlpha = 1;

        const base = c.createRadialGradient(cx - Rs * 0.36, cy - Rs * 0.4, Rs * 0.04, cx, cy, Rs * 1.04);
        base.addColorStop(0, "#332226");
        base.addColorStop(0.26, "#1c131b");
        base.addColorStop(0.6, "#0a0810");
        base.addColorStop(0.88, "#05050a");
        base.addColorStop(1, "#08070d");

        c.fillStyle = base;
        c.beginPath();
        c.arc(cx, cy, Rs, 0, TAU);
        c.fill();

        /* Внутренние блики — строго внутри сферы. */
        c.save();
        c.beginPath();
        c.arc(cx, cy, Rs, 0, TAU);
        c.clip();
        c.globalCompositeOperation = "lighter";

        const inner = c.createRadialGradient(cx + Rs * 0.42, cy + Rs * 0.4, Rs * 0.02, cx + Rs * 0.42, cy + Rs * 0.4, Rs * 0.96);
        inner.addColorStop(0, rgba(COLORS.coral, 0.3));
        inner.addColorStop(0.42, rgba(COLORS.rose, 0.1));
        inner.addColorStop(1, rgba(COLORS.rose, 0));
        c.fillStyle = inner;
        c.fillRect(cx - Rs, cy - Rs, Rs * 2, Rs * 2);

        const spec = c.createRadialGradient(cx - Rs * 0.36, cy - Rs * 0.4, Rs * 0.01, cx - Rs * 0.36, cy - Rs * 0.4, Rs * 0.62);
        spec.addColorStop(0, "rgba(255, 246, 235, 0.66)");
        spec.addColorStop(0.16, "rgba(255, 232, 212, 0.36)");
        spec.addColorStop(0.42, "rgba(255, 224, 196, 0.08)");
        spec.addColorStop(1, "rgba(255, 224, 196, 0)");
        c.fillStyle = spec;
        c.fillRect(cx - Rs, cy - Rs, Rs * 2, Rs * 2);

        const cool = c.createRadialGradient(cx - Rs * 0.36, cy + Rs * 0.55, 0, cx - Rs * 0.36, cy + Rs * 0.55, Rs * 0.5);
        cool.addColorStop(0, rgba(COLORS.blue, 0.16));
        cool.addColorStop(1, rgba(COLORS.blue, 0));
        c.fillStyle = cool;
        c.fillRect(cx - Rs, cy - Rs, Rs * 2, Rs * 2);

        c.restore();

        /* Светящаяся кромка: тёплая слева сверху, холодная справа снизу. */
        c.globalCompositeOperation = "lighter";

        const rim = c.createLinearGradient(cx - Rs, cy - Rs, cx + Rs, cy + Rs);
        rim.addColorStop(0, "rgba(255, 228, 198, 0.85)");
        rim.addColorStop(0.3, "rgba(255, 150, 100, 0.28)");
        rim.addColorStop(0.55, "rgba(142, 162, 255, 0.06)");
        rim.addColorStop(0.82, "rgba(142, 162, 255, 0.34)");
        rim.addColorStop(1, "rgba(180, 196, 255, 0.74)");

        c.strokeStyle = rim;
        c.lineWidth = Math.max(1.1, Rs * 0.022);
        c.beginPath();
        c.arc(cx, cy, Rs * 0.995, 0, TAU);
        c.stroke();

        c.strokeStyle = "rgba(255, 240, 220, 0.62)";
        c.lineWidth = Math.max(0.8, Rs * 0.012);
        c.beginPath();
        c.arc(cx, cy, Rs * 0.972, -2.62, -1.58);
        c.stroke();

        c.strokeStyle = rgba(COLORS.rose, 0.4);
        c.beginPath();
        c.arc(cx, cy, Rs * 0.965, 0.35, 1.25);
        c.stroke();
    }

    function drawSphere(view) {
        if (!sphereSprite) return;

        const { cx, cy, R } = view;
        const Rs = R * 0.43;
        const span = (Rs + spherePad) * 2;

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.drawImage(sphereSprite, cx - Rs - spherePad, cy - Rs - spherePad, span, span);
    }

    function drawDust(t, near, view) {
        const { cx, cy, R, cam, cosX, sinX, cosZ, sinZ, cosY, sinY } = view;

        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";

        for (let i = 0; i < DUST; i++) {
            const seed = i * 2.399963 + 0.7;
            const orbit = R * (0.5 + ((i * 29) % 100) / 100 * 0.78);
            const direction = i % 2 === 0 ? 1 : -1;
            const angle = seed + t * (0.045 + (i % 5) * 0.012) * direction;

            const ox = orbit * Math.cos(angle);
            const oz = orbit * Math.sin(angle);
            const oy = R * (0.42 * Math.sin(t * 0.3 + seed * 1.3) + (i % 7 - 3) * 0.045);

            const y1 = oy * cosX - oz * sinX;
            const z1 = oy * sinX + oz * cosX;
            const x2 = ox * cosZ - y1 * sinZ;
            const y2 = ox * sinZ + y1 * cosZ;
            const x3 = x2 * cosY + z1 * sinY;
            const z3 = -x2 * sinY + z1 * cosY;

            if ((z3 < 0) !== near) continue;

            const perspective = cam / (cam + z3);
            const sx = cx + x3 * perspective;
            const sy = cy + y2 * perspective;
            const depth = near
                ? 0.56 + 0.44 * clamp(-z3 / (R * 1.1), 0, 1)
                : 0.4 - 0.14 * clamp(z3 / (R * 1.1), 0, 1);
            const twinkle = 0.55 + 0.45 * Math.sin(t * (0.7 + (i % 5) * 0.17) + seed * 2.1);
            const alpha = clamp(depth * twinkle, 0, 1);
            const radius = (0.9 + (i % 4) * 0.55) * perspective;
            const color = i % 4 === 0 ? COLORS.cream : (i % 4 === 1 ? COLORS.blue : (i % 4 === 2 ? COLORS.coral : COLORS.rose));

            if (near && i % 8 === 0) {
                ctx.globalAlpha = alpha * 0.13;
                ctx.fillStyle = rgba(color, 1);
                ctx.beginPath();
                ctx.arc(sx, sy, radius * 4.2, 0, TAU);
                ctx.fill();
            }

            ctx.globalAlpha = alpha * 0.9;
            ctx.fillStyle = rgba(color, 1);
            ctx.beginPath();
            ctx.arc(sx, sy, radius, 0, TAU);
            ctx.fill();
        }
    }

    function drawPulse(view) {
        if (state.pulse <= 0) return;

        const { cx, cy, R } = view;
        const progress = 1 - state.pulse;
        const radius = R * (0.5 + progress * 1.15);

        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = rgba(COLORS.cream, 1);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, TAU);

        ctx.globalAlpha = state.pulse * 0.38;
        ctx.lineWidth = 1.4 + state.pulse * 2.4;
        ctx.stroke();

        ctx.globalAlpha = state.pulse * 0.15;
        ctx.lineWidth = 7 + state.pulse * 10;
        ctx.stroke();
    }

    function paint() {
        if (!width || !height) return;

        const t = state.t;
        const base = Math.min(width, height);
        const R = base * 0.37;
        const cx = width * 0.5 + state.px * base * 0.018;
        const cy = height * 0.5 + Math.sin(t * 0.55) * base * 0.012 + state.py * base * 0.014;

        const yaw = 0.24 * Math.sin(t * 0.12) + 0.16 * Math.sin(t * 0.073 + 1.3) + state.px * 0.3;
        const tiltX = 0.56 + state.py * 0.16 + Math.sin(t * 0.08) * 0.04;
        const rollZ = -0.2 + Math.sin(t * 0.06) * 0.035 + state.px * 0.05;

        const view = {
            cx, cy, R,
            cam: R * 6.2,
            cosX: Math.cos(tiltX), sinX: Math.sin(tiltX),
            cosZ: Math.cos(rollZ), sinZ: Math.sin(rollZ),
            cosY: Math.cos(yaw), sinY: Math.sin(yaw)
        };

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, width, height);

        /* Цветное сияние вокруг объекта — без прямоугольных границ. */
        drawGlows(cx, cy);

        buildRibbons(t, view);

        /* Дальняя часть: пыль и ленты за сферой. */
        drawDust(t, false, view);
        for (let i = 0; i < ribbons.length; i++) drawRibbonSide(ribbons[i], false, view);

        /* Ядро-сфера перекрывает то, что прошло за ней. */
        drawSphere(view);

        /* Ближняя часть: ленты и пыль перед сферой. */
        for (let i = 0; i < ribbons.length; i++) drawRibbonSide(ribbons[i], true, view);
        drawDust(t, true, view);
        drawPulse(view);

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
    }

    function degrade() {
        if (perf.degraded) return;
        perf.degraded = true;
        dprCap = 1;
        width = 0;
        resize();
    }

    function frame(now) {
        if (!state.visible || reduceMotion.matches) return;

        if (!last) last = now;

        const rawDt = now - last;
        let dt = rawDt / 1000;
        last = now;

        if (!perf.degraded) {
            perf.frames++;
            perf.sum += rawDt;

            if (perf.frames >= 45) {
                if (perf.sum / perf.frames > 22) degrade();
                perf.frames = 0;
                perf.sum = 0;
            }
        }

        if (dt > 0.06) dt = 0.06;
        if (dt < 0) dt = 0;

        state.t += dt;

        const ease = 1 - Math.pow(0.0012, dt);
        state.px += (state.tx - state.px) * ease;
        state.py += (state.ty - state.py) * ease;
        state.pulse = Math.max(0, state.pulse - dt * 1.15);

        if (!perf.degraded || now - lastPaint >= 28) {
            paint();
            lastPaint = now;
        }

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

        if (!reduceMotion.matches) {
            stage.style.setProperty("--rx", (-state.ty * 6).toFixed(2) + "deg");
            stage.style.setProperty("--ry", (state.tx * 7).toFixed(2) + "deg");
            stage.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + "%");
            stage.style.setProperty("--my", ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + "%");
        }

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

        stage.style.setProperty("--rx", "0deg");
        stage.style.setProperty("--ry", "0deg");
        stage.style.setProperty("--mx", "50%");
        stage.style.setProperty("--my", "20%");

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
