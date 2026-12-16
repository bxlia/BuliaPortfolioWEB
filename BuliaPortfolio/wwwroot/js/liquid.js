/* ==========================================================
   Bulynx — liquid stage
   Метаболы на canvas: мягкие светящиеся капли, которые тянутся
   к курсору и медленно перетекают друг в друга.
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
        { r: 255, g: 95, b: 116 }
    ];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let blobs = [];
    let raf = 0;
    let visible = true;
    let t = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function makeBlob(index) {
        const color = palette[index % palette.length];
        return {
            baseX: rand(0.24, 0.76),
            baseY: rand(0.24, 0.76),
            x: 0,
            y: 0,
            radius: 0,
            baseRadius: rand(0.16, 0.27),
            phaseX: rand(0, Math.PI * 2),
            phaseY: rand(0, Math.PI * 2),
            speedX: rand(0.22, 0.42),
            speedY: rand(0.18, 0.38),
            color,
            pull: rand(0.25, 0.55)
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
            blobs = [0, 1, 2, 3].map(makeBlob);
        }

        const min = Math.min(width, height);
        blobs.forEach(blob => {
            blob.radius = blob.baseRadius * min;
        });
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        // Мягкое ядро сцены
        const cx = width / 2;
        const cy = height / 2;
        const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.6);
        halo.addColorStop(0, 'rgba(255, 122, 61, 0.10)');
        halo.addColorStop(0.55, 'rgba(126, 148, 255, 0.05)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, width, height);

        // Капли
        ctx.globalCompositeOperation = 'lighter';
        for (const blob of blobs) {
            const gradient = ctx.createRadialGradient(
                blob.x, blob.y, blob.radius * 0.12,
                blob.x, blob.y, blob.radius * 1.6
            );
            const c = blob.color;
            gradient.addColorStop(0, `rgba(${c.r}, ${c.g}, ${c.b}, 0.42)`);
            gradient.addColorStop(0.45, `rgba(${c.r}, ${c.g}, ${c.b}, 0.16)`);
            gradient.addColorStop(1, `rgba(${c.r}, ${c.g}, ${c.b}, 0)`);

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(blob.x, blob.y, blob.radius * 1.6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
    }

    function step() {
        if (!visible) return;

        t += 0.016;

        // Сглаживание курсора
        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;

        const min = Math.min(width, height);

        blobs.forEach(blob => {
            const wobbleX = Math.cos(t * blob.speedX + blob.phaseX) * min * 0.06;
            const wobbleY = Math.sin(t * blob.speedY + blob.phaseY) * min * 0.055;

            let x = blob.baseX * width + wobbleX;
            let y = blob.baseY * height + wobbleY;

            if (pointer.active) {
                const dx = pointer.x - x;
                const dy = pointer.y - y;
                const dist = Math.hypot(dx, dy) || 1;
                const reach = min * 0.42;
                const force = Math.max(0, 1 - dist / reach) * blob.pull;
                x += dx * force;
                y += dy * force;
            }

            blob.x = x;
            blob.y = y;
        });

        draw();
        raf = requestAnimationFrame(step);
    }

    function start() {
        if (raf) return;
        raf = requestAnimationFrame(step);
    }

    function stop() {
        if (!raf) return;
        cancelAnimationFrame(raf);
        raf = 0;
    }

    function setPointer(event) {
        const rect = stage.getBoundingClientRect();
        pointer.tx = event.clientX - rect.left;
        pointer.ty = event.clientY - rect.top;
        pointer.active = true;
    }

    stage.addEventListener('pointermove', setPointer, { passive: true });
    stage.addEventListener('pointerleave', () => {
        pointer.active = false;
    }, { passive: true });

    window.addEventListener('pointermove', event => {
        const rect = stage.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) {
            pointer.active = false;
            return;
        }
        setPointer(event);
    }, { passive: true });

    if ('ResizeObserver' in window) {
        new ResizeObserver(resize).observe(stage);
    } else {
        window.addEventListener('resize', resize);
    }

    // Пауза, когда сцена вне экрана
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

    if (reduceMotion) {
        // Статичная композиция без движения
        pointer.x = width * 0.5;
        pointer.y = height * 0.45;
        blobs.forEach(blob => {
            blob.x = blob.baseX * width;
            blob.y = blob.baseY * height;
        });
        draw();
        return;
    }

    start();

    window.addEventListener('pagehide', stop);
})();
