/* ==========================================================
   Bulynx — личная сцена в первом экране
   Жидкие световые пятна на canvas, реакция на курсор:
   наклон стеклянной карточки, блик и мягкое притяжение капель.
   ========================================================== */

(() => {
    const stage = document.getElementById('liquidStage');
    const canvas = document.getElementById('liquidCanvas');
    if (!stage || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const palette = [
        { r: 255, g: 122, b: 61 },
        { r: 255, g: 177, b: 132 },
        { r: 126, g: 148, b: 255 },
        { r: 255, g: 95, b: 116 },
        { r: 255, g: 196, b: 92 }
    ];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let blobs = [];
    let dust = [];
    let ripples = [];
    let raf = 0;
    let visible = true;
    let t = 0;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function makeBlob(index) {
        const color = palette[index % palette.length];
        const spots = [
            [0.28, 0.34], [0.72, 0.30], [0.34, 0.72],
            [0.74, 0.68], [0.52, 0.16]
        ];
        const spot = spots[index % spots.length];

        return {
            baseX: spot[0],
            baseY: spot[1],
            x: 0,
            y: 0,
            radius: 0,
            baseRadius: rand(0.17, 0.26),
            phaseX: rand(0, Math.PI * 2),
            phaseY: rand(0, Math.PI * 2),
            speedX: rand(0.2, 0.4),
            speedY: rand(0.16, 0.36),
            color,
            pull: rand(0.22, 0.48)
        };
    }

    function makeDust() {
        return {
            x: Math.random(),
            y: Math.random(),
            r: rand(0.7, 1.9),
            speed: rand(0.02, 0.07),
            phase: rand(0, Math.PI * 2),
            alpha: rand(0.18, 0.55)
        };
    }

    function resize() {
        const rect = stage.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (!blobs.length) {
            blobs = palette.map((_, index) => makeBlob(index));
        }
        if (!dust.length) {
            dust = Array.from({ length: 34 }, makeDust);
        }

        const min = Math.min(width, height);
        blobs.forEach(blob => {
            blob.radius = blob.baseRadius * min;
        });
    }

    function positionBlobs(time) {
        const min = Math.min(width, height);

        blobs.forEach(blob => {
            const wobbleX = Math.cos(time * blob.speedX + blob.phaseX) * min * 0.055;
            const wobbleY = Math.sin(time * blob.speedY + blob.phaseY) * min * 0.05;

            let x = blob.baseX * width + wobbleX;
            let y = blob.baseY * height + wobbleY;

            if (pointer.active) {
                const dx = pointer.x - x;
                const dy = pointer.y - y;
                const dist = Math.hypot(dx, dy) || 1;
                const reach = min * 0.46;
                const force = Math.max(0, 1 - dist / reach) * blob.pull;
                x += dx * force;
                y += dy * force;
            }

            blob.x = x;
            blob.y = y;
        });
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        // Мягкое ядро сцены
        const cx = width / 2;
        const cy = height / 2;
        const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.62);
        halo.addColorStop(0, 'rgba(255, 130, 72, 0.13)');
        halo.addColorStop(0.5, 'rgba(126, 148, 255, 0.07)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, width, height);

        // Светящиеся капли
        ctx.globalCompositeOperation = 'lighter';
        for (const blob of blobs) {
            const gradient = ctx.createRadialGradient(
                blob.x, blob.y, blob.radius * 0.08,
                blob.x, blob.y, blob.radius * 1.65
            );
            const c = blob.color;
            gradient.addColorStop(0, `rgba(${c.r}, ${c.g}, ${c.b}, 0.44)`);
            gradient.addColorStop(0.42, `rgba(${c.r}, ${c.g}, ${c.b}, 0.17)`);
            gradient.addColorStop(1, `rgba(${c.r}, ${c.g}, ${c.b}, 0)`);

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(blob.x, blob.y, blob.radius * 1.65, 0, Math.PI * 2);
            ctx.fill();
        }

        // Пылинки, медленно плывущие по сцене
        for (const particle of dust) {
            const px = ((particle.x + t * particle.speed) % 1.1) * width - width * 0.05;
            const py = particle.y * height + Math.sin(t * 0.6 + particle.phase) * 12;
            ctx.fillStyle = `rgba(255, 228, 205, ${particle.alpha})`;
            ctx.beginPath();
            ctx.arc(px, py, particle.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Круги от клика по сцене
        for (const ripple of ripples) {
            const progress = 1 - ripple.life / ripple.max;
            const radius = ripple.maxRadius * Math.min(1, progress * 1.15);
            ctx.strokeStyle = `rgba(255, 190, 148, ${(1 - progress) * 0.55})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
    }

    function step() {
        if (!visible) return;

        t += 0.016;

        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;

        positionBlobs(t);

        for (const ripple of ripples) {
            ripple.life -= 0.016;
        }
        ripples = ripples.filter(ripple => ripple.life > 0);

        draw();
        raf = requestAnimationFrame(step);
    }

    function start() {
        if (raf || reduceMotion) return;
        raf = requestAnimationFrame(step);
    }

    function stop() {
        if (!raf) return;
        cancelAnimationFrame(raf);
        raf = 0;
    }

    function movePointer(event) {
        const rect = stage.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        pointer.tx = x;
        pointer.ty = y;
        pointer.active = true;

        if (reduceMotion) return;

        const nx = Math.max(-1, Math.min(1, (x / rect.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, (y / rect.height) * 2 - 1));

        stage.style.setProperty('--ry', `${(nx * 7).toFixed(2)}deg`);
        stage.style.setProperty('--rx', `${(-ny * 6).toFixed(2)}deg`);
        stage.style.setProperty('--mx', `${(x / rect.width * 100).toFixed(1)}%`);
        stage.style.setProperty('--my', `${(y / rect.height * 100).toFixed(1)}%`);
    }

    function resetPointer() {
        pointer.active = false;
        stage.style.setProperty('--rx', '0deg');
        stage.style.setProperty('--ry', '0deg');
        stage.style.setProperty('--mx', '50%');
        stage.style.setProperty('--my', '20%');
    }

    stage.addEventListener('pointermove', movePointer, { passive: true });
    stage.addEventListener('pointerleave', resetPointer, { passive: true });
    stage.addEventListener('pointerdown', event => {
        if (reduceMotion) return;
        const rect = stage.getBoundingClientRect();
        ripples.push({
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
            life: 1.1,
            max: 1.1,
            maxRadius: Math.min(rect.width, rect.height) * 0.42
        });
    }, { passive: true });

    if ('ResizeObserver' in window) {
        new ResizeObserver(resize).observe(stage);
    } else {
        window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
            entries.forEach(entry => {
                visible = entry.isIntersecting;
                if (visible) start();
                else stop();
            });
        }, { threshold: 0.05 }).observe(stage);
    }

    resize();
    pointer.x = width * 0.5;
    pointer.y = height * 0.42;

    if (reduceMotion) {
        positionBlobs(0);
        draw();
        return;
    }

    start();
    window.addEventListener('pagehide', stop);
})();
