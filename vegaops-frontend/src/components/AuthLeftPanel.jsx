import React, { useEffect, useRef, useState } from 'react';

export function AuthLeftPanel() {
    const canvasRef = useRef(null);
    const [isHovering, setIsHovering] = useState(false);
    const isRunningRef = useRef(true);

    const mouseRef = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReducedMotion) {
            return;
        }

        let particles = [];
        let animationFrame;

        const handleMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
        };

        const handleVisibilityChange = () => {
            isRunningRef.current = document.visibilityState !== "hidden";
            if (isRunningRef.current) {
                animate();
            }
        };

        // Track mouse globally or on parent to ensure tracking works smoothly
        const parent = canvas.parentElement;
        if (parent) {
            parent.addEventListener('mousemove', handleMouseMove, { passive: true });
        }

        function getParticleCount() {
            const base = 60;
            const area = canvas.width * canvas.height;
            const scale = Math.min(1.5, Math.max(0.5, area / (1280 * 720)));
            return Math.max(30, Math.round(base * scale));
        }

        function createParticles() {
            const particleCount = getParticleCount();
            particles = Array.from({ length: particleCount }, () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2 + 0.5,
                // Base velocities
                baseVx: (Math.random() - 0.5) * 0.5,
                baseVy: (Math.random() - 0.5) * 0.5,
                vx: 0,
                vy: 0,
                // Sparkling properties
                phase: Math.random() * Math.PI * 2,
                baseAlpha: Math.random() * 0.4 + 0.2
            }));

            // Initialize velocities
            particles.forEach(p => {
                p.vx = p.baseVx;
                p.vy = p.baseVy;
            });
        }

        function animate() {
            if (!canvas || !isRunningRef.current) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = 0; i < particles.length; i += 1) {
                const p = particles[i];
                // Sparkling effect using sine wave on alpha
                p.phase += 0.02;
                const alpha = p.baseAlpha + Math.sin(p.phase) * 0.15;
                const safeAlpha = Math.max(0, Math.min(1, alpha)); // Clamp alpha

                // Mouse interaction physics (Antigravity attraction)
                const dxMouse = mouseRef.current.x - p.x;
                const dyMouse = mouseRef.current.y - p.y;
                const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);

                // Add gentle force towards mouse if close
                if (distMouse < 250) {
                    const force = (250 - distMouse) / 250; // 0 to 1
                    p.vx += (dxMouse / distMouse) * force * 0.05;
                    p.vy += (dyMouse / distMouse) * force * 0.05;
                }

                // Return to base velocity (drag/stabilization)
                p.vx += (p.baseVx - p.vx) * 0.02;
                p.vy += (p.baseVy - p.vy) * 0.02;

                // Update position
                p.x += p.vx;
                p.y += p.vy;

                // Wrap around screen
                if (p.x > canvas.width) p.x = 0;
                if (p.x < 0) p.x = canvas.width;
                if (p.y > canvas.height) p.y = 0;
                if (p.y < 0) p.y = canvas.height;

                // Draw Particle
                ctx.fillStyle = `rgba(255, 255, 255, ${safeAlpha})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();

                // Connect particles (limited neighbors to reduce O(n^2))
                const maxNeighbor = Math.min(particles.length, i + 8);
                for (let j = i + 1; j < maxNeighbor; j += 1) {
                    const p2 = particles[j];
                    const dx = p.x - p2.x;
                    const dy = p.y - p2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 100) {
                        ctx.strokeStyle = `rgba(255, 255, 255, ${0.1 * (1 - dist / 100) * safeAlpha})`;
                        ctx.lineWidth = 0.5;
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }

                // Connect particles to mouse
                if (distMouse < 150) {
                    ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 * (1 - distMouse / 150)})`;
                    ctx.lineWidth = 0.8;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouseRef.current.x, mouseRef.current.y);
                    ctx.stroke();
                }
            }

            animationFrame = requestAnimationFrame(animate);
        }

        function handleResize() {
            const parent = canvas.parentElement;
            if (!parent) return;
            canvas.width = parent.clientWidth;
            canvas.height = parent.clientHeight;
            createParticles();
        }

        window.addEventListener("resize", handleResize, { passive: true });
        document.addEventListener("visibilitychange", handleVisibilityChange);
        handleResize();
        animate();

        return () => {
            isRunningRef.current = false;
            window.removeEventListener("resize", handleResize);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            if (parent) parent.removeEventListener('mousemove', handleMouseMove);
            cancelAnimationFrame(animationFrame);
        };
    }, []);

    return (
        <div
            className="left-panel relative overflow-hidden"
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            style={{ cursor: isHovering ? 'none' : 'default' }}
        >
            {/* <AnimatedCursor
                innerSize={8}
                outerSize={35}
                color="255, 255, 255"
                outerAlpha={isHovering ? 0.2 : 0}
                innerScale={isHovering ? 1 : 0}
                outerScale={isHovering ? 1.5 : 0}
                trailingSpeed={8}
                clickables={['a', 'button']}
                outerStyle={{
                    zIndex: 9999,
                    opacity: isHovering ? 1 : 0,
                    pointerEvents: 'none',
                }}
                innerStyle={{
                    zIndex: 9999,
                    opacity: isHovering ? 1 : 0,
                    pointerEvents: 'none',
                }}
            /> */}
            {/* Simple custom cursor drawn on canvas is handled by logic above, or use CSS cursor: none only on this div */}

            <canvas ref={canvasRef} className="particle-canvas absolute inset-0" />
            <div className="logo-area relative z-10">
                <img src="/veganext.png" alt="VegaNext Logo" className="veganext-logo" />
                <p className="text-vn-text-gray mt-4 text-lg font-light tracking-wide opacity-80">Innovation beyond limits.</p>
            </div>
        </div>
    );
}
