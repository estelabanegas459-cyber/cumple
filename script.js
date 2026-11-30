// ===== START MENU TRANSITION & ACCESS SEAL VERIFICATION =====

const startButton = document.getElementById("start-button");
const menuScene = document.getElementById("menu-scene");
const gaaraSand = document.getElementById("gaara-sand");
const giftScene = document.getElementById("gift-scene");
const transitionFlash = document.getElementById("transition-flash");
const accessSealScene = document.getElementById("access-seal-scene");
const gaaraSceneAudio = document.getElementById("gaara-scene-audio");

const gaaraSandTransition = document.getElementById("gaara-sand-transition");
const gaaraTransitionCanvas = document.getElementById("gaara-transition-canvas");

let gaaraAudioStarted = false;
let gaaraAudioRaf = null;
let gaaraTransitionRaf = null;
let isGiftTransitionRunning = false;

const GAARA_TARGET_VOLUME = 0.34;
const GAARA_START_VOLUME = 0.006;

if (gaaraSceneAudio) {
    gaaraSceneAudio.addEventListener("canplay", () => {
        document.body.dataset.gaaraAudioFileStatus = "ready";
    });
    gaaraSceneAudio.addEventListener("error", () => {
        document.body.dataset.gaaraAudioFileStatus = "error";
    });
}

function notifyStopParentNarutoAudio() {
    if (window.parent && window.parent !== window) {
        try {
            window.parent.postMessage({ type: "nzyxb:stopNarutoAudio" }, "*");
        } catch (_err) {
            // Sin bloqueo si es contexto aislado
        }
    }
}

function primeGaaraAudioInGesture() {
    if (!gaaraSceneAudio || gaaraAudioStarted) return;
    try {
        gaaraSceneAudio.muted = true;
        gaaraSceneAudio.volume = 0;
        const p = gaaraSceneAudio.play();
        if (p && typeof p.then === "function") {
            p.then(() => {
                if (!gaaraAudioStarted) {
                    gaaraSceneAudio.pause();
                    gaaraSceneAudio.currentTime = 0;
                    gaaraSceneAudio.muted = false;
                }
            }).catch(() => {
                gaaraSceneAudio.muted = false;
            });
        }
    } catch (_err) {
        gaaraSceneAudio.muted = false;
    }
}

function startGaaraAudioFromAnimation() {
    if (!gaaraSceneAudio || gaaraAudioStarted) return;
    gaaraAudioStarted = true;
    gaaraSceneAudio.muted = false;
    gaaraSceneAudio.volume = GAARA_START_VOLUME;
    gaaraSceneAudio.dataset.volume = String(GAARA_START_VOLUME);
    gaaraSceneAudio.dataset.paused = String(gaaraSceneAudio.paused);
    document.body.dataset.gaaraAudioState = "fading-in";

    const p = gaaraSceneAudio.play();
    if (p && typeof p.then === "function") {
        p.then(() => {
            gaaraSceneAudio.dataset.paused = String(gaaraSceneAudio.paused);
        }).catch(() => {
            gaaraSceneAudio.dataset.paused = String(gaaraSceneAudio.paused);
            document.body.dataset.gaaraAudioState = "blocked";
        });
    } else {
        gaaraSceneAudio.dataset.paused = String(gaaraSceneAudio.paused);
    }
}

function setGaaraAudioVolumeByProgress(progress) {
    if (!gaaraSceneAudio || !gaaraAudioStarted) return;
    const clamped = Math.max(0, Math.min(1, progress));
    // Curva exponencial suave para que inicie lejana al desintegrarse la calabaza
    // y cobre fuerza progresivamente hasta alcanzar su volumen normal al revelarse Sunagakure
    const perceptual = Math.pow(clamped, 2.35);
    const nextVolume = GAARA_START_VOLUME + (GAARA_TARGET_VOLUME - GAARA_START_VOLUME) * perceptual;
    const roundedVol = Number(Math.max(0, Math.min(1, nextVolume)).toFixed(4));
    gaaraSceneAudio.volume = roundedVol;
    gaaraSceneAudio.dataset.volume = String(roundedVol);
    gaaraSceneAudio.dataset.paused = String(gaaraSceneAudio.paused);
    document.body.dataset.gaaraAudioState = clamped >= 1 ? "playing" : "fading-in";
}

function stopGaaraAudioOnExit() {
    if (!gaaraSceneAudio || gaaraSceneAudio.paused) {
        document.body.dataset.gaaraAudioState = "stopped";
        return;
    }
    if (gaaraAudioRaf !== null) {
        cancelAnimationFrame(gaaraAudioRaf);
        gaaraAudioRaf = null;
    }
    const startVol = gaaraSceneAudio.volume;
    const startTs = performance.now();
    document.body.dataset.gaaraAudioState = "stopping";
    const tick = (now) => {
        const t = Math.min(1, (now - startTs) / 850);
        gaaraSceneAudio.volume = Number(Math.max(0, startVol * (1 - t)).toFixed(4));
        if (t < 1) {
            gaaraAudioRaf = requestAnimationFrame(tick);
        } else {
            gaaraAudioRaf = null;
            gaaraSceneAudio.pause();
            gaaraSceneAudio.currentTime = 0;
            gaaraAudioStarted = false;
            document.body.dataset.gaaraAudioState = "stopped";
        }
    };
    gaaraAudioRaf = requestAnimationFrame(tick);
}

const blackoutAudioHookEl = document.getElementById("moon-blackout");
if (blackoutAudioHookEl) {
    blackoutAudioHookEl.addEventListener("moon:blackoutReady", stopGaaraAudioOnExit);
}

function drawGaaraGourdPath(offCtx, w, h) {
    const cx = w * 0.5;
    offCtx.clearRect(0, 0, w, h);

    // Corcho superior y borde de la boca de la calabaza
    offCtx.fillStyle = "rgb(245, 220, 175)";
    offCtx.beginPath();
    offCtx.roundRect(cx - w * 0.068, h * 0.09, w * 0.136, h * 0.062, w * 0.028);
    offCtx.fill();

    offCtx.fillStyle = "rgb(252, 232, 192)";
    offCtx.beginPath();
    offCtx.roundRect(cx - w * 0.095, h * 0.145, w * 0.19, h * 0.036, w * 0.02);
    offCtx.fill();

    // Silueta clásica de doble bulbo (calabaza de Gaara) con sombreado 3D sutil
    offCtx.beginPath();
    offCtx.moveTo(cx - w * 0.072, h * 0.175);
    offCtx.bezierCurveTo(
        cx - w * 0.23, h * 0.21,
        cx - w * 0.27, h * 0.36,
        cx - w * 0.12, h * 0.445
    );
    offCtx.bezierCurveTo(
        cx - w * 0.33, h * 0.53,
        cx - w * 0.37, h * 0.80,
        cx - w * 0.14, h * 0.895
    );
    offCtx.quadraticCurveTo(cx, h * 0.925, cx + w * 0.14, h * 0.895);
    offCtx.bezierCurveTo(
        cx + w * 0.37, h * 0.80,
        cx + w * 0.33, h * 0.53,
        cx + w * 0.12, h * 0.445
    );
    offCtx.bezierCurveTo(
        cx + w * 0.27, h * 0.36,
        cx + w * 0.23, h * 0.21,
        cx + w * 0.072, h * 0.175
    );
    offCtx.closePath();

    // Luz superior izquierda y sombra cálida inferior derecha para dar volumen mineral real
    const bodyGrad = offCtx.createRadialGradient(
        cx - w * 0.09, h * 0.36, w * 0.02,
        cx + w * 0.05, h * 0.58, w * 0.44
    );
    bodyGrad.addColorStop(0, "rgb(255, 240, 206)");
    bodyGrad.addColorStop(0.45, "rgb(224, 178, 114)");
    bodyGrad.addColorStop(0.82, "rgb(156, 108, 56)");
    bodyGrad.addColorStop(1, "rgb(112, 74, 38)");
    offCtx.fillStyle = bodyGrad;
    offCtx.fill();

    // Contorno sutil iluminado para nitidez
    offCtx.lineWidth = 3;
    offCtx.strokeStyle = "rgb(252, 234, 198)";
    offCtx.stroke();

    // Sombra bajo la cintura ceñida y nudos de cuerda
    offCtx.fillStyle = "rgb(78, 48, 24)";
    offCtx.fillRect(cx - w * 0.142, h * 0.432, w * 0.284, h * 0.026);

    offCtx.strokeStyle = "rgb(246, 218, 166)";
    offCtx.lineWidth = 2.4;
    offCtx.beginPath();
    offCtx.moveTo(cx - w * 0.15, h * 0.432);
    offCtx.lineTo(cx + w * 0.15, h * 0.432);
    offCtx.moveTo(cx - w * 0.15, h * 0.458);
    offCtx.lineTo(cx + w * 0.15, h * 0.458);
    offCtx.moveTo(cx + w * 0.12, h * 0.445);
    offCtx.quadraticCurveTo(cx + w * 0.22, h * 0.415, cx + w * 0.25, h * 0.465);
    offCtx.moveTo(cx + w * 0.12, h * 0.452);
    offCtx.quadraticCurveTo(cx + w * 0.21, h * 0.485, cx + w * 0.24, h * 0.525);
    offCtx.stroke();
}

function buildGourdTargets(cx, cy, gourdHeight, count) {
    const offW = 280;
    const offH = 380;
    const offCanvas = document.createElement("canvas");
    offCanvas.width = offW;
    offCanvas.height = offH;
    const offCtx = offCanvas.getContext("2d");
    drawGaaraGourdPath(offCtx, offW, offH);

    const img = offCtx.getImageData(0, 0, offW, offH).data;
    const edgePoints = [];
    const fillPoints = [];

    for (let y = 2; y < offH - 2; y += 1) {
        for (let x = 2; x < offW - 2; x += 1) {
            const idx = (y * offW + x) * 4;
            const alpha = img[idx + 3];
            if (alpha < 70) continue;

            const luma = (img[idx] + img[idx + 1] + img[idx + 2]) / (3 * 255);
            const leftA = img[(y * offW + (x - 2)) * 4 + 3];
            const rightA = img[(y * offW + (x + 2)) * 4 + 3];
            const upA = img[((y - 2) * offW + x) * 4 + 3];
            const downA = img[((y + 2) * offW + x) * 4 + 3];
            const isEdge = leftA < 70 || rightA < 70 || upA < 70 || downA < 70;

            const pt = {
                nx: (x - offW * 0.5) / offH,
                ny: (y - offH * 0.5) / offH,
                isEdge,
                luma
            };
            if (isEdge) {
                edgePoints.push(pt);
            } else {
                fillPoints.push(pt);
            }
        }
    }

    const targets = [];
    const scale = gourdHeight;
    const edgeQuota = Math.floor(count * 0.34);

    for (let i = 0; i < count; i++) {
        const pool = (i < edgeQuota && edgePoints.length > 0) || fillPoints.length === 0
            ? edgePoints
            : fillPoints;
        const pick = pool[Math.floor(Math.random() * pool.length)] || { nx: 0, ny: 0, isEdge: false, luma: 0.7 };
        const jitter = pick.isEdge ? 0.9 : 2.1;
        targets.push({
            tx: cx + pick.nx * scale + (Math.random() - 0.5) * jitter,
            ty: cy + pick.ny * scale + (Math.random() - 0.5) * jitter,
            isEdge: pick.isEdge,
            luma: pick.luma
        });
    }

    return targets;
}

function proceedToGiftScene(sourceScene) {
    if (!giftScene || !transitionFlash || isGiftTransitionRunning) return;
    isGiftTransitionRunning = true;

    const leavingScene = sourceScene || menuScene;
    notifyStopParentNarutoAudio();
    document.body.dataset.gaaraTransitionStage = "chakra-flash";
    document.body.dataset.gaaraAudioState = "waiting";

    if (gaaraTransitionRaf !== null) {
        cancelAnimationFrame(gaaraTransitionRaf);
        gaaraTransitionRaf = null;
    }

    // Conservamos intacto el destello original de chakra (#transition-flash)
    transitionFlash.classList.remove("active");
    void transitionFlash.offsetWidth;
    transitionFlash.classList.add("active");

    if (leavingScene) {
        leavingScene.classList.add("menu-exit");
    }

    if (!gaaraSandTransition || !gaaraTransitionCanvas) {
        setTimeout(() => {
            if (menuScene) menuScene.classList.remove("active", "menu-exit");
            if (accessSealScene) {
                accessSealScene.classList.remove("active", "menu-exit", "is-unlocked", "is-error");
                accessSealScene.setAttribute("aria-hidden", "true");
            }
            giftScene.classList.add("active", "gift-enter");
            startGaaraAudioFromAnimation();
            setGaaraAudioVolumeByProgress(1);
            transitionFlash.classList.remove("active");
            isGiftTransitionRunning = false;
        }, 650);
        return;
    }

    const ctx = gaaraTransitionCanvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    gaaraTransitionCanvas.width = Math.floor(vw * dpr);
    gaaraTransitionCanvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    gaaraSandTransition.classList.add("is-active");

    const cx = vw * 0.5;
    const cy = vh * 0.5;
    const isNarrow = vw < 640;
    const particleCount = isNarrow ? 3400 : 5200;
    const gourdHeight = Math.max(215, Math.min(vw * 0.58, vh * 0.52, 370));
    const maxRadius = Math.hypot(vw, vh) * 0.58;
    const targets = buildGourdTargets(cx, cy, gourdHeight, particleCount);

    // Paleta mineral natural de arena de Sunagakure: de sombra tostada a cuarzo dorado iluminado
    const grainTones = [
        [124, 82, 42],   // 0: sombra cálida profunda
        [164, 114, 62],  // 1: ocre sombra
        [198, 146, 82],  // 2: arena media
        [226, 178, 108], // 3: arena dorada
        [246, 214, 154], // 4: luz cálida
        [255, 238, 198]  // 5: destello fino de cuarzo
    ];

    const pickToneIdx = (luma, depth, isEdge) => {
        const shadeBias = luma * 0.62 + depth * 0.28 + (isEdge ? 0.14 : 0) + (Math.random() - 0.5) * 0.28;
        const clamped = Math.max(0, Math.min(0.999, shadeBias));
        return Math.floor(clamped * grainTones.length);
    };

    const particles = targets.map((t, idx) => {
        const angle = (idx / particleCount) * Math.PI * 22 + (Math.random() - 0.5) * 1.4;
        const baseOrbit = 10 + Math.pow(Math.random(), 0.78) * Math.min(vw, vh) * 0.46;
        const depth = 0.22 + Math.random() * 0.78;
        const grainSize = 0.65 + depth * 0.78 + (Math.random() < 0.14 ? 0.35 : 0);
        const windVariance = (Math.random() - 0.5) * 2;
        return {
            angle,
            baseOrbit,
            orbitSpeed: (1.9 + depth * 2.2 + Math.random() * 1.4) * (baseOrbit < 110 ? 1.25 : 0.92),
            radialNoise: Math.random() * Math.PI * 2,
            tx: t.tx,
            ty: t.ty,
            isEdge: t.isEdge,
            depth,
            size: grainSize,
            toneIdx: pickToneIdx(t.luma, depth, t.isEdge),
            alphaBase: (0.42 + depth * 0.48) * (t.isEdge ? 1.05 : 0.92),
            fractureDelay: Math.max(
                0,
                Math.min(0.55, ((cy + gourdHeight * 0.48 - t.ty) / gourdHeight) * 0.24 + (t.isEdge ? 0 : 0.14) + Math.random() * 0.22)
            ),
            // Corrientes orgánicas de viento en direcciones y velocidades variadas
            blastDirX: (0.55 + depth * 0.65) + windVariance * 0.58 + (t.tx - cx) / Math.max(120, gourdHeight) * 0.42,
            blastDirY: windVariance * 0.65 + (t.ty - cy) / Math.max(120, gourdHeight) * 0.72 - 0.14,
            blastSpeed: 0.45 + depth * 0.95 + Math.random() * 0.85,
            windWaveAmp: 12 + Math.random() * 44,
            windWaveFreq: 3.5 + Math.random() * 6.5
        };
    });

    // Miles de granos individuales finos en corrientes de viento para el barrido sin bloques ni niebla
    const windStreamCount = isNarrow ? 1500 : 2400;
    const windGrains = Array.from({ length: windStreamCount }, (_, i) => {
        const lane = (i % 9) / 9;
        const depth = 0.2 + Math.random() * 0.8;
        return {
            startX: -0.22 - Math.random() * 0.85,
            yBase: (lane * 0.92 + 0.04 + (Math.random() - 0.5) * 0.14) * vh,
            speed: 0.75 + depth * 1.1 + Math.random() * 0.65,
            wavePhase: Math.random() * Math.PI * 2,
            waveAmp: 14 + Math.random() * 46,
            waveFreq: 2.2 + Math.random() * 3.8,
            size: 0.6 + depth * 0.85 + (Math.random() < 0.12 ? 0.3 : 0),
            toneIdx: pickToneIdx(0.45 + depth * 0.4, depth, false),
            alpha: 0.34 + depth * 0.54
        };
    });

    const FLASH_PEAK_MS = 230;
    const FLASH_END_MS = 650;
    const SAND_PARTICLES_START_MS = FLASH_END_MS; // Termina el destello -> aparecen los primeros granos y arranca el MP3
    const VORTEX_END_MS = 2050;
    const GOURD_FORM_END_MS = 2950;
    const GOURD_HOLD_END_MS = 3800;
    const DISINTEGRATE_END_MS = 4680;
    const SCENE_SWAP_MS = 4920;
    const REVEAL_END_MS = 6150;

    let leavingHidden = false;
    let scenesSwapped = false;
    let flashCleared = false;
    let sandParticlesStarted = false;
    const startTs = performance.now();

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    // Prealocación de cubetas por tono/opacidad cuantizada para dibujar miles de granos nítidos a 60fps
    const ALPHA_STEPS = 5;
    const buckets = Array.from({ length: grainTones.length * ALPHA_STEPS }, () => []);
    const bucketStyles = [];
    for (let tIdx = 0; tIdx < grainTones.length; tIdx++) {
        const [r, g, b] = grainTones[tIdx];
        for (let aIdx = 0; aIdx < ALPHA_STEPS; aIdx++) {
            const aVal = ((aIdx + 1) / ALPHA_STEPS) * 0.96;
            bucketStyles.push(`rgba(${r}, ${g}, ${b}, ${aVal.toFixed(2)})`);
        }
    }

    const pushGrain = (x, y, sz, toneIdx, alpha) => {
        if (alpha <= 0.03 || x < -6 || x > vw + 6 || y < -6 || y > vh + 6) return;
        const aStep = Math.min(ALPHA_STEPS - 1, Math.max(0, Math.floor(alpha * ALPHA_STEPS)));
        buckets[toneIdx * ALPHA_STEPS + aStep].push(x, y, sz);
    };

    const tick = (now) => {
        const elapsed = now - startTs;

        ctx.clearRect(0, 0, vw, vh);

        // 1. Fondo oscuro progresivo que sustituye limpiamente la escena previa tras el destello
        let backdropAlpha = 0;
        if (elapsed < FLASH_PEAK_MS) {
            backdropAlpha = clamp01(elapsed / FLASH_PEAK_MS) * 0.95;
        } else if (elapsed < SCENE_SWAP_MS) {
            backdropAlpha = 0.98;
        } else {
            const revealP = clamp01((elapsed - SCENE_SWAP_MS) / (REVEAL_END_MS - SCENE_SWAP_MS));
            backdropAlpha = (1 - easeInOut(revealP)) * 0.96;
        }

        if (elapsed >= FLASH_PEAK_MS && !leavingHidden) {
            leavingHidden = true;
            if (menuScene) {
                menuScene.classList.remove("active", "menu-exit");
            }
            if (accessSealScene) {
                accessSealScene.classList.remove("active", "menu-exit", "is-unlocked", "is-error");
                accessSealScene.setAttribute("aria-hidden", "true");
            }
        }

        if (elapsed >= FLASH_END_MS && !flashCleared) {
            flashCleared = true;
            transitionFlash.classList.remove("active");
        }

        if (backdropAlpha > 0.004) {
            const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxRadius);
            bgGrad.addColorStop(0, `rgba(24, 15, 9, ${backdropAlpha})`);
            bgGrad.addColorStop(0.55, `rgba(12, 7, 4, ${backdropAlpha})`);
            bgGrad.addColorStop(1, `rgba(5, 3, 2, ${Math.min(1, backdropAlpha * 1.04)})`);
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, vw, vh);
        }

        // Activar la escena de Gaara detrás de las corrientes de granos finos
        if (elapsed >= SCENE_SWAP_MS && !scenesSwapped) {
            scenesSwapped = true;
            giftScene.classList.add("active");
        }

        // Resplandor central sutil al disiparse el destello de chakra
        if (elapsed >= FLASH_PEAK_MS * 0.7 && elapsed < VORTEX_END_MS) {
            const coreFade = elapsed < FLASH_END_MS
                ? clamp01((elapsed - FLASH_PEAK_MS * 0.7) / (FLASH_END_MS - FLASH_PEAK_MS * 0.7))
                : 1 - clamp01((elapsed - FLASH_END_MS) / (VORTEX_END_MS - FLASH_END_MS));
            const coreR = Math.min(vw, vh) * (0.045 + (1 - coreFade) * 0.09);
            const coreGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR);
            coreGrad.addColorStop(0, `rgba(255, 232, 185, ${coreFade * 0.42})`);
            coreGrad.addColorStop(0.5, `rgba(218, 166, 94, ${coreFade * 0.16})`);
            coreGrad.addColorStop(1, "rgba(218, 166, 94, 0)");
            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
            ctx.fill();
        }

        // Etapas de animación & acoplamiento directo del audio al inicio real de las partículas de arena
        let stage = "chakra-flash";
        if (elapsed >= SAND_PARTICLES_START_MS && elapsed < VORTEX_END_MS) {
            stage = "sand-vortex";
        } else if (elapsed >= VORTEX_END_MS && elapsed < GOURD_FORM_END_MS) {
            stage = "gourd-forming";
        } else if (elapsed >= GOURD_FORM_END_MS && elapsed < GOURD_HOLD_END_MS) {
            stage = "gourd-hold";
        } else if (elapsed >= GOURD_HOLD_END_MS && elapsed < DISINTEGRATE_END_MS) {
            stage = "gourd-disintegrate";
        } else if (elapsed >= DISINTEGRATE_END_MS && elapsed < SCENE_SWAP_MS + 320) {
            stage = "sand-sweep";
        } else if (elapsed >= SCENE_SWAP_MS + 320 && elapsed < REVEAL_END_MS) {
            stage = "scene-reveal";
        } else if (elapsed >= REVEAL_END_MS) {
            stage = "complete";
        }
        document.body.dataset.gaaraTransitionStage = stage;

        // Vaciar cubetas de dibujo
        for (let b = 0; b < buckets.length; b++) {
            buckets[b].length = 0;
        }

        // Luz ambiental muy tenue detrás de la calabaza para profundidad sin neblina densa
        if (elapsed >= VORTEX_END_MS + 180 && elapsed < DISINTEGRATE_END_MS) {
            const holdAppear = clamp01((elapsed - (VORTEX_END_MS + 180)) / 680);
            const holdFade = elapsed > GOURD_HOLD_END_MS
                ? 1 - clamp01((elapsed - GOURD_HOLD_END_MS) / 700)
                : 1;
            const auraAlpha = holdAppear * holdFade * 0.14;
            if (auraAlpha > 0.008) {
                const auraGrad = ctx.createRadialGradient(cx, cy, gourdHeight * 0.08, cx, cy, gourdHeight * 0.62);
                auraGrad.addColorStop(0, `rgba(226, 174, 102, ${auraAlpha})`);
                auraGrad.addColorStop(0.58, `rgba(148, 92, 38, ${auraAlpha * 0.38})`);
                auraGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = auraGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, gourdHeight * 0.62, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 2. Miles de granos individuales: comienzan justo tras terminar el destello,
        //    vinculando la entrada del MP3 al primer frame en que aparecen partículas
        if (elapsed >= SAND_PARTICLES_START_MS) {
            if (!sandParticlesStarted) {
                sandParticlesStarted = true;
                startGaaraAudioFromAnimation();
            }
            const audioProgress = clamp01((elapsed - SAND_PARTICLES_START_MS) / (REVEAL_END_MS - SAND_PARTICLES_START_MS));
            setGaaraAudioVolumeByProgress(audioProgress);

            const pMorphVortex = clamp01((elapsed - SAND_PARTICLES_START_MS) / (VORTEX_END_MS - SAND_PARTICLES_START_MS));
            const pGather = clamp01((elapsed - VORTEX_END_MS) / (GOURD_FORM_END_MS - VORTEX_END_MS));
            const gatherEase = easeInOut(pGather);
            const pDisintegrate = clamp01((elapsed - GOURD_HOLD_END_MS) / (REVEAL_END_MS - GOURD_HOLD_END_MS));
            const tSec = elapsed * 0.001;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                let px;
                let py;
                let alpha = 0;

                const spinAngle = p.angle + tSec * p.orbitSpeed * (0.7 + pMorphVortex * 1.45);
                const vortexRadius = p.baseOrbit * (0.1 + easeOutCubic(pMorphVortex) * 0.96)
                    + Math.sin(tSec * 4.2 + p.radialNoise) * (5 + p.depth * 6) * pMorphVortex;
                const vx = cx + Math.cos(spinAngle) * vortexRadius;
                const vy = cy + Math.sin(spinAngle) * vortexRadius * 0.84;

                if (elapsed < VORTEX_END_MS) {
                    px = vx;
                    py = vy;
                    alpha = clamp01(0.18 + pMorphVortex * 1.45) * p.alphaBase * 0.9;
                } else if (elapsed < GOURD_FORM_END_MS) {
                    const swirlPullAngle = spinAngle + (1 - gatherEase) * 2.1;
                    const midRadius = vortexRadius * (1 - gatherEase);
                    const mx = cx + Math.cos(swirlPullAngle) * midRadius;
                    const my = cy + Math.sin(swirlPullAngle) * midRadius * 0.84;
                    px = mx * (1 - gatherEase) + p.tx * gatherEase;
                    py = my * (1 - gatherEase) + p.ty * gatherEase;
                    alpha = p.alphaBase * (0.72 + gatherEase * 0.28);
                } else if (elapsed < GOURD_HOLD_END_MS) {
                    const tremorAmp = p.isEdge ? 0.35 : 0.75;
                    px = p.tx + Math.sin(tSec * 5.6 + p.radialNoise) * tremorAmp;
                    py = p.ty + Math.cos(tSec * 4.7 + p.radialNoise) * tremorAmp * 0.75;
                    alpha = p.isEdge ? 0.96 : p.alphaBase;
                } else {
                    const localP = clamp01((pDisintegrate - p.fractureDelay * 0.48) / (1 - p.fractureDelay * 0.48));
                    const drift = Math.pow(localP, 1.25);
                    const scatterDist = maxRadius * 1.48 * drift * p.blastSpeed;
                    const waveY = Math.sin(localP * p.windWaveFreq + p.radialNoise) * p.windWaveAmp * localP;
                    px = p.tx + p.blastDirX * scatterDist;
                    py = p.ty + p.blastDirY * scatterDist * 0.62 + waveY;
                    alpha = p.alphaBase * (1 - Math.pow(localP, 1.75));
                }

                pushGrain(px, py, p.size, p.toneIdx, alpha);
            }
        }

        // 3. Corrientes de viento compuestas exclusivamente por granos individuales diminutos
        if (elapsed >= GOURD_HOLD_END_MS + 220 && elapsed < REVEAL_END_MS) {
            const streamStart = GOURD_HOLD_END_MS + 220;
            const streamP = clamp01((elapsed - streamStart) / (REVEAL_END_MS - streamStart));
            const envAlpha = streamP < 0.38
                ? easeOutCubic(streamP / 0.38)
                : 1 - easeInOut((streamP - 0.38) / 0.62);

            if (envAlpha > 0.02) {
                for (let g = 0; g < windGrains.length; g++) {
                    const wg = windGrains[g];
                    const xNorm = wg.startX + streamP * wg.speed * 1.85;
                    const gx = xNorm * vw;
                    if (gx < -4 || gx > vw + 4) continue;
                    const gy = wg.yBase + Math.sin(streamP * wg.waveFreq * Math.PI + wg.wavePhase) * wg.waveAmp;
                    pushGrain(gx, gy, wg.size, wg.toneIdx, wg.alpha * envAlpha);
                }
            }
        }

        // Renderizado agrupado de todos los granos finos individuales
        for (let b = 0; b < buckets.length; b++) {
            const arr = buckets[b];
            if (arr.length === 0) continue;
            ctx.fillStyle = bucketStyles[b];
            for (let k = 0; k < arr.length; k += 3) {
                const s = arr[k + 2];
                ctx.fillRect(arr[k] - s * 0.5, arr[k + 1] - s * 0.5, s, s);
            }
        }

        if (elapsed < REVEAL_END_MS) {
            gaaraTransitionRaf = requestAnimationFrame(tick);
        } else {
            gaaraTransitionRaf = null;
            ctx.clearRect(0, 0, vw, vh);
            gaaraSandTransition.classList.remove("is-active");
            transitionFlash.classList.remove("active");
            if (gaaraSceneAudio && gaaraAudioStarted) {
                gaaraSceneAudio.volume = GAARA_TARGET_VOLUME;
                gaaraSceneAudio.dataset.volume = String(GAARA_TARGET_VOLUME);
                gaaraSceneAudio.dataset.paused = String(gaaraSceneAudio.paused);
                document.body.dataset.gaaraAudioState = gaaraSceneAudio.paused ? "blocked" : "playing";
            }
            document.body.dataset.gaaraTransitionStage = "complete";
            isGiftTransitionRunning = false;
        }
    };

    gaaraTransitionRaf = requestAnimationFrame(tick);
}

if (startButton && menuScene && giftScene && transitionFlash) {
    startButton.addEventListener("click", () => {
        if (accessSealScene) {
            menuScene.classList.add("menu-exit");
            setTimeout(() => {
                menuScene.classList.remove("active", "menu-exit");
                accessSealScene.setAttribute("aria-hidden", "false");
                accessSealScene.classList.add("active", "access-enter");
            }, 180);
        } else {
            proceedToGiftScene(menuScene);
        }
    });
}

// ===== OPEN GAARA'S SCROLL (ETAPA 1 & ETAPA 2) =====
const openScrollButton = document.getElementById("open-scroll");
const scrollButton = document.getElementById("scroll-button");
const scrollIntroStage = document.getElementById("scroll-intro-stage");
const scrollMessage = document.getElementById("scroll-message");
const gaaraScroll = document.getElementById("gaara-scroll");
const scrollPaper = gaaraScroll ? gaaraScroll.querySelector(".scroll-paper") : null;
const scrollPaperInner = gaaraScroll ? gaaraScroll.querySelector(".scroll-paper-inner") : null;

function updateScrollHeight(targetHeight) {
    if (!scrollPaper) return;
    const maxViewportHeight = Math.round(window.innerHeight * 0.64);
    if (targetHeight > maxViewportHeight) {
        scrollPaper.classList.add("scrollable");
        scrollPaper.style.height = maxViewportHeight + "px";
    } else {
        scrollPaper.classList.remove("scrollable");
        scrollPaper.style.height = targetHeight + "px";
    }
}

if (openScrollButton && gaaraSand && gaaraScroll && scrollPaper && scrollPaperInner && scrollButton) {
    let stage1Revealed = false;

    const revealIntroStage = () => {
        if (stage1Revealed) return;
        stage1Revealed = true;
        gaaraScroll.classList.add("intro-visible");
        scrollButton.disabled = false;
    };

    openScrollButton.addEventListener("click", () => {
        if (gaaraScroll.classList.contains("open")) return;

        openScrollButton.disabled = true;
        gaaraSand.classList.add("active");
        gaaraScroll.classList.add("open");

        startGaaraSand();

        requestAnimationFrame(() => {
            updateScrollHeight(scrollPaperInner.offsetHeight);
        });

        const onUnrollEnd = (event) => {
            if (event.target === scrollPaper && event.propertyName === "height") {
                scrollPaper.removeEventListener("transitionend", onUnrollEnd);
                revealIntroStage();
            }
        };

        scrollPaper.addEventListener("transitionend", onUnrollEnd);
        setTimeout(() => {
            scrollPaper.removeEventListener("transitionend", onUnrollEnd);
            revealIntroStage();
        }, 1950);
    });
}

if (scrollButton && gaaraScroll && scrollPaper && scrollPaperInner && scrollIntroStage && scrollMessage) {
    scrollButton.addEventListener("click", () => {
        if (!gaaraScroll.classList.contains("intro-visible")) return;
        if (gaaraScroll.classList.contains("revealing-message")) return;

        scrollButton.disabled = true;
        gaaraScroll.classList.add("revealing-message");

        setTimeout(() => {
            scrollIntroStage.classList.add("is-hidden");
            scrollMessage.style.display = "block";
            gaaraScroll.classList.add("message-stage");

            updateScrollHeight(scrollPaperInner.offsetHeight);

            requestAnimationFrame(() => {
                gaaraScroll.classList.add("message-revealed");
            });
        }, 420);
    });

    window.addEventListener("resize", () => {
        if (gaaraScroll.classList.contains("open")) {
            updateScrollHeight(scrollPaperInner.offsetHeight);
        }
    });
}

// ==========================================
// GAARA'S SAND - CANVAS PARTICLE ANIMATION
// ==========================================

let gaaraSandFrame = null;

// ==========================================
// GAARA'S SAND - PARTICLE ANIMATION
// ==========================================

function startGaaraSand() {

    const canvas = document.getElementById("gaara-sand-canvas");

    if (!canvas) {
        console.warn("No se encontró el Canvas de arena.");
        return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Evitar animaciones duplicadas
    if (gaaraSandFrame !== null) {
        cancelAnimationFrame(gaaraSandFrame);
        gaaraSandFrame = null;
    }

    // Dimensiones del Canvas
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 450;
    const height = rect.height || 450;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    ctx.setTransform(
        pixelRatio, 0,
        0, pixelRatio,
        0, 0
    );

    // Origen: centro del Canvas (coincide con el sello de Gaara)
    const originX = width * 0.5;
    const originY = height * 0.5;

    // Configuración de la arena
    const emissionDuration = 1.3;
    const emissionRate = 950;
    const maxParticles = 1500;

    const particles = [];

    const colors = [
        "#b8793e",
        "#c58b4f",
        "#d6a46a",
        "#e2b779",
        "#edca91",
        "#f2d8a4"
    ];

    let elapsed = 0;
    let lastTime = 0;
    let emissionAccumulator = 0;

    // Número aleatorio
    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    // Crear granos individuales desde el sello
    function createParticle() {

        const spawnAngle = random(0, Math.PI * 2);
        const spawnRadius = random(0, 56);
        const moveAngle = spawnAngle + random(-0.45, 0.45);
        const speed = random(1.1, 3.2);

        particles.push({

            x: originX + Math.cos(spawnAngle) * spawnRadius,
            y: originY + Math.sin(spawnAngle) * spawnRadius,

            vx: Math.cos(moveAngle) * speed + random(0.25, 0.9),
            vy: Math.sin(moveAngle) * speed - random(0.15, 0.55),

            size: Math.random() < 0.22
                ? random(1.8, 2.8)
                : random(0.8, 1.8),

            color: colors[
                Math.floor(Math.random() * colors.length)
            ],

            opacity: random(0.75, 1),

            age: 0,
            life: random(1.1, 2.1),

            phase: random(0, Math.PI * 2),
            swirl: random(0.7, 1.4)
        });
    }

    // ======================================
    // ANIMACIÓN PRINCIPAL
    // ======================================

    function animate(time) {

        if (!lastTime) lastTime = time;

        const delta = Math.min(time - lastTime, 32);
        lastTime = time;

        const step = delta / 16.667;

        elapsed += delta / 1000;

        ctx.clearRect(0, 0, width, height);

        // Emisión de arena
        if (elapsed < emissionDuration) {

            emissionAccumulator += emissionRate * (delta / 1000);

            while (
                emissionAccumulator >= 1 &&
                particles.length < maxParticles
            ) {
                createParticle();
                emissionAccumulator--;
            }
        }

        let aliveParticles = 0;

        // Movimiento y dibujo de los granos
        for (let i = particles.length - 1; i >= 0; i--) {

            const p = particles[i];

            p.age += delta / 1000;

            if (p.age >= p.life) {
                particles.splice(i, 1);
                continue;
            }

            // Ondulación natural de la corriente
            p.vy += Math.sin(
                elapsed * 5 + p.phase
            ) * 0.035 * p.swirl * step;

            // Movimiento lateral suave
            p.vx += Math.cos(
                elapsed * 4 + p.phase
            ) * 0.012 * step;

            // Gravedad
            p.vy += 0.009 * step;

            // Resistencia del aire
            p.vx *= 0.998;
            p.vy *= 0.998;

            // Actualizar posición
            p.x += p.vx * step;
            p.y += p.vy * step;

            // Desvanecimiento progresivo
            const progress = p.age / p.life;

            const fadeIn = Math.min(1, p.age / 0.07);
            const fadeOut = Math.pow(1 - progress, 1.25);

            ctx.globalAlpha = p.opacity * fadeIn * fadeOut;

            // Dibujar cada grano
            ctx.fillStyle = p.color;

            ctx.beginPath();

            ctx.arc(
                p.x,
                p.y,
                p.size,
                0,
                Math.PI * 2
            );

            ctx.fill();

            aliveParticles++;
        }

        ctx.globalAlpha = 1;

        // Mantener la animación hasta que desaparezca el último grano
        if (elapsed < emissionDuration || aliveParticles > 0) {

            gaaraSandFrame = requestAnimationFrame(animate);

        } else {

            ctx.clearRect(0, 0, width, height);
            gaaraSandFrame = null;

        }

    } // Cierra animate()

    // Iniciar animación
    gaaraSandFrame = requestAnimationFrame(animate);

} // Cierra startGaaraSand()

// ======================================================
// GAARA CHARACTER SAND MANIPULATION (DESDE LA CALABAZA)
// ======================================================

(function initGaaraCharacterSand() {
    const scene = document.getElementById("gift-scene");
    const gaaraImg = document.querySelector(".gaara-character");
    const backCanvas = document.getElementById("gaara-character-sand-back");
    const frontCanvas = document.getElementById("gaara-character-sand-front");

    if (!scene || !gaaraImg || !backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext("2d");
    const frontCtx = frontCanvas.getContext("2d");
    if (!backCtx || !frontCtx) return;

    // Abertura exacta de la calabaza dentro de imagesgaara_character.png (1070x1470)
    const GOURD_ORIGIN = { u: 0.805, v: 0.559 };

    // Corrientes orgánicas asimétricas que nacen en la calabaza y rodean a Gaara sin tapar su rostro
    const streams = [
        {
            layer: "front",
            cycle: 14.5,
            offset: 0,
            baseWidth: 28,
            waveAmp: 0.026,
            waveFreq: 10.5,
            waveSpeed: 1.7,
            seed: 0.4,
            points: [
                GOURD_ORIGIN,
                { u: 0.71, v: 0.50 },
                { u: 0.56, v: 0.56 },
                { u: 0.36, v: 0.48 },
                { u: 0.22, v: 0.34 },
                { u: 0.24, v: 0.19 }
            ]
        },
        {
            layer: "back",
            cycle: 16.0,
            offset: 1.8,
            baseWidth: 32,
            waveAmp: 0.028,
            waveFreq: 9.0,
            waveSpeed: 1.5,
            seed: 1.9,
            points: [
                GOURD_ORIGIN,
                { u: 0.77, v: 0.43 },
                { u: 0.69, v: 0.27 },
                { u: 0.51, v: 0.14 },
                { u: 0.30, v: 0.09 },
                { u: 0.19, v: 0.16 }
            ]
        },
        {
            layer: "front",
            cycle: 15.5,
            offset: 3.6,
            baseWidth: 24,
            waveAmp: 0.024,
            waveFreq: 11.2,
            waveSpeed: 1.85,
            seed: 3.4,
            points: [
                GOURD_ORIGIN,
                { u: 0.67, v: 0.63 },
                { u: 0.47, v: 0.70 },
                { u: 0.29, v: 0.61 },
                { u: 0.19, v: 0.49 },
                { u: 0.26, v: 0.38 }
            ]
        },
        {
            layer: "back",
            cycle: 17.0,
            offset: 5.2,
            baseWidth: 26,
            waveAmp: 0.025,
            waveFreq: 9.6,
            waveSpeed: 1.6,
            seed: 5.1,
            points: [
                GOURD_ORIGIN,
                { u: 0.85, v: 0.47 },
                { u: 0.90, v: 0.31 },
                { u: 0.80, v: 0.15 },
                { u: 0.63, v: 0.06 },
                { u: 0.43, v: 0.08 }
            ]
        }
    ];

    // Pequeñas masas irregulares de arena controladas mentalmente
    const floatingMasses = [
        { layer: "front", u: 0.22, v: 0.37, size: 26, speed: 0.85, phase: 0.5 },
        { layer: "front", u: 0.30, v: 0.62, size: 22, speed: 0.95, phase: 2.3 },
        { layer: "back", u: 0.25, v: 0.16, size: 25, speed: 0.78, phase: 4.1 },
        { layer: "back", u: 0.79, v: 0.11, size: 24, speed: 0.90, phase: 5.4 }
    ];

    const sandColors = [
        "#5f3a1c",
        "#86562b",
        "#a6743e",
        "#c19256",
        "#d4ae76",
        "#e4c798"
    ];

    const looseGrains = [];
    const maxLooseGrains = 260;

    // Partículas activas con turbulencia que se desprenden y vuelven a integrarse al flujo
    const streamParticles = [];
    for (let s = 0; s < streams.length; s++) {
        for (let i = 0; i < 90; i++) {
            streamParticles.push({
                streamIdx: s,
                t: Math.random(),
                speed: 0.045 + Math.random() * 0.055,
                latOffset: (Math.random() - 0.5) * 0.6,
                latVel: 0,
                phase: Math.random() * Math.PI * 2,
                detachCycle: 2.4 + Math.random() * 3.2,
                size: 0.9 + Math.pow(Math.random(), 1.4) * 2.1,
                colorIdx: Math.floor(Math.random() * sandColors.length),
                alpha: 0.48 + Math.random() * 0.44
            });
        }
    }

    let animFrame = null;
    let sceneStartTime = null;
    let lastTime = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    function resizeCanvases() {
        const rect = scene.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width || window.innerWidth));
        height = Math.max(1, Math.round(rect.height || window.innerHeight));
        dpr = Math.min(window.devicePixelRatio || 1, 2);

        [backCanvas, frontCanvas].forEach((c) => {
            c.width = Math.round(width * dpr);
            c.height = Math.round(height * dpr);
        });

        backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function catmullRom(p0, p1, p2, p3, t) {
        const t2 = t * t;
        const t3 = t2 * t;
        return 0.5 * (
            (2 * p1) +
            (-p0 + p2) * t +
            (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
            (-p0 + 3 * p1 - 3 * p2 + p3) * t3
        );
    }

    function sampleSpline(points, t) {
        const clamped = Math.max(0, Math.min(1, t));
        const segments = points.length - 1;
        const scaled = clamped * segments;
        const i = Math.min(segments - 1, Math.floor(scaled));
        const localT = scaled - i;

        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];

        const u = catmullRom(p0.u, p1.u, p2.u, p3.u, localT);
        const v = catmullRom(p0.v, p1.v, p2.v, p3.v, localT);

        const dt = 0.01;
        const nextT = Math.min(1, localT + dt);
        const prevT = Math.max(0, localT - dt);
        const du = catmullRom(p0.u, p1.u, p2.u, p3.u, nextT) - catmullRom(p0.u, p1.u, p2.u, p3.u, prevT);
        const dv = catmullRom(p0.v, p1.v, p2.v, p3.v, nextT) - catmullRom(p0.v, p1.v, p2.v, p3.v, prevT);
        const len = Math.hypot(du, dv) || 1;

        return { u, v, nu: -dv / len, nv: du / len };
    }

    function computeStreamProgress(stream, elapsed) {
        const localTime = elapsed - stream.offset;
        if (localTime < 0) return null;

        const p = (localTime % stream.cycle) / stream.cycle;
        let head = 0;
        let tail = 0;
        let alpha = 1;

        if (p < 0.44) {
            // Emerge progresivamente desde la boca de la calabaza
            const k = p / 0.44;
            head = 0.05 + 0.95 * (1 - Math.pow(1 - k, 2.2));
            tail = 0;
            alpha = Math.min(1, k * 2.2);
        } else if (p < 0.70) {
            // Corriente completa ondulando alrededor de Gaara
            head = 1;
            tail = ((p - 0.44) / 0.26) * 0.16;
            alpha = 1;
        } else {
            // Se dispersa suavemente desde la base hacia la punta
            const k = (p - 0.70) / 0.30;
            head = 1;
            tail = 0.16 + 0.84 * Math.pow(k, 1.35);
            alpha = 1 - Math.pow(k, 1.5);
        }

        if (head - tail < 0.03 || alpha <= 0.02) return null;
        return { head, tail, alpha };
    }

    function toCanvasXY(u, v, gaaraRect, sceneRect) {
        return {
            x: (gaaraRect.left - sceneRect.left) + u * gaaraRect.width,
            y: (gaaraRect.top - sceneRect.top) + v * gaaraRect.height
        };
    }

    function spawnGrain(layer, x, y, vx, vy, size, life) {
        if (looseGrains.length >= maxLooseGrains) return;
        looseGrains.push({
            layer,
            x,
            y,
            vx,
            vy,
            size,
            age: 0,
            life,
            phase: Math.random() * Math.PI * 2,
            color: sandColors[Math.floor(Math.random() * sandColors.length)]
        });
    }

    function pseudoHash(n) {
        const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
    }

    function computeTurbulentPoint(stream, t, elapsed) {
        const sample = sampleSpline(stream.points, t);
        const env = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.9);
        const wave =
            Math.sin(t * stream.waveFreq - elapsed * stream.waveSpeed + stream.seed) * stream.waveAmp * env +
            Math.cos(t * stream.waveFreq * 2.1 - elapsed * stream.waveSpeed * 1.45 + stream.seed * 1.3) * stream.waveAmp * 0.42 * env +
            Math.sin(t * 27 - elapsed * 2.9 + stream.seed * 2.7) * 0.0055 * env;
        return {
            u: sample.u + sample.nu * wave,
            v: sample.v + sample.nv * wave,
            nu: sample.nu,
            nv: sample.nv
        };
    }

    function drawVolumetricStream(ctx, stream, progress, elapsed, gaaraRect, sceneRect) {
        const steps = 92;
        const scaleFactor = Math.max(0.65, gaaraRect.width / 820);
        const span = progress.head - progress.tail;
        const nodes = [];

        for (let i = 0; i <= steps; i++) {
            const frac = i / steps;
            const t = progress.tail + frac * span;
            const sample = computeTurbulentPoint(stream, t, elapsed);
            const pt = toCanvasXY(sample.u, sample.v, gaaraRect, sceneRect);

            const edgeTaper = Math.sin(frac * Math.PI);
            const gourdTaper = Math.min(1, 0.24 + t * 1.45);
            // Variación irregular del grosor para romper la apariencia rígida
            const pinch =
                0.70 +
                0.35 * Math.sin(t * 14 - elapsed * 1.85 + stream.seed) +
                0.22 * Math.cos(t * 27 - elapsed * 2.6 + stream.seed * 1.9);
            const radius = stream.baseWidth * scaleFactor * (0.24 + 0.92 * Math.pow(edgeTaper, 0.48)) * gourdTaper * Math.max(0.32, pinch);

            nodes.push({ x: pt.x, y: pt.y, nu: sample.nu, nv: sample.nv, r: radius, t, frac });
        }

        // Emisión continua de granos sueltos que se desprenden hacia el aire
        if (Math.random() < 0.9 && nodes.length > 6) {
            const pickIdx = Math.floor(nodes.length * (0.2 + Math.random() * 0.8));
            const n = nodes[pickIdx];
            const scatter = (Math.random() - 0.5) * n.r * 2.4;
            spawnGrain(
                stream.layer,
                n.x + n.nu * scatter,
                n.y + n.nv * scatter,
                (Math.random() - 0.5) * 0.65,
                -0.25 - Math.random() * 0.55,
                (0.9 + Math.random() * 1.9) * scaleFactor,
                1.3 + Math.random() * 1.6
            );
        }

        // 1. Nubes suaves e irregulares de arena suelta (sin contorno sólido de cuerda)
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const h1 = pseudoHash(i * 13.7 + stream.seed * 19.1);
            const h2 = pseudoHash(i * 23.3 + stream.seed * 7.4);

            // Pequeños parches irregulares de densidad variable (no círculo uniforme)
            const puffShift = (h1 - 0.5) * n.r * 0.75 + Math.sin(elapsed * 2.1 + i * 0.45) * n.r * 0.22;
            const px = n.x + n.nu * puffShift;
            const py = n.y + n.nv * puffShift;
            const puffR = n.r * (0.62 + h2 * 0.58);

            const edgeFade = Math.sin(Math.min(1, Math.max(0.04, n.frac)) * Math.PI);
            const puffAlpha = (0.12 + h1 * 0.14) * edgeFade * progress.alpha;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(Math.atan2(n.nv, n.nu) + (h2 - 0.5) * 0.8);
            ctx.globalAlpha = puffAlpha;
            ctx.fillStyle = h1 < 0.35 ? "#7a4a21" : h1 < 0.78 ? "#bd8748" : "#d9b072";
            ctx.beginPath();
            ctx.ellipse(0, 0, puffR * 0.78, puffR * 1.28, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.globalAlpha = 1;

        // 2. Cientos de granos irregulares con turbulencia y bordes muy deshechos
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const clumpFactor = 0.72 + 0.52 * Math.sin(n.t * 23 - elapsed * 2.0 + stream.seed * 2.1);
            const grainsHere = Math.max(7, Math.round(13 * clumpFactor));

            for (let g = 0; g < grainsHere; g++) {
                const seedBase = i * 31.7 + g * 17.3 + stream.seed * 97.1;
                const h1 = pseudoHash(seedBase);
                const h2 = pseudoHash(seedBase + 5.2);
                const h3 = pseudoHash(seedBase + 11.8);
                const h4 = pseudoHash(seedBase + 19.4);

                // Dispersión amplia en bordes para que la arena parezca suelta en el aire
                const lateralBias = ((h1 + h2) * 0.5 - 0.5) * 3.1;
                const alongJitter = (h4 - 0.5) * 18 * scaleFactor;
                const driftPhase = elapsed * (0.95 + h2 * 1.8) + h1 * 6.283;
                const turbRadius = (2.2 + h3 * 5.4) * scaleFactor;
                const driftX = Math.cos(driftPhase) * turbRadius;
                const driftY = Math.sin(driftPhase * 0.88 + h2 * 2) * turbRadius;

                const tx = -n.nv;
                const ty = n.nu;

                const gx = n.x + n.nu * (n.r * lateralBias) + tx * alongJitter + driftX;
                const gy = n.y + n.nv * (n.r * lateralBias) + ty * alongJitter + driftY;

                const grainSize = (0.8 + Math.pow(h3, 1.35) * 2.3) * scaleFactor;

                let colorIdx = Math.floor(h1 * sandColors.length);
                if (lateralBias < -0.35) {
                    colorIdx = Math.floor(h2 * 2);
                } else if (Math.abs(lateralBias) < 0.3 && h4 > 0.35) {
                    colorIdx = 3 + Math.floor(h2 * 3);
                }

                const edgeFade = Math.sin(Math.min(1, Math.max(0.04, n.frac)) * Math.PI);
                const radialFade = Math.abs(lateralBias) > 1.0 ? 0.52 : 1;
                const grainAlpha = (0.44 + h4 * 0.46) * (0.42 + 0.58 * edgeFade) * radialFade * progress.alpha;

                ctx.globalAlpha = grainAlpha;
                ctx.fillStyle = sandColors[colorIdx % sandColors.length];

                if (h2 > 0.48) {
                    ctx.fillRect(gx - grainSize * 0.55, gy - grainSize * 0.5, grainSize * 1.3, grainSize * 1.05);
                } else {
                    ctx.beginPath();
                    ctx.arc(gx, gy, grainSize, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    function updateAndDrawStreamParticles(delta, elapsed, streamProgressList, gaaraRect, sceneRect) {
        const dt = delta / 1000;
        const scaleFactor = Math.max(0.65, gaaraRect.width / 820);

        for (let i = 0; i < streamParticles.length; i++) {
            const p = streamParticles[i];
            const stream = streams[p.streamIdx];
            const prog = streamProgressList[p.streamIdx];
            if (!prog) continue;

            // Avanza siguiendo el flujo de su corriente
            p.t += p.speed * dt;
            if (p.t > prog.head || p.t < prog.tail) {
                p.t = prog.tail + Math.random() * Math.max(0.05, prog.head - prog.tail) * 0.65;
                p.latOffset = (Math.random() - 0.5) * 0.4;
                p.latVel = 0;
            }

            // Oscilación: se desprende del flujo, flota con turbulencia y vuelve a integrarse
            const detachWave = Math.sin(elapsed * (Math.PI * 2 / p.detachCycle) + p.phase);
            const targetOffset = detachWave > 0.25
                ? Math.sign(Math.sin(p.phase * 3.1)) * (1.2 + detachWave * 1.4) // se separa temporalmente
                : Math.sin(elapsed * 1.6 + p.phase) * 0.45; // vuelve al centro de la corriente

            p.latVel += (targetOffset - p.latOffset) * 2.4 * dt;
            p.latVel *= 0.92;
            p.latOffset += p.latVel;

            const sample = computeTurbulentPoint(stream, p.t, elapsed);
            const pt = toCanvasXY(sample.u, sample.v, gaaraRect, sceneRect);
            const spread = stream.baseWidth * scaleFactor * p.latOffset;
            const gx = pt.x + sample.nu * spread + Math.cos(elapsed * 2.5 + p.phase) * 3.5 * scaleFactor;
            const gy = pt.y + sample.nv * spread + Math.sin(elapsed * 2.2 + p.phase) * 3.5 * scaleFactor;

            const span = Math.max(0.05, prog.head - prog.tail);
            const localFrac = (p.t - prog.tail) / span;
            const edgeFade = Math.sin(Math.min(1, Math.max(0.04, localFrac)) * Math.PI);

            const targetCtx = stream.layer === "back" ? backCtx : frontCtx;
            targetCtx.globalAlpha = p.alpha * edgeFade * prog.alpha;
            targetCtx.fillStyle = sandColors[p.colorIdx];
            targetCtx.fillRect(gx, gy, p.size * scaleFactor, p.size * scaleFactor);
        }
        backCtx.globalAlpha = 1;
        frontCtx.globalAlpha = 1;
    }

    function drawSandMass(ctx, mass, elapsed, gaaraRect, sceneRect) {
        const appear = Math.min(1, Math.max(0, (elapsed - 2.4) / 2.2));
        if (appear <= 0.01) return;

        const scaleFactor = Math.max(0.65, gaaraRect.width / 820);
        const center = toCanvasXY(mass.u, mass.v, gaaraRect, sceneRect);
        const cx = center.x + Math.sin(elapsed * mass.speed + mass.phase) * 11 * scaleFactor;
        const cy = center.y + Math.cos(elapsed * mass.speed * 0.8 + mass.phase) * 9 * scaleFactor;
        const r = mass.size * scaleFactor * (0.92 + 0.1 * Math.sin(elapsed * 1.3 + mass.phase));

        // Volutas asimétricas suaves (evitando círculos cerrados rígidos)
        for (let k = 0; k < 4; k++) {
            const ang = elapsed * (0.45 + k * 0.14) + mass.phase + k * 1.55;
            const lx = cx + Math.cos(ang) * r * 0.42;
            const ly = cy + Math.sin(ang * 1.15) * r * 0.28;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(ang * 0.7);
            ctx.globalAlpha = (k < 2 ? 0.22 : 0.18) * appear;
            ctx.fillStyle = k < 2 ? "#7a4c24" : "#bf874a";
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 0.65, r * 0.34, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Enjambre de granos sueltos formando la masa controlada por Gaara
        const grainCount = 115;
        for (let g = 0; g < grainCount; g++) {
            const h1 = pseudoHash(g * 19.3 + mass.phase * 41.7);
            const h2 = pseudoHash(g * 37.1 + mass.phase * 13.9);
            const h3 = pseudoHash(g * 53.7 + mass.phase * 7.3);

            const orbitSpeed = 0.4 + h1 * 0.85;
            const ang = elapsed * orbitSpeed + h2 * Math.PI * 2;
            const stretchX = 1.25 + 0.3 * Math.sin(elapsed * 0.9 + mass.phase);
            const stretchY = 0.78 + 0.22 * Math.cos(elapsed * 1.1 + mass.phase);
            const dist = r * Math.pow(h3, 0.65) * 1.45;

            const gx = cx + Math.cos(ang) * dist * stretchX + Math.sin(elapsed * 2.1 + g) * 2.5;
            const gy = cy + Math.sin(ang * 0.92 + h1) * dist * stretchY + Math.cos(elapsed * 1.9 + g) * 2.5;
            const grainSize = (0.85 + h2 * 1.9) * scaleFactor;

            const colorIdx = gy > cy + r * 0.15
                ? Math.floor(h1 * 3)
                : Math.min(sandColors.length - 1, 2 + Math.floor(h1 * 4));

            ctx.globalAlpha = (0.42 + (1 - h3 * 0.55) * 0.48) * appear;
            ctx.fillStyle = sandColors[colorIdx];

            if (h3 > 0.54) {
                ctx.fillRect(gx - grainSize * 0.5, gy - grainSize * 0.5, grainSize * 1.25, grainSize);
            } else {
                ctx.beginPath();
                ctx.arc(gx, gy, grainSize, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;

        if (Math.random() < 0.3) {
            spawnGrain(
                mass.layer,
                cx + (Math.random() - 0.5) * r * 1.4,
                cy + (Math.random() - 0.5) * r * 1.1,
                (Math.random() - 0.5) * 0.42,
                -0.2 - Math.random() * 0.35,
                (0.85 + Math.random() * 1.3) * scaleFactor,
                1.2 + Math.random() * 1.2
            );
        }
    }

    function updateAndDrawGrains(delta, elapsed) {
        const step = delta / 16.667;
        for (let i = looseGrains.length - 1; i >= 0; i--) {
            const g = looseGrains[i];
            g.age += delta / 1000;
            if (g.age >= g.life) {
                looseGrains.splice(i, 1);
                continue;
            }

            g.vx += Math.cos(elapsed * 2.4 + g.phase) * 0.015 * step;
            g.vy += Math.sin(elapsed * 2.0 + g.phase) * 0.012 * step - 0.004 * step;
            g.x += g.vx * step;
            g.y += g.vy * step;

            const prog = g.age / g.life;
            const alpha = Math.min(1, g.age / 0.15) * Math.pow(1 - prog, 1.4) * 0.85;
            const targetCtx = g.layer === "back" ? backCtx : frontCtx;

            targetCtx.globalAlpha = alpha;
            targetCtx.fillStyle = g.color;
            targetCtx.beginPath();
            targetCtx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
            targetCtx.fill();
        }
        backCtx.globalAlpha = 1;
        frontCtx.globalAlpha = 1;
    }

    function render(time) {
        if (!scene.classList.contains("active")) {
            animFrame = null;
            return;
        }

        if (sceneStartTime === null) sceneStartTime = time;
        if (!lastTime) lastTime = time;
        const delta = Math.min(time - lastTime, 34);
        lastTime = time;
        const elapsed = (time - sceneStartTime) / 1000;

        if (!width || !height) resizeCanvases();

        backCtx.clearRect(0, 0, width, height);
        frontCtx.clearRect(0, 0, width, height);

        const sceneRect = scene.getBoundingClientRect();
        const gaaraRect = gaaraImg.getBoundingClientRect();

        if (gaaraRect.width > 0 && gaaraRect.height > 0) {
            // Pequeña emisión de granos naciendo directamente en la boca de la calabaza
            const mouth = toCanvasXY(GOURD_ORIGIN.u, GOURD_ORIGIN.v, gaaraRect, sceneRect);
            if (Math.random() < 0.65) {
                spawnGrain(
                    "front",
                    mouth.x + (Math.random() - 0.5) * 14,
                    mouth.y + (Math.random() - 0.5) * 8,
                    -0.25 + (Math.random() - 0.5) * 0.45,
                    -0.35 - Math.random() * 0.45,
                    0.8 + Math.random() * 1.4,
                    1.1 + Math.random() * 1.0
                );
            }

            // Dibujar corrientes detrás y delante de Gaara
            const progressList = streams.map((s) => computeStreamProgress(s, elapsed));
            for (let i = 0; i < streams.length; i++) {
                const progress = progressList[i];
                if (!progress) continue;
                const stream = streams[i];
                const ctx = stream.layer === "back" ? backCtx : frontCtx;
                drawVolumetricStream(ctx, stream, progress, elapsed, gaaraRect, sceneRect);
            }

            // Partículas que se desprenden, flotan y regresan a la corriente
            updateAndDrawStreamParticles(delta, elapsed, progressList, gaaraRect, sceneRect);

            // Dibujar masas de arena flotantes
            for (const mass of floatingMasses) {
                const ctx = mass.layer === "back" ? backCtx : frontCtx;
                drawSandMass(ctx, mass, elapsed, gaaraRect, sceneRect);
            }

            updateAndDrawGrains(delta, elapsed);
        }

        animFrame = requestAnimationFrame(render);
    }

    function startCharacterSand() {
        resizeCanvases();
        if (animFrame !== null) return;
        sceneStartTime = null;
        lastTime = 0;
        looseGrains.length = 0;
        animFrame = requestAnimationFrame(render);
    }

    window.addEventListener("resize", () => {
        if (scene.classList.contains("active")) {
            resizeCanvases();
        }
    });

    const observer = new MutationObserver(() => {
        if (scene.classList.contains("active")) {
            startCharacterSand();
        } else if (animFrame !== null) {
            cancelAnimationFrame(animFrame);
            animFrame = null;
        }
    });

    observer.observe(scene, { attributes: true, attributeFilter: ["class"] });

    if (scene.classList.contains("active")) {
        startCharacterSand();
    }
})();

// ==========================================
// MENU BLINDBOX - NARUTO CHAKRA AURA, OPENING & SEQUENCE
// ==========================================

(() => {
    const BLINDBOX_ITEMS = [
        {
            src: "images/blindbox/hiruzen_delux.png",
            alt: "Carta Legendaria de Hiruzen Sarutobi",
            isCard: true,
            caption: "¡Felicidades! Ganaste a tu personaje fav, bueno aparte de Mamá Coco JAJAJAJA.",
            captionMode: "hiruzen"
        },
        {
            src: "images/blindbox/meme_01.jpg",
            alt: "Sorpresa del sobre 1",
            isCard: false,
            caption: "",
            captionMode: "none"
        },
        {
            src: "images/blindbox/meme_02.jpg",
            alt: "Sorpresa del sobre 2",
            isCard: false,
            caption: "JAJAJAJAJA",
            captionMode: "laugh"
        },
        {
            src: "images/blindbox/meme_03.jpg",
            alt: "Sorpresa del sobre 3",
            isCard: false,
            caption: "you be like:",
            captionMode: "angry"
        }
    ];

    const menuSceneEl = document.getElementById("menu-scene");
    const blindbox = document.getElementById("menu-blindbox");
    const canvas = document.getElementById("blindbox-chakra-canvas");
    const promptEl = blindbox ? blindbox.querySelector(".blindbox-prompt") : null;
    const backdropEl = document.getElementById("blindbox-backdrop");
    const sequenceEl = document.getElementById("blindbox-sequence");
    const seqImgEl = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-img") : null;
    const seqStageEl = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-stage") : null;
    const seqCaptionEl = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-caption") : null;
    const seqCounterEl = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-counter") : null;
    const seqDotsEl = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-dots") : null;
    const seqPrevBtn = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-prev") : null;
    const seqNextBtn = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-next") : null;
    const seqCloseBtn = sequenceEl ? sequenceEl.querySelector(".blindbox-seq-close") : null;
    const revealEl = sequenceEl ? sequenceEl.querySelector(".blindbox-code-reveal") : null;
    const revealCanvas = sequenceEl ? sequenceEl.querySelector(".blindbox-reveal-canvas") : null;
    const revealCloseBtn = sequenceEl ? sequenceEl.querySelector(".blindbox-reveal-close") : null;
    const copyCodeBtn = sequenceEl ? sequenceEl.querySelector(".blindbox-copy-btn") : null;
    const revealCtx = revealCanvas ? revealCanvas.getContext("2d") : null;

    if (!menuSceneEl || !blindbox || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrame = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let elapsed = 0;

    let isHovered = false;
    let isNear = false;
    let isTouchEngaged = false;
    let isSelected = false;
    let isOpening = false;
    let isSequenceOpen = false;
    let isCodeRevealOpen = false;
    let currentSeqIndex = 0;
    let swapTimerId = null;
    let copyResetTimerId = null;
    let revealAnimFrame = null;
    let revealLastTime = 0;
    let revealWidth = 0;
    let revealHeight = 0;
    const revealTimers = [];
    const revealParticles = [];

    const openingTimers = [];

    let currentEnergy = 1;
    let targetEnergy = 1;
    let burstStrength = 0;
    let concentratePull = 0;
    let tearVentIntensity = 0;

    let targetTiltX = 0;
    let targetTiltY = 0;
    let targetShiftX = 0;
    let targetShiftY = 0;
    let curTiltX = 0;
    let curTiltY = 0;
    let curShiftX = 0;
    let curShiftY = 0;

    const motes = [];
    const wisps = [];
    const autumnLeaves = [];
    let nextLeafSpawn = 1.4;
    let touchStartX = null;

    // Preload sequence images quietly so there is no pop-in during card emergence
    BLINDBOX_ITEMS.forEach((item) => {
        const pre = new Image();
        pre.src = item.src;
    });

    function clearOpeningTimers() {
        while (openingTimers.length > 0) {
            clearTimeout(openingTimers.pop());
        }
    }

    function scheduleOpeningStep(fn, delay) {
        const id = setTimeout(fn, delay);
        openingTimers.push(id);
        return id;
    }

    function syncCanvasSize() {
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnMote(initial = false, fromTear = false) {
        const packW = width * 0.4;
        const packH = height * 0.465;
        if (fromTear) {
            return {
                x: width * 0.5 + (Math.random() - 0.5) * packW * 0.85,
                y: height * 0.5 - packH * 0.32 + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 44,
                vy: -(48 + Math.random() * 64),
                size: 1.8 + Math.random() * 2.8,
                life: 0,
                maxLife: 0.9 + Math.random() * 0.75,
                phase: Math.random() * Math.PI * 2,
                hue: Math.random() < 0.55 ? "yellow" : "gold"
            };
        }
        const angle = Math.random() * Math.PI * 2;
        const rx = packW * (0.46 + Math.random() * 0.34);
        const ry = packH * (0.42 + Math.random() * 0.28);
        return {
            x: width * 0.5 + Math.cos(angle) * rx,
            y: height * 0.5 + Math.sin(angle) * ry * 0.8 + (initial ? (Math.random() - 0.5) * 45 : 18),
            vx: (Math.random() - 0.5) * 14,
            vy: -(22 + Math.random() * 28),
            size: 1.4 + Math.random() * 2.5,
            life: initial ? Math.random() * 1.4 : 0,
            maxLife: 1.4 + Math.random() * 1.2,
            phase: Math.random() * Math.PI * 2,
            hue: Math.random() < 0.45 ? "gold" : Math.random() < 0.78 ? "orange" : "yellow"
        };
    }

    function spawnWisp(initial = false) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const packW = width * 0.4;
        const packH = height * 0.465;
        const yBias = (Math.random() - 0.35) * packH * 0.9;
        return {
            side,
            x: width * 0.5 + side * packW * (0.45 + Math.random() * 0.14),
            y: height * 0.5 + yBias,
            height: 22 + Math.random() * 28,
            width: 5 + Math.random() * 6,
            curve: side * (6 + Math.random() * 10),
            speed: 24 + Math.random() * 18,
            life: initial ? Math.random() * 1.1 : 0,
            maxLife: 1.05 + Math.random() * 0.75,
            phase: Math.random() * Math.PI * 2
        };
    }

    function spawnAutumnLeaf() {
        const fromLeft = Math.random() < 0.65;
        const packW = width * 0.4;
        const packH = height * 0.465;
        return {
            x: width * 0.5 + (fromLeft ? -packW * 1.05 : packW * 1.05),
            y: height * 0.5 + (Math.random() - 0.75) * packH * 0.95,
            vx: (fromLeft ? 1 : -1) * (24 + Math.random() * 22),
            vy: 14 + Math.random() * 16,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.1,
            size: 4.5 + Math.random() * 3.5,
            swayPhase: Math.random() * Math.PI * 2,
            color: Math.random() < 0.55 ? "#c84624" : "#e28a2c",
            life: 0,
            maxLife: 2.6 + Math.random() * 1.2
        };
    }

    function initParticles() {
        motes.length = 0;
        wisps.length = 0;
        autumnLeaves.length = 0;
        for (let i = 0; i < 28; i++) motes.push(spawnMote(true));
        for (let i = 0; i < 14; i++) wisps.push(spawnWisp(true));
    }

    function updateEngagementState() {
        const engaged = isHovered || isTouchEngaged;
        blindbox.classList.toggle("is-near", isNear && !engaged && !isOpening);
        blindbox.classList.toggle("is-engaged", engaged && !isOpening);
        blindbox.classList.toggle("is-selected", isSelected && !isOpening);
        blindbox.setAttribute("aria-pressed", isSelected || isOpening ? "true" : "false");

        if (!isOpening && !isSequenceOpen) {
            blindbox.dataset.blindboxState = isSelected ? "prepared" : engaged ? "engaged" : "idle";
        }

        if (promptEl) {
            promptEl.textContent = "¿Abrir?";
        }

        if (isOpening) {
            targetEnergy = 1.95;
        } else if (isSelected) {
            targetEnergy = engaged ? 1.62 : 1.38;
        } else if (engaged) {
            targetEnergy = 1.48;
        } else if (isNear) {
            targetEnergy = 1.24;
        } else {
            targetEnergy = 1.0;
        }
    }

    function renderSequenceDots() {
        if (!seqDotsEl) return;
        seqDotsEl.innerHTML = "";
        BLINDBOX_ITEMS.forEach((_, idx) => {
            const dot = document.createElement("span");
            dot.className = "blindbox-seq-dot" + (idx === currentSeqIndex ? " active" : "");
            seqDotsEl.appendChild(dot);
        });
    }

    function applySequenceCaption(item) {
        if (!seqCaptionEl) return;
        seqCaptionEl.style.animation = "none";
        void seqCaptionEl.offsetWidth;
        seqCaptionEl.style.animation = "";
        seqCaptionEl.textContent = item.caption || "";
        seqCaptionEl.dataset.captionMode = item.captionMode || "none";
    }

    function showSequenceItem(index) {
        if (!sequenceEl || !seqImgEl) return;
        const clamped = Math.max(0, Math.min(BLINDBOX_ITEMS.length - 1, index));
        currentSeqIndex = clamped;
        const item = BLINDBOX_ITEMS[clamped];

        if (swapTimerId !== null) {
            clearTimeout(swapTimerId);
            swapTimerId = null;
        }

        if (seqCaptionEl) {
            seqCaptionEl.dataset.captionMode = "none";
            seqCaptionEl.textContent = "";
        }

        seqImgEl.classList.add("is-swapping");
        swapTimerId = setTimeout(() => {
            swapTimerId = null;
            seqImgEl.src = item.src;
            seqImgEl.alt = item.alt;
            seqImgEl.classList.toggle("is-foil-card", item.isCard);
            if (seqStageEl) {
                seqStageEl.classList.toggle("is-foil-card", item.isCard);
            }
            applySequenceCaption(item);
            requestAnimationFrame(() => {
                seqImgEl.classList.remove("is-swapping");
            });
        }, 120);

        if (seqCounterEl) {
            seqCounterEl.textContent = `${clamped + 1} / ${BLINDBOX_ITEMS.length}`;
        }
        if (seqPrevBtn) {
            seqPrevBtn.disabled = clamped === 0;
        }
        if (seqNextBtn) {
            seqNextBtn.textContent = "Siguiente";
        }
        renderSequenceDots();
    }

    function clearRevealTimers() {
        while (revealTimers.length > 0) {
            clearTimeout(revealTimers.pop());
        }
    }

    function stopRevealParticles() {
        if (revealAnimFrame !== null) {
            cancelAnimationFrame(revealAnimFrame);
            revealAnimFrame = null;
        }
        revealParticles.length = 0;
        if (revealCtx && revealWidth > 0 && revealHeight > 0) {
            revealCtx.clearRect(0, 0, revealWidth, revealHeight);
        }
    }

    function startRevealParticles() {
        if (!revealCanvas || !revealCtx) return;
        const rect = revealCanvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const rDpr = Math.min(window.devicePixelRatio || 1, 2);
        revealWidth = rect.width;
        revealHeight = rect.height;
        revealCanvas.width = Math.round(revealWidth * rDpr);
        revealCanvas.height = Math.round(revealHeight * rDpr);
        revealCtx.setTransform(rDpr, 0, 0, rDpr, 0, 0);

        revealParticles.length = 0;
        for (let i = 0; i < 34; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 35 + Math.random() * 145;
            revealParticles.push({
                x: revealWidth * 0.5 + Math.cos(angle) * dist,
                y: revealHeight * 0.5 + Math.sin(angle) * dist,
                vx: (Math.random() - 0.5) * 16,
                vy: -(16 + Math.random() * 28),
                size: 1.5 + Math.random() * 2.6,
                life: Math.random() * 2.2,
                maxLife: 1.8 + Math.random() * 1.4,
                phase: Math.random() * Math.PI * 2,
                gold: Math.random() < 0.55
            });
        }

        revealLastTime = 0;
        const tick = (ts) => {
            if (!isCodeRevealOpen) {
                revealAnimFrame = null;
                return;
            }
            if (!revealLastTime) revealLastTime = ts;
            const dt = Math.min((ts - revealLastTime) / 1000, 0.05);
            revealLastTime = ts;

            revealCtx.clearRect(0, 0, revealWidth, revealHeight);
            revealCtx.save();
            revealCtx.globalCompositeOperation = "lighter";

            for (let i = 0; i < revealParticles.length; i++) {
                const p = revealParticles[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = 25 + Math.random() * 135;
                    p.x = revealWidth * 0.5 + Math.cos(angle) * dist;
                    p.y = revealHeight * 0.5 + Math.sin(angle) * dist + 18;
                    p.life = 0;
                }
                p.x += (p.vx + Math.sin(ts * 0.002 + p.phase) * 12) * dt;
                p.y += p.vy * dt;

                const progress = p.life / p.maxLife;
                const alpha = Math.sin(progress * Math.PI) * 0.78;
                const rgb = p.gold ? "255, 214, 102" : "255, 146, 42";

                const g = revealCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.4);
                g.addColorStop(0, `rgba(255, 248, 212, ${alpha.toFixed(3)})`);
                g.addColorStop(0.4, `rgba(${rgb}, ${(alpha * 0.75).toFixed(3)})`);
                g.addColorStop(1, `rgba(${rgb}, 0)`);

                revealCtx.fillStyle = g;
                revealCtx.beginPath();
                revealCtx.arc(p.x, p.y, p.size * 3.4, 0, Math.PI * 2);
                revealCtx.fill();
            }

            revealCtx.restore();
            revealAnimFrame = requestAnimationFrame(tick);
        };
        revealAnimFrame = requestAnimationFrame(tick);
    }

    function startCodeReveal() {
        if (!sequenceEl || !revealEl || isCodeRevealOpen) return;
        isCodeRevealOpen = true;
        clearRevealTimers();

        if (copyResetTimerId !== null) {
            clearTimeout(copyResetTimerId);
            copyResetTimerId = null;
        }
        if (copyCodeBtn) {
            copyCodeBtn.textContent = "Copiar código";
            copyCodeBtn.classList.remove("is-copied");
        }

        // 1. Card 4 exits smoothly while backdrop stays integrated
        sequenceEl.classList.add("is-card-exiting");

        revealTimers.push(
            setTimeout(() => {
                sequenceEl.classList.remove("is-card-exiting");
                sequenceEl.classList.add("is-code-reveal", "reveal-seal-active");
                revealEl.setAttribute("aria-hidden", "false");
                startRevealParticles();
            }, 420)
        );

        // 2. "Aquí el código 👀" appears first as ninja seal & particles settle
        revealTimers.push(
            setTimeout(() => {
                sequenceEl.classList.add("reveal-lead-shown");
            }, 560)
        );

        // 3. After a brief pause, unlock & flash reveal 1509
        revealTimers.push(
            setTimeout(() => {
                sequenceEl.classList.add("reveal-code-shown");
            }, 1300)
        );
    }

    function openSequenceViewer() {
        if (!sequenceEl) return;
        isSequenceOpen = true;
        currentSeqIndex = 0;

        if (swapTimerId !== null) {
            clearTimeout(swapTimerId);
            swapTimerId = null;
        }

        const firstItem = BLINDBOX_ITEMS[0];
        if (seqImgEl) {
            seqImgEl.src = firstItem.src;
            seqImgEl.alt = firstItem.alt;
            seqImgEl.classList.remove("is-swapping");
            seqImgEl.classList.toggle("is-foil-card", firstItem.isCard);
        }
        if (seqStageEl) {
            seqStageEl.classList.toggle("is-foil-card", firstItem.isCard);
        }
        applySequenceCaption(firstItem);
        if (seqCounterEl) {
            seqCounterEl.textContent = `1 / ${BLINDBOX_ITEMS.length}`;
        }
        if (seqPrevBtn) seqPrevBtn.disabled = true;
        if (seqNextBtn) seqNextBtn.textContent = "Siguiente";
        renderSequenceDots();

        blindbox.classList.add("is-pack-receded");
        sequenceEl.setAttribute("aria-hidden", "false");
        requestAnimationFrame(() => {
            sequenceEl.classList.add("active");
        });
    }

    function resetBlindboxToIdle() {
        clearOpeningTimers();
        clearRevealTimers();
        stopRevealParticles();
        if (swapTimerId !== null) {
            clearTimeout(swapTimerId);
            swapTimerId = null;
        }
        if (copyResetTimerId !== null) {
            clearTimeout(copyResetTimerId);
            copyResetTimerId = null;
        }
        if (seqCaptionEl) {
            seqCaptionEl.dataset.captionMode = "none";
            seqCaptionEl.textContent = "";
        }
        if (copyCodeBtn) {
            copyCodeBtn.textContent = "Copiar código";
            copyCodeBtn.classList.remove("is-copied");
        }
        isOpening = false;
        isSequenceOpen = false;
        isCodeRevealOpen = false;
        isSelected = false;
        isHovered = false;
        isNear = false;
        isTouchEngaged = false;
        tearVentIntensity = 0;
        burstStrength = 0;
        concentratePull = 0;
        targetTiltX = 0;
        targetTiltY = 0;
        targetShiftX = 0;
        targetShiftY = 0;

        if (sequenceEl) {
            sequenceEl.classList.remove(
                "active",
                "is-card-exiting",
                "is-code-reveal",
                "reveal-seal-active",
                "reveal-lead-shown",
                "reveal-code-shown"
            );
            sequenceEl.setAttribute("aria-hidden", "true");
        }
        if (revealEl) {
            revealEl.setAttribute("aria-hidden", "true");
        }
        if (backdropEl) {
            backdropEl.classList.remove("active");
        }

        blindbox.style.setProperty("--open-tx", "0px");
        blindbox.style.setProperty("--open-ty", "0px");
        blindbox.style.setProperty("--open-scale", "1");

        blindbox.classList.remove(
            "is-opening",
            "phase-charge",
            "phase-shake",
            "phase-tear",
            "phase-flap-open",
            "phase-card-rise",
            "is-pack-receded",
            "is-flashing",
            "is-concentrating"
        );
        blindbox.dataset.blindboxState = "idle";
        updateEngagementState();
    }

    function startOpeningSequence() {
        if (isOpening || isSequenceOpen) return;
        clearOpeningTimers();

        isOpening = true;
        isSelected = true;
        isHovered = false;
        isNear = false;
        isTouchEngaged = false;
        targetTiltX = 0;
        targetTiltY = 0;
        targetShiftX = 0;
        targetShiftY = 0;

        blindbox.dataset.blindboxState = "opening";
        updateEngagementState();

        // Measure current position before applying camera approach transform
        const rect = blindbox.getBoundingClientRect();
        const currentCx = rect.left + rect.width * 0.5;
        const currentCy = rect.top + rect.height * 0.5;
        const targetCx = window.innerWidth * 0.5;
        const targetCy = window.innerHeight * (window.innerWidth <= 768 ? 0.56 : 0.58);
        const approachScale = window.innerWidth <= 768 ? 1.55 : 1.72;

        const dx = Math.round(targetCx - currentCx);
        const dy = Math.round(targetCy - currentCy);

        blindbox.classList.add("is-opening", "phase-charge");
        if (backdropEl) {
            backdropEl.classList.add("active");
        }

        requestAnimationFrame(() => {
            blindbox.style.setProperty("--open-tx", `${dx}px`);
            blindbox.style.setProperty("--open-ty", `${dy}px`);
            blindbox.style.setProperty("--open-scale", String(approachScale));
        });

        concentratePull = 1.0;

        // Step 3: Anticipation shake once pack nears camera
        scheduleOpeningStep(() => {
            blindbox.classList.add("phase-shake");
            concentratePull = 1.0;
        }, 320);

        // Step 4 & 5: Chakra burst flash + top razor tear slash
        scheduleOpeningStep(() => {
            blindbox.classList.remove("phase-shake");
            blindbox.classList.add("is-flashing", "phase-tear");
            burstStrength = 1.35;
            tearVentIntensity = 1.0;
            for (let i = 0; i < 16; i++) {
                motes.push(spawnMote(false, true));
                if (motes.length > 48) motes.shift();
            }
        }, 720);

        // Step 6 & 7: Upper flap peels back in 3D + interior glows with chakra rays
        scheduleOpeningStep(() => {
            blindbox.classList.add("phase-flap-open");
            burstStrength = Math.max(burstStrength, 0.85);
            for (let i = 0; i < 14; i++) {
                motes.push(spawnMote(false, true));
                if (motes.length > 52) motes.shift();
            }
        }, 900);

        // Step 8: Legendary card rises physically out from inside the torn pack
        scheduleOpeningStep(() => {
            blindbox.classList.add("phase-card-rise");
            blindbox.dataset.blindboxState = "opened";
        }, 1150);

        // Transition seamlessly into the prepared 4-image sequence showcase
        scheduleOpeningStep(() => {
            blindbox.classList.remove("is-flashing");
            openSequenceViewer();
        }, 2550);

        blindbox.dispatchEvent(
            new CustomEvent("blindbox:opening", {
                bubbles: true,
                detail: { items: BLINDBOX_ITEMS.map((i) => i.src) }
            })
        );
    }

    function drawChakraWaves(cx, cy, packW, packH, energy) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.1);
        const contractScale = 1 - concentratePull * 0.12;
        const baseRx = packW * (0.54 + pulse * 0.035 + (energy - 1) * 0.06) * contractScale;
        const baseRy = packH * (0.53 + pulse * 0.03 + (energy - 1) * 0.05) * contractScale;

        const auraGrad = ctx.createRadialGradient(cx, cy, packW * 0.16, cx, cy, baseRy * 1.36);
        auraGrad.addColorStop(0, `rgba(255, 226, 128, ${Math.min(0.85, 0.24 * energy + burstStrength * 0.24)})`);
        auraGrad.addColorStop(0.45, `rgba(255, 158, 44, ${Math.min(0.75, 0.2 * energy + burstStrength * 0.2)})`);
        auraGrad.addColorStop(0.78, `rgba(255, 102, 18, ${Math.min(0.4, 0.09 * energy)})`);
        auraGrad.addColorStop(1, "rgba(255, 86, 12, 0)");

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, baseRx * 1.34, baseRy * 1.24, 0, 0, Math.PI * 2);
        ctx.fill();

        const waveConfigs = [
            { scale: 1.02, amp: 5.5, freqA: 5, freqB: 8, speed: 2.3, alpha: 0.42, lineW: 11, color: "rgba(255, 128, 26," },
            { scale: 1.08, amp: 7.5, freqA: 4, freqB: 7, speed: -1.85, alpha: 0.34, lineW: 7, color: "rgba(255, 184, 58," },
            { scale: 0.99, amp: 4.0, freqA: 6, freqB: 9, speed: 3.0, alpha: 0.28, lineW: 3.5, color: "rgba(255, 236, 152," }
        ];

        for (let wIdx = 0; wIdx < waveConfigs.length; wIdx++) {
            const w = waveConfigs[wIdx];
            const steps = 64;
            const rx = baseRx * w.scale;
            const ry = baseRy * w.scale;
            const amp = w.amp * (0.85 + energy * 0.28) * (1 - concentratePull * 0.35);

            ctx.beginPath();
            for (let i = 0; i <= steps; i++) {
                const theta = (i / steps) * Math.PI * 2;
                const rectFactor = 1 + 0.085 * Math.cos(theta * 4 + Math.PI);
                const ripple =
                    Math.sin(theta * w.freqA - elapsed * w.speed + wIdx * 1.7) * amp +
                    Math.cos(theta * w.freqB + elapsed * (w.speed * 1.35)) * (amp * 0.45);
                const rX = rx * rectFactor + ripple;
                const rY = ry * rectFactor + ripple * 0.85;
                const px = cx + Math.cos(theta) * rX;
                const py = cy + Math.sin(theta) * rY;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            const opacity = Math.min(0.85, w.alpha * energy + burstStrength * 0.32);
            ctx.strokeStyle = `${w.color} ${opacity.toFixed(3)})`;
            ctx.lineWidth = w.lineW * (1 + burstStrength * 0.35);
            ctx.filter = wIdx === 0 ? "blur(4px)" : wIdx === 1 ? "blur(2px)" : "blur(1px)";
            ctx.stroke();
        }
        ctx.filter = "none";
        ctx.restore();
    }

    function updateAndDrawWisps(delta, cx, cy, packW, packH, energy) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        for (let i = 0; i < wisps.length; i++) {
            const w = wisps[i];
            w.life += delta * (0.9 + (energy - 1) * 0.4);
            w.y -= w.speed * delta * (0.85 + (energy - 1) * 0.35);
            w.x += Math.sin(elapsed * 2.4 + w.phase) * 9 * delta;

            if (w.life >= w.maxLife) {
                wisps[i] = spawnWisp(false);
                continue;
            }

            const progress = w.life / w.maxLife;
            const alpha = Math.sin(progress * Math.PI) * Math.min(0.9, 0.38 * energy + burstStrength * 0.28);
            const pullOffset = concentratePull * (cx - w.x) * 0.22;
            const wx = w.x + pullOffset;
            const wy = w.y;
            const tipX = wx + w.curve * (0.5 + progress * 0.6) + Math.sin(elapsed * 3.8 + w.phase) * 5;
            const tipY = wy - w.height * (0.75 + progress * 0.45);

            const grad = ctx.createLinearGradient(wx, wy, tipX, tipY);
            grad.addColorStop(0, `rgba(255, 136, 30, ${alpha.toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(255, 198, 72, ${(alpha * 0.82).toFixed(3)})`);
            grad.addColorStop(1, "rgba(255, 240, 168, 0)");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(wx - w.width * 0.5, wy);
            ctx.quadraticCurveTo(
                wx + w.curve * 0.35 - w.width * 0.25,
                (wy + tipY) * 0.5,
                tipX,
                tipY
            );
            ctx.quadraticCurveTo(
                wx + w.curve * 0.45 + w.width * 0.35,
                (wy + tipY) * 0.5,
                wx + w.width * 0.5,
                wy
            );
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    function updateAndDrawMotes(delta, cx, cy, energy) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        if (tearVentIntensity > 0.1 && Math.random() < 0.65) {
            motes.push(spawnMote(false, true));
            if (motes.length > 52) motes.shift();
        }

        for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            m.life += delta;
            if (m.life >= m.maxLife) {
                motes[i] = spawnMote(false, tearVentIntensity > 0.35);
                continue;
            }

            m.x += (m.vx + Math.sin(elapsed * 2.1 + m.phase) * 14) * delta;
            m.y += m.vy * delta * (0.9 + (energy - 1) * 0.35);

            if (concentratePull > 0.05) {
                m.x += (cx - m.x) * concentratePull * 2.4 * delta;
                m.y += (cy - m.y) * concentratePull * 2.4 * delta;
            }

            const progress = m.life / m.maxLife;
            const alpha = Math.sin(progress * Math.PI) * Math.min(1, 0.72 * energy + burstStrength * 0.3);
            const r = m.size * (1 - progress * 0.35);

            const rgb =
                m.hue === "gold"
                    ? "255, 212, 102"
                    : m.hue === "yellow"
                        ? "255, 238, 164"
                        : "255, 148, 42";

            const glowGrad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 3.2);
            glowGrad.addColorStop(0, `rgba(255, 248, 210, ${alpha.toFixed(3)})`);
            glowGrad.addColorStop(0.35, `rgba(${rgb}, ${(alpha * 0.78).toFixed(3)})`);
            glowGrad.addColorStop(1, `rgba(${rgb}, 0)`);

            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(m.x, m.y, r * 3.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function updateAndDrawAutumnLeaves(delta) {
        nextLeafSpawn -= delta;
        if (nextLeafSpawn <= 0) {
            if (autumnLeaves.length < 3) {
                autumnLeaves.push(spawnAutumnLeaf());
            }
            nextLeafSpawn = 2.4 + Math.random() * 2.2;
        }

        for (let i = autumnLeaves.length - 1; i >= 0; i--) {
            const leaf = autumnLeaves[i];
            leaf.life += delta;
            if (leaf.life >= leaf.maxLife) {
                autumnLeaves.splice(i, 1);
                continue;
            }

            leaf.x += (leaf.vx + Math.sin(elapsed * 2 + leaf.swayPhase) * 10) * delta;
            leaf.y += leaf.vy * delta;
            leaf.rot += leaf.vRot * delta;

            const progress = leaf.life / leaf.maxLife;
            const alpha = Math.sin(progress * Math.PI) * 0.78;

            ctx.save();
            ctx.translate(leaf.x, leaf.y);
            ctx.rotate(leaf.rot);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = leaf.color;
            ctx.shadowColor = "rgba(255, 174, 68, 0.55)";
            ctx.shadowBlur = 5;

            const s = leaf.size;
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(s * 0.75, -s * 0.3, s * 0.9, s * 0.1);
            ctx.quadraticCurveTo(s * 0.35, s * 0.45, 0, s);
            ctx.quadraticCurveTo(-s * 0.35, s * 0.45, -s * 0.9, s * 0.1);
            ctx.quadraticCurveTo(-s * 0.75, -s * 0.3, 0, -s);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }

    function render(timestamp) {
        if (!menuSceneEl.classList.contains("active")) {
            animFrame = null;
            return;
        }

        if (!lastTime) lastTime = timestamp;
        const delta = Math.min((timestamp - lastTime) / 1000, 0.05);
        lastTime = timestamp;
        elapsed += delta;

        if (width === 0 || height === 0) {
            syncCanvasSize();
            initParticles();
        }

        currentEnergy += (targetEnergy - currentEnergy) * Math.min(1, delta * 5.5);
        burstStrength = Math.max(0, burstStrength - delta * 1.45);
        concentratePull = Math.max(0, concentratePull - delta * 2.4);
        if (!isOpening) {
            tearVentIntensity = Math.max(0, tearVentIntensity - delta * 1.5);
        }

        const lerp = Math.min(1, delta * 7.5);
        curTiltX += (targetTiltX - curTiltX) * lerp;
        curTiltY += (targetTiltY - curTiltY) * lerp;
        curShiftX += (targetShiftX - curShiftX) * lerp;
        curShiftY += (targetShiftY - curShiftY) * lerp;

        blindbox.style.setProperty("--cursor-tilt-x", curTiltX.toFixed(2) + "deg");
        blindbox.style.setProperty("--cursor-tilt-y", curTiltY.toFixed(2) + "deg");
        blindbox.style.setProperty("--cursor-shift-x", curShiftX.toFixed(2) + "px");
        blindbox.style.setProperty("--cursor-shift-y", curShiftY.toFixed(2) + "px");

        ctx.clearRect(0, 0, width, height);

        const cx = width * 0.5;
        const cy = height * 0.5;
        const packW = width * 0.4;
        const packH = height * 0.465;

        drawChakraWaves(cx, cy, packW, packH, currentEnergy);
        updateAndDrawWisps(delta, cx, cy, packW, packH, currentEnergy);
        updateAndDrawMotes(delta, cx, cy, currentEnergy);
        updateAndDrawAutumnLeaves(delta);

        animFrame = requestAnimationFrame(render);
    }

    function startChakraLoop() {
        syncCanvasSize();
        if (motes.length === 0) initParticles();
        if (animFrame !== null) return;
        lastTime = 0;
        animFrame = requestAnimationFrame(render);
    }

    // Desktop cursor proximity & reactive tilt
    menuSceneEl.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" || isOpening || isSequenceOpen) return;
        const rect = blindbox.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = event.clientX - cx;
        const dy = event.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const proximityRadius = Math.max(rect.width, rect.height) * 1.15;

        if (dist <= proximityRadius) {
            const normX = Math.max(-1, Math.min(1, dx / (rect.width * 0.85)));
            const normY = Math.max(-1, Math.min(1, dy / (rect.height * 0.85)));
            const falloff = 1 - Math.min(1, dist / proximityRadius) * 0.45;
            isNear = true;
            targetTiltY = normX * 7.5 * falloff;
            targetTiltX = -normY * 6.5 * falloff;
            targetShiftX = normX * 6 * falloff;
            targetShiftY = normY * 5 * falloff;
        } else {
            isNear = false;
            targetTiltX = 0;
            targetTiltY = 0;
            targetShiftX = 0;
            targetShiftY = 0;
        }
        updateEngagementState();
    });

    menuSceneEl.addEventListener("pointerleave", () => {
        if (isOpening || isSequenceOpen) return;
        isHovered = false;
        isNear = false;
        targetTiltX = 0;
        targetTiltY = 0;
        targetShiftX = 0;
        targetShiftY = 0;
        updateEngagementState();
    });

    blindbox.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch" || isOpening || isSequenceOpen) return;
        isHovered = true;
        isNear = true;
        updateEngagementState();
    });

    blindbox.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch" || isOpening || isSequenceOpen) return;
        isHovered = false;
        updateEngagementState();
    });

    // Touch feedback + immediate tap open
    blindbox.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch" && !isOpening && !isSequenceOpen) {
            isTouchEngaged = true;
            updateEngagementState();
        }
    });

    // Click on envelope or "¿Abrir?" triggers the physical pack opening
    blindbox.addEventListener("click", (event) => {
        event.stopPropagation();
        startOpeningSequence();
    });

    blindbox.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            startOpeningSequence();
        }
    });

    // Sequence viewer navigation
    if (seqPrevBtn) {
        seqPrevBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (currentSeqIndex > 0) {
                showSequenceItem(currentSeqIndex - 1);
            }
        });
    }

    if (seqNextBtn) {
        seqNextBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (currentSeqIndex < BLINDBOX_ITEMS.length - 1) {
                showSequenceItem(currentSeqIndex + 1);
            } else {
                startCodeReveal();
            }
        });
    }

    if (seqStageEl) {
        seqStageEl.addEventListener("click", (event) => {
            event.stopPropagation();
            if (currentSeqIndex < BLINDBOX_ITEMS.length - 1) {
                showSequenceItem(currentSeqIndex + 1);
            } else {
                startCodeReveal();
            }
        });

        seqStageEl.addEventListener(
            "touchstart",
            (event) => {
                if (event.touches.length === 1) {
                    touchStartX = event.touches[0].clientX;
                }
            },
            { passive: true }
        );

        seqStageEl.addEventListener(
            "touchend",
            (event) => {
                if (touchStartX === null || event.changedTouches.length === 0) return;
                const deltaX = event.changedTouches[0].clientX - touchStartX;
                touchStartX = null;
                if (Math.abs(deltaX) > 42) {
                    if (deltaX < 0) {
                        if (currentSeqIndex < BLINDBOX_ITEMS.length - 1) {
                            showSequenceItem(currentSeqIndex + 1);
                        } else {
                            startCodeReveal();
                        }
                    } else if (deltaX > 0 && currentSeqIndex > 0) {
                        showSequenceItem(currentSeqIndex - 1);
                    }
                }
            },
            { passive: true }
        );
    }

    if (seqCloseBtn) {
        seqCloseBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            resetBlindboxToIdle();
        });
    }

    if (revealCloseBtn) {
        revealCloseBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            resetBlindboxToIdle();
        });
    }

    if (copyCodeBtn) {
        copyCodeBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            const code = "1509";
            const markCopied = () => {
                copyCodeBtn.textContent = "¡Copiado!";
                copyCodeBtn.classList.add("is-copied");
                if (copyResetTimerId !== null) clearTimeout(copyResetTimerId);
                copyResetTimerId = setTimeout(() => {
                    copyResetTimerId = null;
                    copyCodeBtn.textContent = "Copiar código";
                    copyCodeBtn.classList.remove("is-copied");
                }, 2000);
            };

            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
                navigator.clipboard.writeText(code).then(markCopied).catch(() => {
                    const ta = document.createElement("textarea");
                    ta.value = code;
                    ta.setAttribute("readonly", "");
                    ta.style.position = "fixed";
                    ta.style.opacity = "0";
                    document.body.appendChild(ta);
                    ta.select();
                    try {
                        document.execCommand("copy");
                    } catch (_) {}
                    document.body.removeChild(ta);
                    markCopied();
                });
            } else {
                const ta = document.createElement("textarea");
                ta.value = code;
                ta.setAttribute("readonly", "");
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                try {
                    document.execCommand("copy");
                } catch (_) {}
                document.body.removeChild(ta);
                markCopied();
            }
        });
    }

    if (sequenceEl) {
        sequenceEl.addEventListener("click", (event) => {
            if (event.target === sequenceEl && !isCodeRevealOpen) {
                resetBlindboxToIdle();
            }
        });
    }

    document.addEventListener("keydown", (event) => {
        if (!isSequenceOpen) return;
        if (event.key === "Escape") {
            resetBlindboxToIdle();
        } else if (event.key === "ArrowRight" && !isCodeRevealOpen) {
            if (currentSeqIndex < BLINDBOX_ITEMS.length - 1) {
                showSequenceItem(currentSeqIndex + 1);
            } else {
                startCodeReveal();
            }
        } else if (event.key === "ArrowLeft" && !isCodeRevealOpen) {
            if (currentSeqIndex > 0) {
                showSequenceItem(currentSeqIndex - 1);
            }
        }
    });

    window.addEventListener("resize", () => {
        if (menuSceneEl.classList.contains("active")) {
            syncCanvasSize();
        }
    });

    const observer = new MutationObserver(() => {
        if (menuSceneEl.classList.contains("active")) {
            startChakraLoop();
        } else {
            if (isOpening || isSequenceOpen) {
                resetBlindboxToIdle();
            }
            if (animFrame !== null) {
                cancelAnimationFrame(animFrame);
                animFrame = null;
            }
        }
    });

    observer.observe(menuSceneEl, { attributes: true, attributeFilter: ["class"] });

    if (menuSceneEl.classList.contains("active")) {
        startChakraLoop();
    }
})();

// ==========================================
// ACCESS SEAL VERIFICATION (KUNAI KEYPAD 1509)
// ==========================================

(() => {
    const CORRECT_CODE = "1509";
    const scene = document.getElementById("access-seal-scene");
    const backBtn = document.getElementById("access-back-btn");
    const slotsContainer = document.getElementById("access-code-slots");
    const feedbackEl = document.getElementById("access-feedback");
    const canvas = document.getElementById("access-chakra-canvas");
    if (!scene || !slotsContainer) return;

    const slotEls = Array.from(slotsContainer.querySelectorAll(".code-slot"));
    const keyButtons = Array.from(scene.querySelectorAll(".kunai-key"));
    const confirmBtn = scene.querySelector(".kunai-key-confirm");
    const ctx = canvas ? canvas.getContext("2d") : null;

    let enteredDigits = [];
    let isUnlocking = false;
    let errorTimerId = null;

    let animFrame = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let burstPower = 0;
    const motes = [];
    const petals = [];

    function syncCanvas() {
        if (!canvas || !ctx) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnMote(initial = false, burst = false) {
        if (burst) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 190;
            return {
                x: width * 0.5 + (Math.random() - 0.5) * 90,
                y: height * 0.44 + (Math.random() - 0.5) * 60,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 35,
                size: 2.2 + Math.random() * 3.4,
                life: 0,
                maxLife: 0.9 + Math.random() * 0.8,
                phase: Math.random() * Math.PI * 2,
                gold: Math.random() < 0.6
            };
        }
        return {
            x: Math.random() * width,
            y: initial ? Math.random() * height : height + 16,
            vx: (Math.random() - 0.5) * 14,
            vy: -(18 + Math.random() * 28),
            size: 1.4 + Math.random() * 2.5,
            life: initial ? Math.random() * 2.5 : 0,
            maxLife: 2.8 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
            gold: Math.random() < 0.55
        };
    }

    function spawnPetal(initial = false) {
        return {
            x: initial ? Math.random() * width : -20 + Math.random() * (width * 0.9),
            y: initial ? Math.random() * height : -24,
            vx: 18 + Math.random() * 26,
            vy: 26 + Math.random() * 28,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.2,
            size: 5 + Math.random() * 4.5,
            phase: Math.random() * Math.PI * 2
        };
    }

    function initAmbient() {
        motes.length = 0;
        petals.length = 0;
        for (let i = 0; i < 36; i++) motes.push(spawnMote(true, false));
        for (let i = 0; i < 14; i++) petals.push(spawnPetal(true));
    }

    function renderAmbient(ts) {
        if (!scene.classList.contains("active") || !ctx) {
            animFrame = null;
            return;
        }
        if (!lastTime) lastTime = ts;
        const dt = Math.min((ts - lastTime) / 1000, 0.05);
        lastTime = ts;

        if (width === 0 || height === 0) {
            syncCanvas();
            initAmbient();
        }

        burstPower = Math.max(0, burstPower - dt * 1.4);
        ctx.clearRect(0, 0, width, height);

        // Soft drifting sakura petals
        for (let i = 0; i < petals.length; i++) {
            const p = petals[i];
            p.x += (p.vx + Math.sin(ts * 0.0014 + p.phase) * 16) * dt;
            p.y += p.vy * dt;
            p.rot += p.vRot * dt;

            if (p.y > height + 30 || p.x > width + 30) {
                petals[i] = spawnPetal(false);
                continue;
            }

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.globalAlpha = 0.72;
            const g = ctx.createLinearGradient(-p.size, -p.size, p.size, p.size);
            g.addColorStop(0, "#ffd2db");
            g.addColorStop(1, "#e87e95");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.15, 0, p.size);
            ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.15, 0, -p.size);
            ctx.fill();
            ctx.restore();
        }

        // Warm orange/gold chakra motes
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            m.life += dt;
            if (m.life >= m.maxLife) {
                motes[i] = spawnMote(false, false);
                continue;
            }
            m.x += (m.vx + Math.sin(ts * 0.002 + m.phase) * 10) * dt;
            m.y += m.vy * dt;

            const prog = m.life / m.maxLife;
            const alpha = Math.sin(prog * Math.PI) * (0.68 + burstPower * 0.35);
            const rgb = m.gold ? "255, 214, 96" : "255, 138, 36";
            const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.size * 3.4);
            grad.addColorStop(0, `rgba(255, 248, 214, ${Math.min(1, alpha).toFixed(3)})`);
            grad.addColorStop(0.4, `rgba(${rgb}, ${Math.min(0.85, alpha * 0.8).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${rgb}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 3.4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        animFrame = requestAnimationFrame(renderAmbient);
    }

    function startAmbient() {
        syncCanvas();
        if (motes.length === 0) initAmbient();
        if (animFrame !== null) return;
        lastTime = 0;
        animFrame = requestAnimationFrame(renderAmbient);
    }

    function updateSlotsUI(popIndex = -1) {
        slotEls.forEach((slot, idx) => {
            const digitSpan = slot.querySelector(".slot-digit");
            const val = enteredDigits[idx];
            if (digitSpan) {
                digitSpan.textContent = val !== undefined ? val : "";
            }
            slot.classList.toggle("is-filled", val !== undefined);
            slot.classList.toggle("is-current", !isUnlocking && idx === enteredDigits.length);
            if (idx === popIndex) {
                slot.classList.remove("is-pop");
                void slot.offsetWidth;
                slot.classList.add("is-pop");
            }
        });

        if (confirmBtn) {
            confirmBtn.classList.toggle("is-ready", enteredDigits.length === 4 && !isUnlocking);
        }
    }

    function setFeedback(text, isError = false) {
        if (!feedbackEl) return;
        feedbackEl.textContent = text;
        feedbackEl.classList.toggle("is-error", isError);
        feedbackEl.classList.toggle("is-success", !isError && Boolean(text));
    }

    function clearErrorState() {
        if (errorTimerId !== null) {
            clearTimeout(errorTimerId);
            errorTimerId = null;
        }
        scene.classList.remove("is-error");
        setFeedback("");
    }

    function resetAccessState() {
        clearErrorState();
        isUnlocking = false;
        enteredDigits = [];
        burstPower = 0;
        scene.classList.remove("is-unlocked", "is-error", "access-enter");
        updateSlotsUI();
    }

    function handleDigit(digit) {
        if (isUnlocking || enteredDigits.length >= 4) return;
        clearErrorState();
        const idx = enteredDigits.length;
        enteredDigits.push(digit);
        updateSlotsUI(idx);
    }

    function handleErase() {
        if (isUnlocking || enteredDigits.length === 0) return;
        clearErrorState();
        enteredDigits.pop();
        updateSlotsUI();
    }

    function handleConfirm() {
        if (isUnlocking) return;

        if (enteredDigits.length < 4) {
            scene.classList.remove("is-error");
            void scene.offsetWidth;
            scene.classList.add("is-error");
            setFeedback("Introduce los 4 dígitos del sello", true);
            errorTimerId = setTimeout(() => {
                scene.classList.remove("is-error");
            }, 520);
            return;
        }

        const code = enteredDigits.join("");
        if (code === CORRECT_CODE) {
            isUnlocking = true;
            notifyStopParentNarutoAudio();
            primeGaaraAudioInGesture();
            clearErrorState();
            burstPower = 1.4;
            for (let i = 0; i < 24; i++) {
                motes.push(spawnMote(false, true));
                if (motes.length > 64) motes.shift();
            }

            scene.classList.add("is-unlocked");
            setFeedback("¡Sello liberado!", false);
            updateSlotsUI();

            setTimeout(() => {
                proceedToGiftScene(scene);
                setTimeout(resetAccessState, 450);
            }, 780);
        } else {
            scene.classList.remove("is-error");
            void scene.offsetWidth;
            scene.classList.add("is-error");
            setFeedback("Sello incorrecto — pista en el sobre", true);
            errorTimerId = setTimeout(() => {
                scene.classList.remove("is-error");
                enteredDigits = [];
                updateSlotsUI();
            }, 520);
        }
    }

    keyButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const digit = btn.dataset.digit;
            const action = btn.dataset.action;
            btn.classList.remove("is-pressed");
            void btn.offsetWidth;
            btn.classList.add("is-pressed");
            setTimeout(() => btn.classList.remove("is-pressed"), 180);

            if (digit !== undefined) {
                handleDigit(digit);
            } else if (action === "erase") {
                handleErase();
            } else if (action === "confirm") {
                handleConfirm();
            }
        });
    });

    if (backBtn && menuScene) {
        backBtn.addEventListener("click", () => {
            if (isUnlocking) return;
            scene.classList.add("menu-exit");
            setTimeout(() => {
                scene.classList.remove("active", "menu-exit", "access-enter");
                scene.setAttribute("aria-hidden", "true");
                resetAccessState();
                menuScene.classList.add("active");
            }, 180);
        });
    }

    document.addEventListener("keydown", (event) => {
        if (!scene.classList.contains("active") || isUnlocking) return;
        if (/^[0-9]$/.test(event.key)) {
            event.preventDefault();
            handleDigit(event.key);
        } else if (event.key === "Backspace") {
            event.preventDefault();
            handleErase();
        } else if (event.key === "Enter") {
            event.preventDefault();
            handleConfirm();
        } else if (event.key === "Escape" && backBtn) {
            event.preventDefault();
            backBtn.click();
        }
    });

    window.addEventListener("resize", () => {
        if (scene.classList.contains("active")) {
            syncCanvas();
        }
    });

    const observer = new MutationObserver(() => {
        if (scene.classList.contains("active")) {
            startAmbient();
        } else if (animFrame !== null) {
            cancelAnimationFrame(animFrame);
            animFrame = null;
        }
    });

    observer.observe(scene, { attributes: true, attributeFilter: ["class"] });
    if (scene.classList.contains("active")) {
        startAmbient();
    }
    updateSlotsUI();
})();

// ==========================================
// FASE 1 + SHUKAKU CHIBI: LUNA INTERACTIVA EN #GIFT-SCENE Y TRANSICIÓN A NEGRO
// ==========================================

(() => {
    const BG_WIDTH = 1672;
    const BG_HEIGHT = 941;
    const MOON_U = 0.654;
    const MOON_V = 0.1615;
    const MOON_DIAM_U = 0.15;
    const SCROLL_FINISH_FALLBACK_MS = 1900;
    const SHUKAKU_IDLE_WAIT_MS = 5000;

    const giftSceneEl = document.getElementById("gift-scene");
    const moonTrigger = document.getElementById("moon-trigger");
    const blackoutEl = document.getElementById("moon-blackout");
    const scrollEl = document.getElementById("gaara-scroll");
    const scrollPaperEl = scrollEl ? scrollEl.querySelector(".scroll-paper") : null;
    const shukakuEl = document.getElementById("shukaku-helper");
    const shukakuCanvas = document.getElementById("shukaku-sand-canvas");
    const shukakuCtx = shukakuCanvas ? shukakuCanvas.getContext("2d") : null;

    if (!giftSceneEl || !moonTrigger || !blackoutEl) return;

    let isTransitioning = false;
    let scrollFinishTimer = null;
    let shukakuWaitTimer = null;
    let shukakuDialogTimer = null;
    let shukakuScheduled = false;
    let shukakuTimerActive = false;
    let shukakuVisible = false;
    let shukakuSandRaf = null;
    let shukakuSandParticles = [];

    function syncMoonPosition() {
        const rect = giftSceneEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const scale = Math.max(rect.width / BG_WIDTH, rect.height / BG_HEIGHT);
        const drawnW = BG_WIDTH * scale;
        const drawnH = BG_HEIGHT * scale;
        const offsetX = (rect.width - drawnW) * 0.5;
        const offsetY = (rect.height - drawnH) * 0.5;

        const moonCx = offsetX + MOON_U * drawnW;
        const moonCy = offsetY + MOON_V * drawnH;
        const moonDiam = MOON_DIAM_U * drawnW;

        moonTrigger.style.left = `${moonCx.toFixed(2)}px`;
        moonTrigger.style.top = `${moonCy.toFixed(2)}px`;
        moonTrigger.style.width = `${moonDiam.toFixed(2)}px`;
        moonTrigger.style.height = `${moonDiam.toFixed(2)}px`;

        // Mantener el destello visible dentro del viewport en pantallas estrechas
        const defaultSparkleX = moonCx - moonDiam * 0.16;
        const clampedSparkleX = Math.min(rect.width - 26, Math.max(26, defaultSparkleX));
        const sparkleLeftPct = ((clampedSparkleX - (moonCx - moonDiam * 0.5)) / moonDiam) * 100;
        moonTrigger.style.setProperty("--sparkle-left", `${sparkleLeftPct.toFixed(1)}%`);
        moonTrigger.style.setProperty("--sparkle-top", "28%");
    }

    function stopShukakuSand() {
        if (shukakuSandRaf !== null) {
            cancelAnimationFrame(shukakuSandRaf);
            shukakuSandRaf = null;
        }
        shukakuSandParticles = [];
        if (shukakuCanvas && shukakuCtx) {
            shukakuCtx.clearRect(0, 0, shukakuCanvas.width, shukakuCanvas.height);
        }
    }

    function spawnShukakuSandBurst() {
        if (!shukakuCanvas || !shukakuCtx) return;
        const rect = shukakuCanvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = rect.width;
        const h = rect.height;
        shukakuCanvas.width = Math.round(w * dpr);
        shukakuCanvas.height = Math.round(h * dpr);
        shukakuCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const colors = ["#e5be82", "#d19b52", "#f4d79e", "#b87e3c", "#9e682f"];
        shukakuSandParticles = [];
        for (let i = 0; i < 110; i++) {
            const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 1.1;
            const speed = 45 + Math.random() * 145;
            shukakuSandParticles.push({
                x: w * (0.3 + Math.random() * 0.42),
                y: h * (0.32 + Math.random() * 0.44),
                vx: Math.cos(angle) * speed - 20,
                vy: Math.sin(angle) * speed - 35,
                size: 1.4 + Math.random() * 3.1,
                life: 0,
                maxLife: 0.55 + Math.random() * 0.55,
                color: colors[i % colors.length]
            });
        }

        let lastTs = 0;
        const tick = (ts) => {
            if (!lastTs) lastTs = ts;
            const dt = Math.min((ts - lastTs) / 1000, 0.05);
            lastTs = ts;

            shukakuCtx.clearRect(0, 0, w, h);
            let alive = 0;

            for (let i = 0; i < shukakuSandParticles.length; i++) {
                const p = shukakuSandParticles[i];
                p.life += dt;
                if (p.life >= p.maxLife) continue;
                alive++;

                p.vx *= 0.97;
                p.vy -= 18 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;

                const prog = p.life / p.maxLife;
                const alpha = (1 - prog) * 0.92;
                shukakuCtx.globalAlpha = alpha;
                shukakuCtx.fillStyle = p.color;
                shukakuCtx.beginPath();
                shukakuCtx.arc(p.x, p.y, p.size * (1 - prog * 0.45), 0, Math.PI * 2);
                shukakuCtx.fill();
            }
            shukakuCtx.globalAlpha = 1;

            if (alive > 0 && giftSceneEl.classList.contains("active")) {
                shukakuSandRaf = requestAnimationFrame(tick);
            } else {
                shukakuSandRaf = null;
            }
        };

        shukakuSandRaf = requestAnimationFrame(tick);
    }

    function cancelShukakuAppearance() {
        shukakuTimerActive = false;
        if (scrollFinishTimer !== null) {
            clearTimeout(scrollFinishTimer);
            scrollFinishTimer = null;
        }
        if (shukakuWaitTimer !== null) {
            clearTimeout(shukakuWaitTimer);
            shukakuWaitTimer = null;
        }
        if (shukakuDialogTimer !== null) {
            clearTimeout(shukakuDialogTimer);
            shukakuDialogTimer = null;
        }
    }

    function showShukakuAngry() {
        if (!shukakuEl || isTransitioning || shukakuVisible) return;
        if (!giftSceneEl.classList.contains("active")) return;

        shukakuTimerActive = false;
        shukakuVisible = true;
        shukakuEl.setAttribute("aria-hidden", "false");
        shukakuEl.dataset.state = "entering";
        shukakuEl.classList.add("is-visible", "is-entering");

        setTimeout(() => {
            if (isTransitioning || !shukakuEl) return;
            shukakuEl.classList.remove("is-entering");
            shukakuEl.classList.add("is-angry");
            shukakuEl.dataset.state = "angry";
        }, 720);

        shukakuDialogTimer = setTimeout(() => {
            shukakuDialogTimer = null;
            if (isTransitioning || !shukakuEl) return;
            shukakuEl.classList.add("is-dialog-open");
        }, 420);
    }

    function resetIdleCountdown() {
        if (!shukakuTimerActive || isTransitioning || shukakuVisible) return;
        if (shukakuWaitTimer !== null) {
            clearTimeout(shukakuWaitTimer);
        }
        shukakuWaitTimer = setTimeout(() => {
            shukakuWaitTimer = null;
            showShukakuAngry();
        }, SHUKAKU_IDLE_WAIT_MS);
    }

    function scheduleShukakuAfterScroll() {
        if (shukakuScheduled || isTransitioning || shukakuVisible) return;
        shukakuScheduled = true;

        const beginIdleCountdown = () => {
            if (isTransitioning || shukakuVisible || shukakuTimerActive) return;
            if (scrollFinishTimer !== null) {
                clearTimeout(scrollFinishTimer);
                scrollFinishTimer = null;
            }
            shukakuTimerActive = true;
            resetIdleCountdown();
        };

        if (scrollPaperEl) {
            const onHeightEnd = (event) => {
                if (event.target === scrollPaperEl && event.propertyName === "height") {
                    scrollPaperEl.removeEventListener("transitionend", onHeightEnd);
                    beginIdleCountdown();
                }
            };
            scrollPaperEl.addEventListener("transitionend", onHeightEnd);
            scrollFinishTimer = setTimeout(() => {
                scrollPaperEl.removeEventListener("transitionend", onHeightEnd);
                beginIdleCountdown();
            }, SCROLL_FINISH_FALLBACK_MS);

            scrollPaperEl.addEventListener("scroll", resetIdleCountdown, { passive: true });
        } else {
            scrollFinishTimer = setTimeout(beginIdleCountdown, SCROLL_FINISH_FALLBACK_MS);
        }
    }

    function dismissShukakuWithSand() {
        if (!shukakuEl || !shukakuVisible) return;
        shukakuVisible = false;
        shukakuEl.dataset.state = "vanishing";
        shukakuEl.classList.remove("is-entering", "is-angry", "is-dialog-open");
        shukakuEl.classList.add("is-reacting");

        setTimeout(() => {
            if (!shukakuEl) return;
            shukakuEl.classList.remove("is-reacting");
            shukakuEl.classList.add("is-sand-vanishing");
            spawnShukakuSandBurst();
        }, 160);

        setTimeout(() => {
            if (!shukakuEl) return;
            shukakuEl.classList.remove("is-visible", "is-sand-vanishing");
            shukakuEl.setAttribute("aria-hidden", "true");
            shukakuEl.dataset.state = "dismissed";
        }, 900);
    }

    function startMoonBlackoutTransition() {
        if (isTransitioning) return;
        isTransitioning = true;

        cancelShukakuAppearance();
        moonTrigger.classList.add("is-activated");

        const shukakuWasActive = shukakuVisible;
        if (shukakuWasActive) {
            dismissShukakuWithSand();
        }

        const blackoutDelay = shukakuWasActive ? 560 : 280;
        setTimeout(() => {
            giftSceneEl.classList.add("moon-transition-out");
            blackoutEl.classList.add("active");
            blackoutEl.dataset.phase = "moon-blackout-transition";
        }, blackoutDelay);

        setTimeout(() => {
            stopShukakuSand();
            giftSceneEl.classList.remove("active", "gift-enter", "moon-transition-out");
            blackoutEl.dataset.phase = "blackout-ready";
            blackoutEl.dispatchEvent(new CustomEvent("moon:blackoutReady", { bubbles: true }));
        }, blackoutDelay + 1920);
    }

    moonTrigger.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch" && !isTransitioning) {
            moonTrigger.classList.add("is-touch-glow");
        }
    });

    moonTrigger.addEventListener("click", (event) => {
        event.stopPropagation();
        startMoonBlackoutTransition();
    });

    window.addEventListener("resize", () => {
        if (giftSceneEl.classList.contains("active")) {
            syncMoonPosition();
        }
    });

    const sceneObserver = new MutationObserver(() => {
        if (giftSceneEl.classList.contains("active")) {
            requestAnimationFrame(syncMoonPosition);
        } else {
            cancelShukakuAppearance();
            stopShukakuSand();
        }
    });

    sceneObserver.observe(giftSceneEl, { attributes: true, attributeFilter: ["class"] });

    if (scrollEl) {
        const scrollObserver = new MutationObserver(() => {
            if (scrollEl.classList.contains("message-revealed")) {
                scheduleShukakuAfterScroll();
            }
        });
        scrollObserver.observe(scrollEl, { attributes: true, attributeFilter: ["class"] });

        if (scrollEl.classList.contains("message-revealed")) {
            scheduleShukakuAfterScroll();
        }
    }

    if (giftSceneEl.classList.contains("active")) {
        syncMoonPosition();
    }
})();

// ==========================================
// FASE 2: CIELO ESTRELLADO PROGRESIVO (SOLO TONOS FRÍOS)
// ==========================================

(() => {
    const blackoutEl = document.getElementById("moon-blackout");
    const starryScene = document.getElementById("starry-sky-scene");
    const canvas = document.getElementById("starry-sky-canvas");
    if (!blackoutEl || !starryScene || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // Paleta estrictamente fría (blanco brillante, blanco azulado, azul hielo, azul tenue y azul profundo)
    const STAR_PALETTE = [
        { rgb: "255, 255, 255", weight: 0.18 }, // blanco brillante
        { rgb: "234, 244, 255", weight: 0.26 }, // blanco azulado
        { rgb: "184, 222, 255", weight: 0.24 }, // azul hielo
        { rgb: "118, 174, 228", weight: 0.20 }, // azul muy tenue
        { rgb: "52, 98, 152", weight: 0.12 }    // azul profundo
    ];

    let animFrame = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let elapsed = 0;
    let hasStarted = false;

    let dustCanvas = null;
    let dustCtx = null;
    let stamps = null;

    let dustSpecks = [];
    let stars = [];
    let fourPointStars = [];
    let meteors = [];
    let nextMeteorAt = 3.6;

    function pickColdColor(biasDeep = false) {
        if (biasDeep && Math.random() < 0.55) {
            return Math.random() < 0.55 ? "52, 98, 152" : "118, 174, 228";
        }
        const r = Math.random();
        let acc = 0;
        for (let i = 0; i < STAR_PALETTE.length; i++) {
            acc += STAR_PALETTE[i].weight;
            if (r <= acc) return STAR_PALETTE[i].rgb;
        }
        return STAR_PALETTE[1].rgb;
    }

    function createGlowStamp(rgb, radius) {
        const size = radius * 2;
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const gctx = c.getContext("2d");
        const grad = gctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
        grad.addColorStop(0, "rgba(255, 255, 255, 1)");
        grad.addColorStop(0.22, `rgba(${rgb}, 0.85)`);
        grad.addColorStop(0.55, `rgba(${rgb}, 0.22)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, size, size);
        return c;
    }

    function ensureStamps() {
        if (stamps) return;
        stamps = {
            white: createGlowStamp("255, 255, 255", 16),
            blueWhite: createGlowStamp("234, 244, 255", 16),
            ice: createGlowStamp("184, 222, 255", 16),
            soft: createGlowStamp("118, 174, 228", 16),
            deep: createGlowStamp("52, 98, 152", 16)
        };
    }

    function getStampForColor(rgb) {
        if (rgb === "255, 255, 255") return stamps.white;
        if (rgb === "234, 244, 255") return stamps.blueWhite;
        if (rgb === "184, 222, 255") return stamps.ice;
        if (rgb === "118, 174, 228") return stamps.soft;
        return stamps.deep;
    }

    // Función de banda galáctica orgánica (diagonal suave de abajo-izquierda a arriba-derecha)
    function galaxyBandWeight(nx, ny) {
        // Coordenada perpendicular a la diagonal principal (-0.36 * (nx - 0.5))
        const curveOffset = Math.sin(nx * 5.2 + 0.6) * 0.055 + Math.cos(nx * 9.5) * 0.02;
        const centerLineY = 0.62 - nx * 0.34 + curveOffset;
        const dist = Math.abs(ny - centerLineY);
        return Math.exp(-(dist * dist) / (2 * 0.16 * 0.16));
    }

    function buildStaticDustLayer() {
        if (!dustCanvas) {
            dustCanvas = document.createElement("canvas");
            dustCtx = dustCanvas.getContext("2d");
        }
        dustCanvas.width = Math.max(1, Math.round(width));
        dustCanvas.height = Math.max(1, Math.round(height));
        dustCtx.clearRect(0, 0, dustCanvas.width, dustCanvas.height);

        const puffCount = width < 768 ? 90 : 165;
        for (let i = 0; i < puffCount; i++) {
            const nx = Math.random();
            // Concentrar nubes tenues a lo largo de la Vía Láctea con dispersión orgánica
            const u = (Math.random() + Math.random() - 1) * 0.18;
            const curve = Math.sin(nx * 5.2 + 0.6) * 0.055;
            const ny = 0.62 - nx * 0.34 + curve + u;
            const x = nx * dustCanvas.width;
            const y = ny * dustCanvas.height;
            const r = (width < 768 ? 38 : 62) + Math.random() * (width < 768 ? 55 : 105);

            const isDeep = Math.random() < 0.62;
            const rgb = isDeep ? "20, 48, 86" : "48, 98, 152";
            const alpha = isDeep ? 0.032 + Math.random() * 0.045 : 0.018 + Math.random() * 0.032;

            const grad = dustCtx.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(4)})`);
            grad.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.38).toFixed(4)})`);
            grad.addColorStop(1, `rgba(${rgb}, 0)`);

            dustCtx.fillStyle = grad;
            dustCtx.beginPath();
            dustCtx.arc(x, y, r, 0, Math.PI * 2);
            dustCtx.fill();
        }
    }

    function generateGalaxy() {
        ensureStamps();
        buildStaticDustLayer();

        const area = width * height;
        const densityScale = Math.max(0.42, Math.min(1.15, area / (1920 * 1080)));

        // 1. Polvo estelar (miles de micro-puntitos tenues agrupados orgánicamente en zonas galácticas)
        dustSpecks = [];
        const dustCount = Math.round(1650 * densityScale);
        for (let i = 0; i < dustCount; i++) {
            let nx = Math.random();
            let ny = Math.random();
            // 76% atraído hacia la franja de la galaxia para formar nubes densas naturales
            if (Math.random() < 0.76) {
                const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.16;
                const curve = Math.sin(nx * 5.2 + 0.6) * 0.055 + Math.cos(nx * 9.5) * 0.02;
                ny = 0.62 - nx * 0.34 + curve + spread;
            }
            if (ny < 0 || ny > 1) ny = Math.random();

            const rgb = pickColdColor(true);
            dustSpecks.push({
                x: nx * width,
                y: ny * height,
                size: 0.65 + Math.random() * 0.75,
                rgb,
                baseAlpha: 0.12 + Math.random() * 0.34,
                revealAt: 2.1 + Math.random() * 4.9,
                revealDur: 1.4 + Math.random() * 1.4,
                twinklePhase: Math.random() * Math.PI * 2,
                twinkleSpeed: 0.6 + Math.random() * 1.2,
                driftSpeed: 0.45 + Math.random() * 0.45
            });
        }

        // 2. Capas de estrellas principales (profundidad lejana, media y cercana)
        stars = [];
        const starCount = Math.round(1350 * densityScale);
        for (let i = 0; i < starCount; i++) {
            let nx = Math.random();
            let ny = Math.random();
            if (Math.random() < 0.45) {
                const spread = (Math.random() + Math.random() - 1) * 0.26;
                const curve = Math.sin(nx * 5.2 + 0.6) * 0.055;
                ny = Math.max(0.01, Math.min(0.99, 0.62 - nx * 0.34 + curve + spread));
            }

            // Capa 0: fondo lejano | Capa 1: profundidad media | Capa 2: estrellas nítidas cercanas
            const depthRoll = Math.random();
            const layer = depthRoll < 0.64 ? 0 : depthRoll < 0.91 ? 1 : 2;
            const bandBoost = galaxyBandWeight(nx, ny);
            const rgb = pickColdColor(layer === 0);

            // Aparición progresiva: primeras estrellas dispersas (0.1..1.8s), luego aumento progresivo (1.4..6.4s)
            let revealAt;
            if (i < Math.round(starCount * 0.07)) {
                revealAt = 0.1 + Math.random() * 1.3;
            } else if (i < Math.round(starCount * 0.32)) {
                revealAt = 1.1 + Math.random() * 2.2;
            } else {
                revealAt = 2.4 + Math.random() * 4.2;
            }

            // Algunas estrellas aumentan suavemente su brillo ocasionalmente y vuelven a su intensidad original
            const canFlare = layer >= 1 && Math.random() < 0.24;
            const driftVar = 0.72 + Math.random() * 0.56;

            stars.push({
                x: nx * width,
                y: ny * height,
                layer,
                radius: layer === 0 ? 0.65 + Math.random() * 0.6 : layer === 1 ? 0.9 + Math.random() * 0.85 : 1.25 + Math.random() * 1.05,
                glowScale: layer === 0 ? 2.8 : layer === 1 ? 4.4 : 6.2,
                rgb,
                stamp: getStampForColor(rgb),
                baseAlpha: (layer === 0 ? 0.32 : layer === 1 ? 0.55 : 0.78) + Math.random() * 0.22 + bandBoost * 0.08,
                revealAt,
                revealDur: 1.1 + Math.random() * 1.4,
                twinklePhase: Math.random() * Math.PI * 2,
                twinkleSpeed: 0.75 + Math.random() * 1.9,
                twinkleAmp: 0.14 + Math.random() * 0.22,
                driftX: (layer === 0 ? 0.55 : layer === 1 ? 1.15 : 1.95) * driftVar,
                driftY: (layer === 0 ? -0.18 : layer === 1 ? -0.35 : -0.58) * driftVar,
                canFlare,
                nextFlareAt: canFlare ? 4.2 + Math.random() * 10.5 : 9999,
                flareElapsed: -1,
                flareDuration: 2.2 + Math.random() * 1.5
            });
        }

        // 3. Estrellas de cuatro puntas (pocas, elegantes, con destellos ocasionales)
        fourPointStars = [];
        const sparkleCount = width < 768 ? 11 : 18;
        for (let i = 0; i < sparkleCount; i++) {
            const nx = 0.05 + Math.random() * 0.9;
            const ny = 0.05 + Math.random() * 0.9;
            const rgb = Math.random() < 0.5 ? "255, 255, 255" : Math.random() < 0.65 ? "234, 244, 255" : "184, 222, 255";
            fourPointStars.push({
                x: nx * width,
                y: ny * height,
                arm: (width < 768 ? 5.5 : 7) + Math.random() * (width < 768 ? 6 : 9),
                rgb,
                stamp: getStampForColor(rgb),
                revealAt: 1.8 + Math.random() * 4.4,
                revealDur: 1.3 + Math.random() * 0.9,
                phase: Math.random() * Math.PI * 2,
                speed: 0.7 + Math.random() * 0.85,
                driftX: 1.1 + Math.random() * 0.5,
                driftY: -0.35,
                nextGlintAt: 4.5 + Math.random() * 7.5,
                glintElapsed: -1,
                glintDuration: 2.0 + Math.random() * 1.1
            });
        }

        meteors = [];
        nextMeteorAt = 2.6 + Math.random() * 1.6;
    }

    function syncSize(regenerate = true) {
        const rect = starryScene.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (regenerate || stars.length === 0) {
            generateGalaxy();
        }
    }

    function spawnMeteor() {
        const goLeft = Math.random() < 0.68;
        const startFromTop = Math.random() < 0.76;
        const x = startFromTop
            ? width * (0.1 + Math.random() * 0.8)
            : goLeft
                ? width + 18
                : -18;
        const y = startFromTop ? -18 : height * (0.06 + Math.random() * 0.42);
        const speed = (width < 768 ? 160 : 215) + Math.random() * 95;
        const angle = goLeft
            ? Math.PI * (0.68 + Math.random() * 0.14)
            : Math.PI * (0.18 + Math.random() * 0.14);

        meteors.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            trailLen: (width < 768 ? 90 : 140) + Math.random() * 70,
            life: 0,
            maxLife: 1.85 + Math.random() * 1.15
        });
    }

    function smoothStep(t) {
        const c = Math.max(0, Math.min(1, t));
        return c * c * (3 - 2 * c);
    }

    function drawFourPointSparkle(x, y, arm, alpha, rgb, stamp) {
        ctx.save();
        // Halo suave central
        const haloSize = arm * 1.65;
        ctx.globalAlpha = alpha * 0.72;
        ctx.drawImage(stamp, x - haloSize * 0.5, y - haloSize * 0.5, haloSize, haloSize);

        // Cruz de cuatro puntas afiladas estilo rombo alargado
        const core = Math.max(1.1, arm * 0.13);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgba(${rgb}, 1)`;

        ctx.beginPath();
        ctx.moveTo(x, y - arm);
        ctx.quadraticCurveTo(x + core * 0.45, y - core * 0.45, x + arm * 0.88, y);
        ctx.quadraticCurveTo(x + core * 0.45, y + core * 0.45, x, y + arm);
        ctx.quadraticCurveTo(x - core * 0.45, y + core * 0.45, x - arm * 0.88, y);
        ctx.quadraticCurveTo(x - core * 0.45, y - core * 0.45, x, y - arm);
        ctx.closePath();
        ctx.fill();

        // Núcleo blanco nítido
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.9, arm * 0.14), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function render(timestamp) {
        if (!starryScene.classList.contains("active")) {
            animFrame = null;
            return;
        }

        if (!lastTime) lastTime = timestamp;
        const delta = Math.min((timestamp - lastTime) / 1000, 0.05);
        lastTime = timestamp;
        elapsed += delta;

        if (width === 0 || height === 0) {
            syncSize(true);
        }

        // Fondo negro profundo espacial
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, width, height);

        // Polvo galáctico suave precalculado (aparece progresivamente a partir de ~2.0s)
        if (dustCanvas) {
            const hazeReveal = smoothStep((elapsed - 2.0) / 4.2);
            if (hazeReveal > 0.005) {
                ctx.globalAlpha = hazeReveal;
                ctx.drawImage(dustCanvas, 0, 0);
            }
        }

        // Micro-polvo estelar
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < dustSpecks.length; i++) {
            const d = dustSpecks[i];
            if (elapsed < d.revealAt) continue;

            d.x += d.driftSpeed * delta;
            d.y -= d.driftSpeed * 0.28 * delta;
            if (d.x > width + 2) d.x = -2;
            if (d.y < -2) d.y = height + 2;

            const fade = smoothStep((elapsed - d.revealAt) / d.revealDur);
            const twinkle = 0.78 + 0.22 * Math.sin(elapsed * d.twinkleSpeed + d.twinklePhase);
            const alpha = d.baseAlpha * fade * twinkle;
            if (alpha <= 0.01) continue;

            ctx.globalAlpha = alpha;
            ctx.fillStyle = `rgb(${d.rgb})`;
            ctx.fillRect(d.x, d.y, d.size, d.size);
        }

        // Estrellas principales con profundidades y destellos ocasionales
        for (let i = 0; i < stars.length; i++) {
            const s = stars[i];
            if (elapsed < s.revealAt) continue;

            s.x += s.driftX * delta;
            s.y += s.driftY * delta;
            if (s.x > width + 6) s.x = -6;
            if (s.y < -6) s.y = height + 6;

            const fade = smoothStep((elapsed - s.revealAt) / s.revealDur);
            const twinkleWave =
                Math.sin(elapsed * s.twinkleSpeed + s.twinklePhase) * 0.7 +
                Math.cos(elapsed * (s.twinkleSpeed * 0.53) + s.twinklePhase * 1.4) * 0.3;
            const twinkle = (1 - s.twinkleAmp) + s.twinkleAmp * (0.5 + 0.5 * twinkleWave);

            // Destello ocasional suave que sube el brillo y vuelve a la normalidad
            let flareBoost = 0;
            if (s.canFlare && elapsed >= s.nextFlareAt) {
                s.flareElapsed = 0;
                s.nextFlareAt = elapsed + 6.5 + Math.random() * 12;
            }
            if (s.flareElapsed >= 0) {
                s.flareElapsed += delta;
                if (s.flareElapsed >= s.flareDuration) {
                    s.flareElapsed = -1;
                } else {
                    flareBoost = Math.sin((s.flareElapsed / s.flareDuration) * Math.PI) * 0.95;
                }
            }

            const alpha = Math.min(1, s.baseAlpha * fade * twinkle + flareBoost * 0.58);
            if (alpha <= 0.01) continue;

            if (s.layer === 0 && flareBoost < 0.05) {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = `rgb(${s.rgb})`;
                ctx.fillRect(s.x, s.y, s.radius * 1.4, s.radius * 1.4);
            } else {
                const stampSize = s.radius * s.glowScale * (1 + flareBoost * 0.55);
                ctx.globalAlpha = alpha;
                ctx.drawImage(s.stamp, s.x - stampSize * 0.5, s.y - stampSize * 0.5, stampSize, stampSize);
            }
        }

        // Estrellas de cuatro puntas elegantes (con destello ocasional sutil)
        for (let i = 0; i < fourPointStars.length; i++) {
            const sp = fourPointStars[i];
            if (elapsed < sp.revealAt) continue;

            sp.x += sp.driftX * delta;
            sp.y += sp.driftY * delta;
            if (sp.x > width + 20) sp.x = -20;
            if (sp.y < -20) sp.y = height + 20;

            const fade = smoothStep((elapsed - sp.revealAt) / sp.revealDur);
            const pulse = 0.6 + 0.32 * Math.sin(elapsed * sp.speed + sp.phase);

            let glintBoost = 0;
            if (elapsed >= sp.nextGlintAt) {
                sp.glintElapsed = 0;
                sp.nextGlintAt = elapsed + 6.0 + Math.random() * 9.5;
            }
            if (sp.glintElapsed >= 0) {
                sp.glintElapsed += delta;
                if (sp.glintElapsed >= sp.glintDuration) {
                    sp.glintElapsed = -1;
                } else {
                    glintBoost = Math.sin((sp.glintElapsed / sp.glintDuration) * Math.PI) * 0.36;
                }
            }

            const alpha = Math.min(1, fade * (pulse + glintBoost));
            if (alpha <= 0.02) continue;

            drawFourPointSparkle(
                sp.x,
                sp.y,
                sp.arm * (0.85 + pulse * 0.18 + glintBoost * 0.45),
                alpha,
                sp.rgb,
                sp.stamp
            );
        }

        // Meteoros suaves escalonados con estela azul blanquecina
        if (elapsed >= nextMeteorAt) {
            if (meteors.length < 3) {
                spawnMeteor();
            }
            nextMeteorAt = elapsed + 1.5 + Math.random() * 2.1;
        }

        for (let i = meteors.length - 1; i >= 0; i--) {
            const m = meteors[i];
            m.life += delta;
            if (m.life >= m.maxLife) {
                meteors.splice(i, 1);
                continue;
            }

            m.x += m.vx * delta;
            m.y += m.vy * delta;

            const progress = m.life / m.maxLife;
            const alpha = Math.sin(progress * Math.PI) * 0.9;
            const speedMag = Math.hypot(m.vx, m.vy) || 1;
            const tailX = m.x - (m.vx / speedMag) * m.trailLen * (0.55 + progress * 0.45);
            const tailY = m.y - (m.vy / speedMag) * m.trailLen * (0.55 + progress * 0.45);

            const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
            grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
            grad.addColorStop(0.22, `rgba(186, 224, 255, ${(alpha * 0.72).toFixed(3)})`);
            grad.addColorStop(0.6, `rgba(74, 146, 218, ${(alpha * 0.28).toFixed(3)})`);
            grad.addColorStop(1, "rgba(24, 62, 114, 0)");

            ctx.globalAlpha = 1;
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.9;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();

            // Cabeza luminosa fría
            const headStamp = stamps.blueWhite;
            ctx.globalAlpha = alpha;
            ctx.drawImage(headStamp, m.x - 9, m.y - 9, 18, 18);
        }

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;

        animFrame = requestAnimationFrame(render);
    }

    function activateStarrySky() {
        if (hasStarted) return;
        hasStarted = true;

        starryScene.setAttribute("aria-hidden", "false");
        starryScene.classList.add("active");
        elapsed = 0;
        lastTime = 0;
        syncSize(true);

        requestAnimationFrame(() => {
            starryScene.classList.add("galaxy-bloom");
            blackoutEl.classList.remove("active");
            blackoutEl.dataset.phase = "starry-sky-active";
            if (animFrame === null) {
                animFrame = requestAnimationFrame(render);
            }
        });
    }

    blackoutEl.addEventListener("moon:blackoutReady", activateStarrySky);

    window.addEventListener("resize", () => {
        if (starryScene.classList.contains("active")) {
            syncSize(true);
        }
    });
})();

// ==========================================
// FASE 3: BELUGA Y MANTARRAYAS ANIMADAS EN #STARRY-SKY-SCENE
// ==========================================

(() => {
    const SPRITE_PATH = "images/transicion_espacial/imagesbeluga_mantarayas.png";
    const starryScene = document.getElementById("starry-sky-scene");
    const canvas = document.getElementById("cosmos-creatures-canvas");
    if (!starryScene || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrame = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let elapsed = 0;
    let started = false;

    let spritesReady = false;
    let sprites = null;
    const wakeParticles = [];

    function clipPolygonSprite(img, points, padBox) {
        const [bx, by, bw, bh] = padBox;
        const c = document.createElement("canvas");
        c.width = bw;
        c.height = bh;
        const sctx = c.getContext("2d");

        sctx.save();
        sctx.beginPath();
        points.forEach(([px, py], idx) => {
            if (idx === 0) sctx.moveTo(px - bx, py - by);
            else sctx.lineTo(px - bx, py - by);
        });
        sctx.closePath();
        sctx.clip();
        sctx.drawImage(img, -bx, -by);
        sctx.restore();
        return c;
    }

    function buildSprites(img) {
        // Recorte limpio por polígonos sin intersecciones sobre el sheet 1536x1024
        sprites = {
            beluga: clipPolygonSprite(
                img,
                [
                    [0, 340],
                    [150, 340],
                    [520, 220],
                    [540, 0],
                    [1190, 0],
                    [1190, 460],
                    [990, 480],
                    [860, 620],
                    [480, 780],
                    [480, 1024],
                    [0, 1024]
                ],
                [20, 55, 1165, 945]
            ),
            mantaTL: clipPolygonSprite(
                img,
                [
                    [0, 0],
                    [540, 0],
                    [520, 220],
                    [150, 340],
                    [0, 340]
                ],
                [70, 55, 420, 275]
            ),
            mantaTR: clipPolygonSprite(
                img,
                [
                    [1195, 125],
                    [1520, 125],
                    [1520, 375],
                    [1195, 375]
                ],
                [1195, 125, 325, 250]
            ),
            mantaBM: clipPolygonSprite(
                img,
                [
                    [480, 780],
                    [860, 620],
                    [940, 960],
                    [480, 960]
                ],
                [520, 665, 415, 295]
            ),
            mantaBR: clipPolygonSprite(
                img,
                [
                    [870, 715],
                    [990, 480],
                    [1536, 480],
                    [1536, 940],
                    [930, 940],
                    [870, 790]
                ],
                [870, 480, 660, 440]
            )
        };
        spritesReady = true;
    }

    const sheetImg = new Image();
    sheetImg.onload = () => buildSprites(sheetImg);
    sheetImg.src = SPRITE_PATH;

    // Configuración independiente de la beluga y las 4 mantarrayas (profundidad, velocidad y trayectoria propias)
    const belugaState = {
        progress: -0.22,
        speed: 0.038, // cruce sereno y lento (~28-32s completo)
        fadeInAt: 2.2
    };

    const mantaConfigs = [
        {
            key: "mantaTR",
            depth: "far",
            dir: -1, // derecha -> izquierda
            progress: 0.14,
            speed: 0.022,
            baseY: 0.19,
            waveAmpY: 22,
            waveFreq: 0.42,
            baseScale: 0.44,
            alpha: 0.62,
            flapSpeed: 1.35,
            flapAmp: 8,
            flapPhase: 0.4,
            fadeInAt: 1.6
        },
        {
            key: "mantaTL",
            depth: "mid",
            dir: 1, // izquierda -> derecha
            progress: 0.06,
            speed: 0.028,
            baseY: 0.28,
            waveAmpY: 32,
            waveFreq: 0.36,
            baseScale: 0.66,
            alpha: 0.82,
            flapSpeed: 1.6,
            flapAmp: 12,
            flapPhase: 2.1,
            fadeInAt: 2.8
        },
        {
            key: "mantaBM",
            depth: "mid",
            dir: -1, // derecha -> izquierda
            progress: 0.36,
            speed: 0.026,
            baseY: 0.74,
            waveAmpY: 26,
            waveFreq: 0.48,
            baseScale: 0.62,
            alpha: 0.76,
            flapSpeed: 1.72,
            flapAmp: 11,
            flapPhase: 4.0,
            fadeInAt: 3.4
        },
        {
            key: "mantaBR",
            depth: "near",
            dir: -1, // derecha -> izquierda primer plano
            progress: 0.02,
            speed: 0.032,
            baseY: 0.66,
            waveAmpY: 38,
            waveFreq: 0.32,
            baseScale: 0.84,
            alpha: 0.95,
            flapSpeed: 1.25,
            flapAmp: 15,
            flapPhase: 1.3,
            fadeInAt: 4.2
        }
    ];

    function syncSize() {
        const rect = starryScene.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function smoothFade(t) {
        const c = Math.max(0, Math.min(1, t));
        return c * c * (3 - 2 * c);
    }

    function drawFluidBeluga(cx, cy, drawW, drawH, alpha) {
        const sprite = sprites.beluga;
        const sw = sprite.width;
        const sh = sprite.height;
        const strips = 20;

        // Ligero resplandor frío espacial alrededor de la beluga
        ctx.save();
        ctx.globalAlpha = alpha * 0.16;
        const aura = ctx.createRadialGradient(cx, cy, drawW * 0.1, cx, cy, drawW * 0.56);
        aura.addColorStop(0, "rgba(196, 232, 255, 0.85)");
        aura.addColorStop(0.55, "rgba(92, 162, 224, 0.25)");
        aura.addColorStop(1, "rgba(30, 82, 146, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, drawW * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const pitch = Math.sin(elapsed * 0.85) * 0.048;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(pitch);
        ctx.globalAlpha = alpha;

        // Ondulación progresiva por franjas desde la cola (u=0) hasta la cabeza (u=1)
        for (let i = 0; i < strips; i++) {
            const u0 = i / strips;
            const u1 = (i + 1) / strips;
            const uMid = (u0 + u1) * 0.5;

            const sx = u0 * sw;
            const sliceSrcW = (u1 - u0) * sw + 0.8;
            const dx = (u0 - 0.5) * drawW;
            const sliceDstW = (u1 - u0) * drawW + 1.2;

            // La cola oscila con mayor amplitud; la cabeza apenas cabecea con suavidad
            const tailWeight = Math.pow(Math.max(0, 1 - uMid * 1.15), 1.65);
            const waveDy =
                Math.sin(elapsed * 2.15 - uMid * 4.6) * (drawH * 0.052) * tailWeight +
                Math.sin(elapsed * 1.15 + uMid * 1.4) * (drawH * 0.012);
            const sliceScaleY = 1 + Math.cos(elapsed * 2.15 - uMid * 4.6) * 0.025 * tailWeight;

            ctx.drawImage(
                sprite,
                sx,
                0,
                sliceSrcW,
                sh,
                dx,
                -drawH * 0.5 * sliceScaleY + waveDy,
                sliceDstW,
                drawH * sliceScaleY
            );
        }
        ctx.restore();
    }

    function drawFlappingManta(cfg, cx, cy, drawW, drawH, alpha) {
        const sprite = sprites[cfg.key];
        const sw = sprite.width;
        const sh = sprite.height;
        const strips = 14;

        ctx.save();
        ctx.translate(cx, cy);
        const glideTilt = Math.cos(elapsed * cfg.waveFreq + cfg.flapPhase) * 0.075 * cfg.dir;
        ctx.rotate(glideTilt);
        ctx.globalAlpha = alpha;

        // Aleteo simétrico orgánico desde el centro del cuerpo hacia las puntas de las alas
        const wingBeat = Math.sin(elapsed * cfg.flapSpeed + cfg.flapPhase);
        for (let i = 0; i < strips; i++) {
            const u0 = i / strips;
            const u1 = (i + 1) / strips;
            const uMid = (u0 + u1) * 0.5;
            const distFromSpine = Math.abs(uMid - 0.48) * 2.08;

            const sx = u0 * sw;
            const sliceSrcW = (u1 - u0) * sw + 0.8;
            const dx = (u0 - 0.5) * drawW;
            const sliceDstW = (u1 - u0) * drawW + 1.1;

            const phaseLag = distFromSpine * 1.25;
            const flapVal = Math.sin(elapsed * cfg.flapSpeed + cfg.flapPhase - phaseLag);
            const wingDy = flapVal * cfg.flapAmp * Math.pow(distFromSpine, 1.35);
            const strokeCompression = 1 - Math.abs(wingBeat) * 0.09 * Math.pow(distFromSpine, 1.2);

            ctx.drawImage(
                sprite,
                sx,
                0,
                sliceSrcW,
                sh,
                dx,
                -drawH * 0.5 * strokeCompression + wingDy,
                sliceDstW,
                drawH * strokeCompression
            );
        }
        ctx.restore();
    }

    function updateAndDrawWake(delta) {
        for (let i = wakeParticles.length - 1; i >= 0; i--) {
            const p = wakeParticles[i];
            p.life += delta;
            if (p.life >= p.maxLife) {
                wakeParticles.splice(i, 1);
                continue;
            }
            p.x += p.vx * delta;
            p.y += p.vy * delta;

            const prog = p.life / p.maxLife;
            const alpha = Math.sin(prog * Math.PI) * p.alpha;
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 - prog * 0.35), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function render(timestamp) {
        if (!starryScene.classList.contains("active")) {
            animFrame = null;
            return;
        }

        if (!lastTime) lastTime = timestamp;
        const delta = Math.min((timestamp - lastTime) / 1000, 0.05);
        lastTime = timestamp;
        elapsed += delta;

        if (width === 0 || height === 0) {
            syncSize();
        }

        ctx.clearRect(0, 0, width, height);

        if (spritesReady) {
            const responsiveUnit = width < 768 ? width * 0.56 : Math.min(width * 0.28, 440);

            // 1. Mantarrayas lejanas primero (fondo -> medio)
            for (let i = 0; i < mantaConfigs.length; i++) {
                const m = mantaConfigs[i];
                if (m.depth === "near") continue;

                m.progress += m.speed * delta;
                if (m.progress > 1.22) m.progress = -0.22;

                const fade = smoothFade((elapsed - m.fadeInAt) / 1.8);
                if (fade <= 0.01) continue;

                const mx = m.dir === 1 ? m.progress * width : (1 - m.progress) * width;
                const my = m.baseY * height + Math.sin(elapsed * m.waveFreq + m.flapPhase) * m.waveAmpY;

                const spr = sprites[m.key];
                const mW = responsiveUnit * 0.46 * m.baseScale;
                const mH = mW * (spr.height / spr.width);
                drawFlappingManta(m, mx, my, mW, mH, m.alpha * fade);
            }

            // 2. Beluga protagonista cruzando suavemente desde el lateral izquierdo
            if (elapsed >= belugaState.fadeInAt) {
                belugaState.progress += belugaState.speed * delta;
                if (belugaState.progress > 1.26) belugaState.progress = -0.26;

                const belugaFade = smoothFade((elapsed - belugaState.fadeInAt) / 2.2);
                const bx = belugaState.progress * width;
                const by =
                    height * (0.56 - belugaState.progress * 0.14) +
                    Math.sin(elapsed * 0.72) * (width < 768 ? 16 : 26);

                const bW = width < 768 ? width * 0.62 : Math.min(width * 0.31, 480);
                const bH = bW * (sprites.beluga.height / sprites.beluga.width);

                // Estela tenue de micro-destellos fríos detrás de la cola de la beluga
                if (Math.random() < 0.45 && belugaFade > 0.25) {
                    wakeParticles.push({
                        x: bx - bW * 0.42 + (Math.random() - 0.5) * 26,
                        y: by + bH * 0.32 + (Math.random() - 0.5) * 24,
                        vx: -(8 + Math.random() * 14),
                        vy: 4 + Math.random() * 10,
                        size: 1.0 + Math.random() * 1.8,
                        life: 0,
                        maxLife: 1.3 + Math.random() * 0.9,
                        alpha: 0.42,
                        color: Math.random() < 0.55 ? "#eaf4ff" : "#a8d8ff"
                    });
                    if (wakeParticles.length > 42) wakeParticles.shift();
                }

                drawFluidBeluga(bx, by, bW, bH, 0.95 * belugaFade);
            }

            updateAndDrawWake(delta);

            // 3. Mantarraya en primer plano (profundidad cercana)
            for (let i = 0; i < mantaConfigs.length; i++) {
                const m = mantaConfigs[i];
                if (m.depth !== "near") continue;

                m.progress += m.speed * delta;
                if (m.progress > 1.22) m.progress = -0.22;

                const fade = smoothFade((elapsed - m.fadeInAt) / 1.8);
                if (fade <= 0.01) continue;

                const mx = (1 - m.progress) * width;
                const my = m.baseY * height + Math.sin(elapsed * m.waveFreq + m.flapPhase) * m.waveAmpY;

                const spr = sprites[m.key];
                const mW = responsiveUnit * 0.56 * m.baseScale;
                const mH = mW * (spr.height / spr.width);
                drawFlappingManta(m, mx, my, mW, mH, m.alpha * fade);
            }
        }

        animFrame = requestAnimationFrame(render);
    }

    function startCreatures() {
        if (started) return;
        started = true;
        elapsed = 0;
        lastTime = 0;
        syncSize();
        if (animFrame === null) {
            animFrame = requestAnimationFrame(render);
        }
    }

    window.addEventListener("resize", () => {
        if (starryScene.classList.contains("active")) {
            syncSize();
        }
    });

    const observer = new MutationObserver(() => {
        if (starryScene.classList.contains("active")) {
            startCreatures();
        }
    });

    observer.observe(starryScene, { attributes: true, attributeFilter: ["class"] });

    if (starryScene.classList.contains("active")) {
        startCreatures();
    }
})();

// ==========================================
// FASE 4: TEXTO CON PARTÍCULAS Y BOTÓN VAMOS EN #STARRY-SKY-SCENE
// ==========================================

(() => {
    const LINE_1_TEXT = "¿Y si vamos a otro mundo…?";
    const LINE_2_TEXT = "Uno a donde no mires a la raja JAJAJAJA";

    const starryScene = document.getElementById("starry-sky-scene");
    const overlay = document.getElementById("cosmos-story-overlay");
    const pCanvas = document.getElementById("cosmos-text-particles");
    const line1El = document.getElementById("cosmos-line-1");
    const line2El = document.getElementById("cosmos-line-2");
    const goBtn = document.getElementById("cosmos-go-btn");
    const nextCurtain = document.getElementById("cosmos-next-curtain");

    if (!starryScene || !overlay || !pCanvas || !line1El || !line2El || !goBtn) return;
    const pCtx = pCanvas.getContext("2d");
    if (!pCtx) return;

    let started = false;
    let transitioningNext = false;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let animFrame = null;
    let lastTime = 0;
    const sparks = [];
    const timers = [];

    function syncParticleCanvas() {
        const rect = pCanvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        pCanvas.width = Math.round(width * dpr);
        pCanvas.height = Math.round(height * dpr);
        pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function buildCharSpans(container, text) {
        container.innerHTML = "";
        const charSpans = [];
        const tokens = text.split(" ");
        tokens.forEach((word, wIdx) => {
            const wordSpan = document.createElement("span");
            wordSpan.className = "cosmos-word";
            for (const ch of Array.from(word)) {
                const span = document.createElement("span");
                span.className = "cosmos-char";
                span.textContent = ch;
                wordSpan.appendChild(span);
                charSpans.push(span);
            }
            container.appendChild(wordSpan);
            if (wIdx < tokens.length - 1) {
                const sp = document.createElement("span");
                sp.className = "cosmos-space";
                sp.innerHTML = "&nbsp;";
                container.appendChild(sp);
            }
        });
        return charSpans;
    }

    function emitCharParticles(charEl, burstCount = 5) {
        if (!width || !height) syncParticleCanvas();
        const canvasRect = pCanvas.getBoundingClientRect();
        const rect = charEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const cx = rect.left - canvasRect.left + rect.width * 0.5;
        const cy = rect.top - canvasRect.top + rect.height * 0.5;

        for (let i = 0; i < burstCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const offset = 10 + Math.random() * 18;
            const startX = cx + Math.cos(angle) * offset;
            const startY = cy + Math.sin(angle) * offset;
            sparks.push({
                x: startX,
                y: startY,
                vx: (cx - startX) * 1.45 + (Math.random() - 0.5) * 12,
                vy: (cy - startY) * 1.45 - 8 - Math.random() * 14,
                size: 1.2 + Math.random() * 1.9,
                life: 0,
                maxLife: 0.62 + Math.random() * 0.45,
                color: Math.random() < 0.5 ? "#ffffff" : "#a8dcff"
            });
        }
        if (sparks.length > 160) {
            sparks.splice(0, sparks.length - 160);
        }
    }

    function renderParticles(ts) {
        if (!starryScene.classList.contains("active")) {
            animFrame = null;
            return;
        }
        if (!lastTime) lastTime = ts;
        const dt = Math.min((ts - lastTime) / 1000, 0.05);
        lastTime = ts;

        pCtx.clearRect(0, 0, width, height);
        pCtx.save();
        pCtx.globalCompositeOperation = "lighter";

        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life += dt;
            if (s.life >= s.maxLife) {
                sparks.splice(i, 1);
                continue;
            }
            s.vx *= 0.94;
            s.vy *= 0.94;
            s.x += s.vx * dt;
            s.y += s.vy * dt;

            const prog = s.life / s.maxLife;
            const alpha = Math.sin(prog * Math.PI) * 0.92;
            pCtx.globalAlpha = alpha;
            pCtx.fillStyle = s.color;
            pCtx.shadowColor = "#9ad6ff";
            pCtx.shadowBlur = 7;
            pCtx.beginPath();
            pCtx.arc(s.x, s.y, s.size * (1 - prog * 0.3), 0, Math.PI * 2);
            pCtx.fill();
        }
        pCtx.restore();

        if (sparks.length > 0 || !transitioningNext) {
            animFrame = requestAnimationFrame(renderParticles);
        } else {
            animFrame = null;
        }
    }

    function revealSequence(spans, stepMs, onDone) {
        spans.forEach((span, idx) => {
            const id = setTimeout(() => {
                span.classList.add("is-lit");
                emitCharParticles(span, 4);
                if (idx === spans.length - 1 && typeof onDone === "function") {
                    const doneId = setTimeout(onDone, 750);
                    timers.push(doneId);
                }
            }, idx * stepMs);
            timers.push(id);
        });
    }

    function startStorySequence() {
        if (started) return;
        started = true;
        syncParticleCanvas();
        overlay.setAttribute("aria-hidden", "false");

        const line1Spans = buildCharSpans(line1El, LINE_1_TEXT);
        const line2Spans = buildCharSpans(line2El, LINE_2_TEXT);

        if (animFrame === null) {
            lastTime = 0;
            animFrame = requestAnimationFrame(renderParticles);
        }

        // Esperar a que las estrellas y la beluga inicien antes de formar las letras
        const startId = setTimeout(() => {
            revealSequence(line1Spans, 54, () => {
                // Breve pausa después de la primera frase
                const pauseId = setTimeout(() => {
                    revealSequence(line2Spans, 48, () => {
                        goBtn.disabled = false;
                        goBtn.classList.add("is-visible");
                    });
                }, 900);
                timers.push(pauseId);
            });
        }, 4200);
        timers.push(startId);
    }

    goBtn.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch" && !goBtn.disabled) {
            goBtn.classList.add("is-touch-glow");
        }
    });

    goBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (goBtn.disabled || transitioningNext) return;
        transitioningNext = true;
        goBtn.disabled = true;
        if (typeof window.primeHaikyuuMusicInGesture === "function") {
            window.primeHaikyuuMusicInGesture();
        }

        starryScene.classList.add("is-exiting-next");
        if (nextCurtain) {
            nextCurtain.classList.add("active");
            nextCurtain.dataset.phase = "next-scene-transition";
        }

        setTimeout(() => {
            if (nextCurtain) {
                nextCurtain.dataset.phase = "next-scene-ready";
                nextCurtain.dispatchEvent(new CustomEvent("cosmos:nextSceneReady", { bubbles: true }));
            }
        }, 1550);
    });

    window.addEventListener("resize", () => {
        if (starryScene.classList.contains("active")) {
            syncParticleCanvas();
        }
    });

    const observer = new MutationObserver(() => {
        if (starryScene.classList.contains("active")) {
            startStorySequence();
        }
    });

    observer.observe(starryScene, { attributes: true, attributeFilter: ["class"] });

    if (starryScene.classList.contains("active")) {
        startStorySequence();
    }
})();

// ==========================================
// FASE 5: CONEXIÓN DE TRANSICIÓN ESPACIAL A ESCENA HAIKYUU
// ==========================================
(() => {
    const starryScene = document.getElementById("starry-sky-scene");
    const nextCurtain = document.getElementById("cosmos-next-curtain");
    const haikyuuScene = document.getElementById("haikyuu-scene");
    if (!starryScene || !nextCurtain || !haikyuuScene) return;

    let entered = false;

    function enterHaikyuuScene() {
        if (entered) return;
        entered = true;

        haikyuuScene.setAttribute("aria-hidden", "false");
        haikyuuScene.dataset.phase = "entering";
        haikyuuScene.classList.add("active");

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                haikyuuScene.classList.add("is-revealed");
            });
        });

        setTimeout(() => {
            starryScene.classList.remove("active");
            starryScene.setAttribute("aria-hidden", "true");
            nextCurtain.classList.remove("active");
            nextCurtain.dataset.phase = "haikyuu-active";
            haikyuuScene.dataset.phase = "ready";
            haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:sceneEntered", { bubbles: true }));
        }, 1050);
    }

    nextCurtain.addEventListener("cosmos:nextSceneReady", enterHaikyuuScene);
})();

// ==========================================
// FASE 6: ENTRADA DARK CINEMATOGRÁFICA DE HAIKYUU
// ==========================================
(() => {
    const haikyuuScene = document.getElementById("haikyuu-scene");
    const stageEl = document.getElementById("haikyuu-stage");
    const gymLayer = document.getElementById("haikyuu-gym-layer");
    const gymImg = document.getElementById("haikyuu-gym-img");
    const atmoCanvas = document.getElementById("haikyuu-atmo-canvas");
    const fxCanvas = document.getElementById("haikyuu-fx-canvas");
    const paintCanvas = document.getElementById("haikyuu-paint-canvas");
    const ballShadow = document.getElementById("haikyuu-ball-shadow");
    const ballTargetRing = document.getElementById("haikyuu-ball-target-ring");
    const ballBtn = document.getElementById("haikyuu-ball-btn");
    const ballSquash = document.getElementById("haikyuu-ball-squash");
    const ballImg = document.getElementById("haikyuu-ball-img");
    const ballCue = document.getElementById("haikyuu-ball-cue");
    const hinataLayer = document.getElementById("haikyuu-character-layer");
    const hinataEl = document.getElementById("haikyuu-hinata");
    const hinataDialogueEl = document.getElementById("haikyuu-hinata-dialogue");
    const introLayer = document.getElementById("haikyuu-intro-layer");
    const introScreen1 = document.getElementById("haikyuu-intro-screen-1");
    const introScreen2 = document.getElementById("haikyuu-intro-screen-2");
    const introStartBtn = document.getElementById("haikyuu-intro-start-btn");
    const activityLayer = document.getElementById("haikyuu-activity-layer");
    const rallyHudEl = document.getElementById("haikyuu-rally-hud");
    const rallyCounterEl = document.getElementById("haikyuu-rally-counter");
    const rallyPipEls = rallyHudEl ? Array.from(rallyHudEl.querySelectorAll(".haikyuu-rally-pip")) : [];
    const receiveCueEl = document.getElementById("haikyuu-receive-cue");
    const rallyBallBtn = document.getElementById("haikyuu-rally-ball-btn");
    const rallyBallSquash = document.getElementById("haikyuu-rally-ball-squash");
    const rallyBallImg = document.getElementById("haikyuu-rally-ball-img");
    const rallyCompleteEl = document.getElementById("haikyuu-rally-complete");
    const rewardLayer = document.getElementById("haikyuu-reward-layer");
    const giftBoxBtn = document.getElementById("haikyuu-gift-box-btn");
    const giftBoxImg = document.getElementById("haikyuu-gift-box-img");
    const photocardWrap = document.getElementById("haikyuu-photocard-wrap");
    const photocardImg = document.getElementById("haikyuu-photocard-img");
    const closeGiftBtn = document.getElementById("haikyuu-close-gift-btn");
    const giftTrollMsg = document.getElementById("haikyuu-gift-troll-msg");
    const novelLayer = document.getElementById("haikyuu-novel-layer");
    const novelCharStage = document.getElementById("haikyuu-novel-char-stage");
    const novelCharImg = document.getElementById("haikyuu-novel-char-img");
    const novelDialogueBox = document.getElementById("haikyuu-novel-dialogue-box");
    const novelDialogueText = document.getElementById("haikyuu-novel-dialogue-text");
    const novelPrevBtn = document.getElementById("haikyuu-novel-prev-btn");
    const novelNextBtn = document.getElementById("haikyuu-novel-next-btn");
    const novelProgressEl = document.getElementById("haikyuu-novel-progress");
    const novelProgressText = document.getElementById("haikyuu-novel-progress-text");
    const novelProgressPips = novelProgressEl
        ? Array.from(novelProgressEl.querySelectorAll(".haikyuu-novel-progress-pip"))
        : [];
    const haikyuuAudio = document.getElementById("haikyuu-scene-audio");
    const haikyuuMusicToggleBtn = document.getElementById("haikyuu-music-toggle");
    const haikyuuMusicStateText = document.getElementById("haikyuu-music-state-text");
    const haikyuuMusicStateShort = document.getElementById("haikyuu-music-state-short");

    if (!haikyuuScene || !stageEl || !fxCanvas || !ballShadow || !ballBtn || !ballSquash || !ballImg) {
        return;
    }

    const atmoCtx = atmoCanvas ? atmoCanvas.getContext("2d") : null;
    const fxCtx = fxCanvas.getContext("2d");
    const paintCtx = paintCanvas ? paintCanvas.getContext("2d") : null;
    const REST_BEFORE_VIBRATION_MS = 650;
    const VIBRATION_RAMP_MS = 3800;
    const HINATA_IDLE_DELAY_MS = 5000;

    let cutoutApplied = false;
    let cleanBallDataUrl = "";
    let animationStarted = false;
    let physicsRaf = null;
    let fxRaf = null;
    let atmoRaf = null;
    let paintRaf = null;
    let lastTime = 0;
    let gymRevealedMode = false;
    let gymRevealStarted = false;
    let gymPreloaded = false;

    const HAIKYUU_TARGET_VOLUME = 0.44;
    let haikyuuMusicEnabled = true;
    let haikyuuBallHasDropped = false;
    let haikyuuMusicHasPlayedOnce = false;
    let haikyuuAudioPrimed = false;

    function syncHaikyuuMusicUi() {
        const isPlaying = Boolean(
            haikyuuMusicEnabled &&
            haikyuuBallHasDropped &&
            haikyuuAudio &&
            !haikyuuAudio.paused
        );
        const stateLabel = !haikyuuMusicEnabled
            ? "off"
            : !haikyuuBallHasDropped
                ? "standby"
                : isPlaying
                    ? "playing"
                    : "paused";

        haikyuuScene.dataset.musicEnabled = haikyuuMusicEnabled ? "true" : "false";
        haikyuuScene.dataset.musicState = stateLabel;

        if (haikyuuAudio) {
            haikyuuScene.dataset.musicPaused = String(haikyuuAudio.paused);
        }
        if (haikyuuMusicStateText) {
            haikyuuMusicStateText.textContent = haikyuuMusicEnabled ? "ON" : "OFF";
        }
        if (haikyuuMusicStateShort) {
            haikyuuMusicStateShort.textContent = haikyuuMusicEnabled ? "ON" : "OFF";
        }
        if (haikyuuMusicToggleBtn) {
            haikyuuMusicToggleBtn.setAttribute("aria-pressed", haikyuuMusicEnabled ? "true" : "false");
            haikyuuMusicToggleBtn.classList.toggle("is-on", haikyuuMusicEnabled);
            haikyuuMusicToggleBtn.classList.toggle("is-off", !haikyuuMusicEnabled);
            haikyuuMusicToggleBtn.classList.toggle("is-playing", isPlaying);
        }
    }

    window.primeHaikyuuMusicInGesture = function primeHaikyuuMusicInGesture() {
        if (!haikyuuAudio || haikyuuAudioPrimed || haikyuuBallHasDropped) return;
        haikyuuAudioPrimed = true;
        try {
            haikyuuAudio.muted = true;
            haikyuuAudio.volume = 0;
            const p = haikyuuAudio.play();
            if (p && typeof p.then === "function") {
                p.then(() => {
                    if (!haikyuuBallHasDropped) {
                        haikyuuAudio.pause();
                        haikyuuAudio.currentTime = 0;
                    }
                    haikyuuAudio.muted = false;
                    haikyuuAudio.volume = HAIKYUU_TARGET_VOLUME;
                    syncHaikyuuMusicUi();
                }).catch(() => {
                    haikyuuAudio.muted = false;
                    haikyuuAudio.volume = HAIKYUU_TARGET_VOLUME;
                    syncHaikyuuMusicUi();
                });
            }
        } catch (_err) {
            haikyuuAudio.muted = false;
        }
    };

    function playHaikyuuMusicSafely(fromStart) {
        if (!haikyuuAudio || !haikyuuMusicEnabled || !haikyuuBallHasDropped) {
            syncHaikyuuMusicUi();
            return;
        }
        if (!haikyuuAudio.paused) {
            syncHaikyuuMusicUi();
            return;
        }
        try {
            if (fromStart || !haikyuuMusicHasPlayedOnce) {
                haikyuuAudio.currentTime = 0;
            }
            haikyuuAudio.muted = false;
            haikyuuAudio.volume = HAIKYUU_TARGET_VOLUME;
            const p = haikyuuAudio.play();
            haikyuuMusicHasPlayedOnce = true;
            if (p && typeof p.then === "function") {
                p.then(() => {
                    syncHaikyuuMusicUi();
                }).catch(() => {
                    syncHaikyuuMusicUi();
                });
            } else {
                syncHaikyuuMusicUi();
            }
        } catch (_err) {
            syncHaikyuuMusicUi();
        }
    }

    function triggerHaikyuuMusicOnFirstImpact() {
        if (haikyuuBallHasDropped) return;
        haikyuuBallHasDropped = true;
        if (gaaraSceneAudio && !gaaraSceneAudio.paused) {
            gaaraSceneAudio.pause();
        }
        if (haikyuuMusicEnabled) {
            playHaikyuuMusicSafely(true);
        } else {
            syncHaikyuuMusicUi();
        }
    }

    if (haikyuuAudio) {
        haikyuuAudio.addEventListener("canplay", () => {
            haikyuuScene.dataset.haikyuuAudioStatus = "ready";
        });
        haikyuuAudio.addEventListener("error", () => {
            haikyuuScene.dataset.haikyuuAudioStatus = "error";
        });
        haikyuuAudio.addEventListener("play", syncHaikyuuMusicUi);
        haikyuuAudio.addEventListener("pause", syncHaikyuuMusicUi);
    }

    if (haikyuuMusicToggleBtn) {
        haikyuuMusicToggleBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            haikyuuMusicEnabled = !haikyuuMusicEnabled;
            if (!haikyuuMusicEnabled) {
                if (haikyuuAudio && !haikyuuAudio.paused) {
                    haikyuuAudio.pause();
                }
            } else if (haikyuuBallHasDropped) {
                playHaikyuuMusicSafely(!haikyuuMusicHasPlayedOnce);
            }
            syncHaikyuuMusicUi();
        });
    }

    syncHaikyuuMusicUi();

    let state = "idle"; // idle | dropping | resting | vibrating | activated
    let x = 0;
    let vx = 0;
    let y = 0;
    let vy = 0;
    let gravity = 2800;
    let dropDistance = 640;
    let originFloorYForShadow = 500;
    let ballRadius = 105;
    let bounces = 0;
    let rotDeg = -28;
    let angVel = 95;

    let squashAmt = 0;
    let squashVel = 0;

    let restEnteredAt = 0;
    let vibrationStartedAt = 0;
    let vibX = 0;
    let vibY = 0;
    let vibRot = 0;

    let hinataTimer = null;
    let hinataShownOnce = false;
    let hinataVisible = false;
    let idleWaitStarted = false;
    let ballTouched = false;
    let shakeTimer = null;

    const particles = [];
    const shockRings = [];
    const dustMotes = [];
    let speedStreaks = [];

    function stripCheckerboardExterior() {
        if (cutoutApplied || !ballImg.complete || !ballImg.naturalWidth) return;
        cutoutApplied = true;

        try {
            const natW = ballImg.naturalWidth;
            const natH = ballImg.naturalHeight;
            const size = 512;
            const off = document.createElement("canvas");
            off.width = size;
            off.height = size;
            const octx = off.getContext("2d", { willReadFrequently: true });
            if (!octx) return;

            // Recorte cuadrado centrado sin deformar la relación de aspecto 1:1 del balón
            const cropSize = Math.min(natW, natH);
            const cropX = (natW - cropSize) * 0.5;
            const cropY = (natH - cropSize) * 0.5;
            octx.drawImage(ballImg, cropX, cropY, cropSize, cropSize, 0, 0, size, size);

            const imgData = octx.getImageData(0, 0, size, size);
            const data = imgData.data;
            const total = size * size;
            const visited = new Uint8Array(total);
            const queue = new Int32Array(total);
            let qHead = 0;
            let qTail = 0;

            const isOuterNeutral = (idx) => {
                const p = idx * 4;
                const r = data[p];
                const g = data[p + 1];
                const b = data[p + 2];
                const a = data[p + 3];
                if (a < 20) return true;
                const spread = Math.max(r, g, b) - Math.min(r, g, b);
                const lum = (r + g + b) / 3;
                return spread <= 22 && lum >= 112;
            };

            const enqueue = (idx) => {
                if (visited[idx]) return;
                if (!isOuterNeutral(idx)) return;
                visited[idx] = 1;
                queue[qTail++] = idx;
            };

            for (let xPos = 0; xPos < size; xPos++) {
                enqueue(xPos);
                enqueue((size - 1) * size + xPos);
            }
            for (let yPos = 0; yPos < size; yPos++) {
                enqueue(yPos * size);
                enqueue(yPos * size + (size - 1));
            }

            while (qHead < qTail) {
                const curr = queue[qHead++];
                data[curr * 4 + 3] = 0;

                const cx = curr % size;
                const cy = (curr - cx) / size;
                if (cx > 0) enqueue(curr - 1);
                if (cx < size - 1) enqueue(curr + 1);
                if (cy > 0) enqueue(curr - size);
                if (cy < size - 1) enqueue(curr + size);
            }

            let minX = size;
            let minY = size;
            let maxX = -1;
            let maxY = -1;

            for (let yPos = 1; yPos < size - 1; yPos++) {
                for (let xPos = 1; xPos < size - 1; xPos++) {
                    const idx = yPos * size + xPos;
                    const p = idx * 4;
                    if (data[p + 3] === 0) continue;
                    const hasEmptyNeighbor =
                        data[(idx - 1) * 4 + 3] === 0 ||
                        data[(idx + 1) * 4 + 3] === 0 ||
                        data[(idx - size) * 4 + 3] === 0 ||
                        data[(idx + size) * 4 + 3] === 0;
                    if (hasEmptyNeighbor) {
                        const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
                        if (lum > 72) {
                            data[p + 3] = Math.round(data[p + 3] * 0.42);
                        }
                    }
                    if (data[p + 3] > 28) {
                        if (xPos < minX) minX = xPos;
                        if (xPos > maxX) maxX = xPos;
                        if (yPos < minY) minY = yPos;
                        if (yPos > maxY) maxY = yPos;
                    }
                }
            }

            octx.putImageData(imgData, 0, 0);

            // Reencuadrar exactamente al círculo visible para evitar holgura inferior y conservar apoyo en la duela
            if (maxX > minX && maxY > minY) {
                const boxW = maxX - minX + 1;
                const boxH = maxY - minY + 1;
                const tightSize = Math.max(boxW, boxH);
                const pad = Math.round(tightSize * 0.015);
                const finalCanvas = document.createElement("canvas");
                finalCanvas.width = size;
                finalCanvas.height = size;
                const fctx = finalCanvas.getContext("2d");
                if (fctx) {
                    const destSize = size - pad * 2;
                    const dstW = (boxW / tightSize) * destSize;
                    const dstH = (boxH / tightSize) * destSize;
                    const dstX = (size - dstW) * 0.5;
                    const dstY = size - pad - dstH;
                    fctx.drawImage(off, minX, minY, boxW, boxH, dstX, dstY, dstW, dstH);
                    cleanBallDataUrl = finalCanvas.toDataURL("image/png");
                } else {
                    cleanBallDataUrl = off.toDataURL("image/png");
                }
            } else {
                cleanBallDataUrl = off.toDataURL("image/png");
            }
            ballImg.dataset.asset = "images/haikyuu_assets/haikyuu_volleyball.png";
            ballImg.src = cleanBallDataUrl;
            ballImg.style.clipPath = "none";
            if (rallyBallImg) {
                rallyBallImg.dataset.asset = "images/haikyuu_assets/haikyuu_volleyball.png";
                rallyBallImg.src = cleanBallDataUrl;
                rallyBallImg.style.clipPath = "none";
            }
        } catch (_err) {
            // Respaldo CSS clip-path
        }
    }

    if (ballImg.complete && ballImg.naturalWidth > 0) {
        stripCheckerboardExterior();
    } else {
        ballImg.addEventListener("load", stripCheckerboardExterior, { once: true });
    }

    function syncAtmoCanvas() {
        if (!atmoCanvas || !atmoCtx) return;
        const rect = haikyuuScene.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (atmoCanvas.width !== w || atmoCanvas.height !== h) {
            atmoCanvas.width = w;
            atmoCanvas.height = h;
        }
        atmoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedDustMotes() {
        if (dustMotes.length > 0) return;
        const rect = haikyuuScene.getBoundingClientRect();
        const w = rect.width || window.innerWidth;
        const h = rect.height || window.innerHeight;
        const total = w < 768 ? 34 : 52;
        for (let i = 0; i < total; i++) {
            const inBeam = i < total * 0.72;
            const cx = w * 0.5 + (Math.random() - 0.5) * (inBeam ? w * 0.46 : w * 0.92);
            const cy = Math.random() * h;
            dustMotes.push({
                x: cx,
                y: cy,
                vx: (Math.random() - 0.5) * 9,
                vy: -(4 + Math.random() * 11),
                radius: 0.7 + Math.random() * 1.6,
                alpha: 0.12 + Math.random() * 0.42,
                phase: Math.random() * Math.PI * 2,
                warm: Math.random() < 0.35
            });
        }
    }

    function ensureAtmoLoop() {
        if (!atmoCanvas || !atmoCtx || atmoRaf !== null) return;
        let prevTs = 0;

        const renderAtmo = (ts) => {
            if (!haikyuuScene.classList.contains("active")) {
                atmoRaf = null;
                return;
            }
            if (!prevTs) prevTs = ts;
            const dt = Math.min((ts - prevTs) / 1000, 0.05);
            prevTs = ts;

            syncAtmoCanvas();
            seedDustMotes();

            const rect = haikyuuScene.getBoundingClientRect();
            const w = rect.width;
            const h = rect.height;
            atmoCtx.clearRect(0, 0, w, h);

            // Partículas de polvo flotando en el haz de luz del gimnasio
            for (let i = 0; i < dustMotes.length; i++) {
                const m = dustMotes[i];
                m.phase += dt * 1.5;
                const windBias = gymRevealedMode ? 7.5 : 0;
                m.x += (m.vx + windBias + Math.sin(m.phase) * 4) * dt;
                m.y += m.vy * dt;

                if (m.y < -12) {
                    m.y = h + 10;
                    m.x = gymRevealedMode
                        ? Math.random() * w
                        : w * 0.5 + (Math.random() - 0.5) * w * 0.72;
                }
                if (m.x < -10) m.x = w + 8;
                if (m.x > w + 10) m.x = -8;

                const spatialBias = gymRevealedMode
                    ? Math.max(0.32, 1 - Math.abs((m.y / Math.max(1, h)) - (m.x / Math.max(1, w)) * 0.72) * 0.65)
                    : Math.max(0.18, 1 - Math.abs(m.x - w * 0.5) / (w * 0.42));
                const flicker = 0.65 + 0.35 * Math.sin(m.phase * 1.3);
                const alpha = m.alpha * spatialBias * flicker * (gymRevealedMode ? 1.15 : 1);

                atmoCtx.save();
                atmoCtx.globalAlpha = Math.min(0.85, alpha);
                atmoCtx.fillStyle = gymRevealedMode
                    ? (m.warm ? "#ff9e44" : "#ffe0b2")
                    : (m.warm ? "#ffb066" : "#fff5ea");
                atmoCtx.beginPath();
                atmoCtx.arc(m.x, m.y, m.radius * (gymRevealedMode ? 1.12 : 1), 0, Math.PI * 2);
                atmoCtx.fill();
                atmoCtx.restore();
            }

            // Líneas de velocidad anime durante la caída potente
            if (speedStreaks.length > 0) {
                for (let i = speedStreaks.length - 1; i >= 0; i--) {
                    const s = speedStreaks[i];
                    s.life += dt;
                    s.y += s.vy * dt;
                    if (s.life >= s.maxLife) {
                        speedStreaks.splice(i, 1);
                        continue;
                    }
                    const p = s.life / s.maxLife;
                    const grad = atmoCtx.createLinearGradient(s.x, s.y - s.len, s.x, s.y);
                    grad.addColorStop(0, "transparent");
                    grad.addColorStop(0.65, s.color);
                    grad.addColorStop(1, "transparent");
                    atmoCtx.save();
                    atmoCtx.globalAlpha = (1 - p) * s.alpha;
                    atmoCtx.strokeStyle = grad;
                    atmoCtx.lineWidth = s.width;
                    atmoCtx.beginPath();
                    atmoCtx.moveTo(s.x, s.y - s.len);
                    atmoCtx.lineTo(s.x, s.y);
                    atmoCtx.stroke();
                    atmoCtx.restore();
                }
            }

            atmoRaf = requestAnimationFrame(renderAtmo);
        };

        atmoRaf = requestAnimationFrame(renderAtmo);
    }

    function syncFxCanvas() {
        if (!fxCtx) return;
        const rect = stageEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (fxCanvas.width !== targetW || fxCanvas.height !== targetH) {
            fxCanvas.width = targetW;
            fxCanvas.height = targetH;
        }
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getFloorOriginInStage() {
        const stageRect = stageEl.getBoundingClientRect();
        const shadowRect = ballShadow.getBoundingClientRect();
        if (shadowRect.width > 0) {
            return {
                x: shadowRect.left - stageRect.left + shadowRect.width * 0.5,
                y: shadowRect.top - stageRect.top + shadowRect.height * 0.5,
                stageW: stageRect.width,
                stageH: stageRect.height
            };
        }
        const isMobile = window.innerWidth <= 768;
        return {
            x: stageRect.width * 0.5,
            y: stageRect.height * (isMobile ? 0.62 : 0.71),
            stageW: stageRect.width,
            stageH: stageRect.height
        };
    }

    function triggerImpactShake() {
        stageEl.classList.remove("is-impact-shake");
        void stageEl.offsetWidth;
        stageEl.classList.add("is-impact-shake");
        if (shakeTimer) clearTimeout(shakeTimer);
        shakeTimer = setTimeout(() => {
            stageEl.classList.remove("is-impact-shake");
        }, 280);
    }

    function spawnDropSpeedStreak() {
        if (!atmoCtx || state !== "dropping" || vy < 420) return;
        const rect = haikyuuScene.getBoundingClientRect();
        const ballRect = ballBtn.getBoundingClientRect();
        if (ballRect.width <= 0) return;
        const cx = ballRect.left - rect.left + ballRect.width * 0.5;
        const topY = ballRect.top - rect.top + ballRect.height * 0.35;
        const offset = (Math.random() - 0.5) * ballRect.width * 0.85;
        speedStreaks.push({
            x: cx + offset,
            y: topY,
            vy: vy * 0.45,
            len: 55 + Math.random() * 95,
            width: 1 + Math.random() * 1.4,
            alpha: 0.28 + Math.random() * 0.25,
            color: Math.random() < 0.38 ? "rgba(255, 134, 34, 0.9)" : "rgba(255, 244, 230, 0.85)",
            life: 0,
            maxLife: 0.22
        });
    }

    function spawnGroundImpact(strength) {
        const origin = getFloorOriginInStage();
        const count = Math.round(12 + strength * 18);

        shockRings.push({
            x: origin.x,
            y: origin.y,
            rx: 24,
            ry: 6,
            maxRx: 92 + strength * 110,
            maxRy: 16 + strength * 22,
            life: 0,
            maxLife: 0.42 + strength * 0.16,
            color: strength > 0.7 ? "rgba(255, 132, 32, 0.88)" : "rgba(255, 240, 224, 0.65)"
        });

        for (let i = 0; i < count; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const spreadSpeed = (85 + Math.random() * 210) * (0.45 + strength * 0.85);
            const lift = -(16 + Math.random() * 88) * (0.35 + strength * 0.75);
            const isOrange = Math.random() < 0.42;
            particles.push({
                x: origin.x + side * (12 + Math.random() * 26),
                y: origin.y - Math.random() * 5,
                vx: side * spreadSpeed,
                vy: lift,
                gravity: 240,
                size: 1.4 + Math.random() * (2.6 * strength + 1.2),
                life: 0,
                maxLife: 0.35 + Math.random() * 0.38,
                color: isOrange ? "#ff7d20" : "#f5ede4",
                streak: Math.random() < 0.45
            });
        }
        ensureFxLoop();
    }

    function spawnTouchBurst() {
        const stageRect = stageEl.getBoundingClientRect();
        const ballRect = ballBtn.getBoundingClientRect();
        const cx = ballRect.width > 0
            ? ballRect.left - stageRect.left + ballRect.width * 0.5
            : stageRect.width * 0.5;
        const cy = ballRect.height > 0
            ? ballRect.top - stageRect.top + ballRect.height * 0.5
            : stageRect.height * 0.55;

        shockRings.push(
            {
                x: cx,
                y: cy,
                rx: 42,
                ry: 42,
                maxRx: 210,
                maxRy: 210,
                life: 0,
                maxLife: 0.52,
                color: "rgba(255, 126, 28, 0.92)"
            },
            {
                x: cx,
                y: cy,
                rx: 28,
                ry: 28,
                maxRx: 148,
                maxRy: 148,
                life: 0,
                maxLife: 0.38,
                color: "rgba(255, 245, 232, 0.88)"
            }
        );

        for (let i = 0; i < 28; i++) {
            const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.2;
            const speed = 175 + Math.random() * 260;
            const isOrange = i % 2 === 0;
            particles.push({
                x: cx + Math.cos(angle) * 28,
                y: cy + Math.sin(angle) * 28,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 35,
                gravity: 210,
                size: 1.8 + Math.random() * 3.2,
                life: 0,
                maxLife: 0.42 + Math.random() * 0.35,
                color: isOrange ? "#ff7d20" : "#fff5ea",
                streak: true
            });
        }
        ensureFxLoop();
    }

    function ensureFxLoop() {
        if (fxRaf !== null) return;
        let fxPrev = 0;

        const tickFx = (ts) => {
            if (!haikyuuScene.classList.contains("active")) {
                fxRaf = null;
                return;
            }
            if (!fxPrev) fxPrev = ts;
            const dt = Math.min((ts - fxPrev) / 1000, 0.05);
            fxPrev = ts;

            syncFxCanvas();
            const rect = stageEl.getBoundingClientRect();
            fxCtx.clearRect(0, 0, rect.width, rect.height);

            for (let i = shockRings.length - 1; i >= 0; i--) {
                const r = shockRings[i];
                r.life += dt;
                if (r.life >= r.maxLife) {
                    shockRings.splice(i, 1);
                    continue;
                }
                const p = r.life / r.maxLife;
                const ease = 1 - Math.pow(1 - p, 3);
                const rx = r.rx + (r.maxRx - r.rx) * ease;
                const ry = r.ry + (r.maxRy - r.ry) * ease;
                fxCtx.save();
                fxCtx.globalAlpha = (1 - p) * 0.85;
                fxCtx.strokeStyle = r.color;
                fxCtx.lineWidth = Math.max(1.2, 3 * (1 - p));
                fxCtx.beginPath();
                fxCtx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
                fxCtx.stroke();
                fxCtx.restore();
            }

            for (let i = particles.length - 1; i >= 0; i--) {
                const pt = particles[i];
                pt.life += dt;
                if (pt.life >= pt.maxLife) {
                    particles.splice(i, 1);
                    continue;
                }
                const prevX = pt.x;
                const prevY = pt.y;
                pt.vy += pt.gravity * dt;
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                const alpha = 1 - pt.life / pt.maxLife;

                fxCtx.save();
                fxCtx.globalAlpha = alpha;
                if (pt.streak) {
                    fxCtx.strokeStyle = pt.color;
                    fxCtx.lineWidth = pt.size * 0.72;
                    fxCtx.lineCap = "round";
                    fxCtx.beginPath();
                    fxCtx.moveTo(prevX, prevY);
                    fxCtx.lineTo(pt.x, pt.y);
                    fxCtx.stroke();
                } else {
                    fxCtx.fillStyle = pt.color;
                    fxCtx.beginPath();
                    fxCtx.arc(pt.x, pt.y, pt.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
                    fxCtx.fill();
                }
                fxCtx.restore();
            }

            if (shockRings.length > 0 || particles.length > 0) {
                fxRaf = requestAnimationFrame(tickFx);
            } else {
                fxRaf = null;
            }
        };

        fxRaf = requestAnimationFrame(tickFx);
    }

    function applyBallTransforms() {
        const heightNorm = Math.min(1, Math.abs(y) / Math.max(200, dropDistance * 0.72));
        const airStretch = y < -14 ? Math.min(0.024, Math.abs(vy) * 0.000014) : 0;

        const sx = 1 + squashAmt - airStretch * 0.65;
        const sy = Math.max(0.84, 1 - squashAmt * 0.85 + airStretch);

        const renderX = x + vibX;
        const renderY = y + vibY;
        const renderRot = rotDeg + vibRot;

        ballBtn.style.transform = `translate(calc(-50% + ${renderX.toFixed(2)}px), calc(-100% + ${renderY.toFixed(2)}px))`;
        ballSquash.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        ballImg.style.transform = `rotate(${renderRot.toFixed(2)}deg)`;

        const shadowScaleX = 1.02 - heightNorm * 0.62 + Math.max(0, squashAmt) * 0.45;
        const shadowScaleY = 1.0 - heightNorm * 0.46;
        const entryFade = y < -originFloorYForShadow ? Math.max(0, 1 - Math.abs(y + originFloorYForShadow) / 140) : 1;
        const shadowOpacity = Math.max(0, Math.min(0.94, (0.94 * (1 - heightNorm * 0.78)) * entryFade));
        ballShadow.style.transform = `translate(calc(-50% + ${(x + vibX * 0.65).toFixed(2)}px), -50%) scale(${shadowScaleX.toFixed(3)}, ${shadowScaleY.toFixed(3)})`;
        ballShadow.style.opacity = shadowOpacity.toFixed(3);
    }

    function cancelHinataInactivityTimer() {
        if (hinataTimer !== null) {
            clearTimeout(hinataTimer);
            hinataTimer = null;
        }
        haikyuuScene.dataset.idleTimerActive = "false";
    }

    function showHinataOnIdle() {
        if (!hinataEl || hinataShownOnce || ballTouched) return;
        hinataShownOnce = true;
        hinataVisible = true;
        if (hinataLayer) {
            hinataLayer.setAttribute("aria-hidden", "false");
        }
        hinataEl.dataset.state = "entering";
        hinataEl.setAttribute("aria-hidden", "false");
        if (hinataDialogueEl) {
            hinataDialogueEl.setAttribute("aria-hidden", "false");
        }
        hinataEl.classList.remove("is-impatient", "is-reacting", "is-exiting");
        hinataEl.classList.add("is-visible", "is-entering");

        setTimeout(() => {
            if (!hinataVisible || ballTouched || !hinataEl) return;
            hinataEl.classList.remove("is-entering");
            hinataEl.classList.add("is-impatient");
            hinataEl.dataset.state = "waiting";
        }, 600);
    }

    function startHinataInactivityTimer() {
        if (idleWaitStarted || ballTouched || hinataShownOnce || hinataTimer !== null) return;
        idleWaitStarted = true;
        haikyuuScene.dataset.idleTimerActive = "true";
        hinataTimer = setTimeout(() => {
            hinataTimer = null;
            haikyuuScene.dataset.idleTimerActive = "false";
            showHinataOnIdle();
        }, HINATA_IDLE_DELAY_MS);
    }

    function preloadGymBackground() {
        if (gymPreloaded || !gymImg) return;
        gymPreloaded = true;
        if (typeof gymImg.decode === "function") {
            gymImg.decode().catch(() => {});
        }
    }

    function syncPaintCanvas() {
        if (!paintCanvas || !paintCtx) return null;
        const rect = haikyuuScene.getBoundingClientRect();
        const w = rect.width || window.innerWidth;
        const h = rect.height || window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pw = Math.max(1, Math.round(w * dpr));
        const ph = Math.max(1, Math.round(h * dpr));
        if (paintCanvas.width !== pw || paintCanvas.height !== ph) {
            paintCanvas.width = pw;
            paintCanvas.height = ph;
        }
        paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { w, h, dpr, pw, ph };
    }

    function drawOrganicSplatter(ctx, cx, cy, baseRadius, shapeParams) {
        if (baseRadius <= 0.5) return;
        const steps = 28;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
            const angle = (Math.PI * 2 * i) / steps;
            const mod =
                1 +
                shapeParams.a1 * Math.sin(3 * angle + shapeParams.p1) +
                shapeParams.a2 * Math.cos(5 * angle + shapeParams.p2) +
                shapeParams.a3 * Math.sin(7 * angle + shapeParams.p3);
            const r = baseRadius * Math.max(0.58, mod);
            const px = cx + Math.cos(angle) * r;
            const py = cy + Math.sin(angle) * r;
            if (i === 0) {
                ctx.moveTo(px, py);
            } else {
                ctx.lineTo(px, py);
            }
        }
        ctx.closePath();
    }

    function makeShapeParams(strength) {
        const s = strength || 1;
        return {
            a1: (0.12 + Math.random() * 0.14) * s,
            a2: (0.07 + Math.random() * 0.1) * s,
            a3: (0.03 + Math.random() * 0.06) * s,
            p1: Math.random() * Math.PI * 2,
            p2: Math.random() * Math.PI * 2,
            p3: Math.random() * Math.PI * 2
        };
    }

    function buildPaintActors(ox, oy, w, h) {
        const maxDist = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
        const palette = [
            "#0b0a0e",
            "#0b0a0e",
            "#151219",
            "#ff6b14",
            "#ff5400",
            "#ff6b14",
            "#ff9f38",
            "#b8320a",
            "#0b0a0e",
            "#fff1df"
        ];

        // Lóbulos radiales desde el balón + anclas estratégicas en esquinas para cobertura orgánica total
        const pools = [];
        const targets = [
            { x: ox, y: oy, r: maxDist * 0.52, delay: 0.0, color: "#ff6b14" },
            { x: ox, y: oy, r: maxDist * 0.72, delay: 0.05, color: "#0b0a0e" },
            { x: 0, y: 0, r: maxDist * 0.62, delay: 0.24, color: "#0b0a0e" },
            { x: w, y: 0, r: maxDist * 0.62, delay: 0.22, color: "#ff5400" },
            { x: 0, y: h, r: maxDist * 0.62, delay: 0.26, color: "#ff6b14" },
            { x: w, y: h, r: maxDist * 0.62, delay: 0.24, color: "#0b0a0e" },
            { x: w * 0.5, y: 0, r: maxDist * 0.52, delay: 0.2, color: "#151219" },
            { x: w * 0.5, y: h, r: maxDist * 0.52, delay: 0.22, color: "#ff8524" },
            { x: 0, y: h * 0.5, r: maxDist * 0.5, delay: 0.21, color: "#0b0a0e" },
            { x: w, y: h * 0.5, r: maxDist * 0.5, delay: 0.21, color: "#ff6b14" }
        ];

        targets.forEach((t, idx) => {
            pools.push({
                x: t.x,
                y: t.y,
                maxR: t.r,
                delay: t.delay,
                speed: 1.35 + (idx % 3) * 0.14,
                color: t.color,
                shape: makeShapeParams(1.15)
            });
        });

        for (let i = 0; i < 34; i++) {
            const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.28;
            const ringFrac = i < 12 ? 0.22 + Math.random() * 0.24 : 0.42 + Math.random() * 0.56;
            const dist = maxDist * ringFrac;
            pools.push({
                x: Math.max(-40, Math.min(w + 40, ox + Math.cos(angle) * dist)),
                y: Math.max(-40, Math.min(h + 40, oy + Math.sin(angle) * dist)),
                maxR: maxDist * (i < 12 ? 0.28 + Math.random() * 0.14 : 0.34 + Math.random() * 0.22),
                delay: ringFrac * 0.36 + Math.random() * 0.08,
                speed: 1.45 + Math.random() * 0.45,
                color: palette[i % palette.length],
                shape: makeShapeParams(1.35)
            });
        }

        // Chorros cinéticos y latigazos de tinta desde el impacto del balón
        const jets = [];
        for (let i = 0; i < 24; i++) {
            const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.18;
            jets.push({
                angle,
                curve: (Math.random() - 0.5) * 0.42,
                length: maxDist * (0.65 + Math.random() * 0.52),
                width: 14 + Math.random() * 34,
                delay: Math.random() * 0.16,
                color: palette[(i + 3) % palette.length]
            });
        }

        // Gotas secundarias de dispersión anime tras el revelado
        const flyDrops = [];
        for (let i = 0; i < 56; i++) {
            const angle = (Math.PI * 2 * i) / 56 + (Math.random() - 0.5) * 0.22;
            const startDist = 20 + Math.random() * (maxDist * 0.38);
            flyDrops.push({
                angle,
                startDist,
                speed: maxDist * (0.85 + Math.random() * 0.95),
                radius: 4 + Math.random() * 14,
                stretch: 2.2 + Math.random() * 2.8,
                color: i % 4 === 0 ? "#0b0a0e" : i % 5 === 0 ? "#fff1df" : i % 2 === 0 ? "#ff6b14" : "#ffae42"
            });
        }

        // Cortes orgánicos radiales para rasgar la pintura al dispersarse
        const tearCuts = [];
        for (let i = 0; i < 16; i++) {
            const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.2;
            tearCuts.push({
                cx: ox + Math.cos(angle) * (maxDist * (0.06 + (i % 3) * 0.08)),
                cy: oy + Math.sin(angle) * (maxDist * (0.06 + (i % 3) * 0.08)),
                delay: (i % 4) * 0.045,
                maxR: maxDist * (0.72 + Math.random() * 0.34),
                shape: makeShapeParams(1.45)
            });
        }

        return { maxDist, pools, jets, flyDrops, tearCuts };
    }

    function playPaintSplashSequence(options) {
        const opts = options || {};
        triggerImpactShake();

        if (paintRaf !== null) {
            cancelAnimationFrame(paintRaf);
            paintRaf = null;
        }

        if (!paintCanvas || !paintCtx) {
            if (typeof opts.onCovered === "function") opts.onCovered();
            if (typeof opts.onComplete === "function") opts.onComplete();
            return;
        }

        const metrics = syncPaintCanvas();
        if (!metrics) {
            if (typeof opts.onCovered === "function") opts.onCovered();
            if (typeof opts.onComplete === "function") opts.onComplete();
            return;
        }

        const sceneRect = haikyuuScene.getBoundingClientRect();
        const originEl = opts.originEl || ballBtn;
        const originRect = originEl ? originEl.getBoundingClientRect() : { width: 0, height: 0, left: 0, top: 0 };
        const ox = originRect.width > 0
            ? originRect.left - sceneRect.left + originRect.width * 0.5
            : metrics.w * 0.5;
        const oy = originRect.height > 0
            ? originRect.top - sceneRect.top + originRect.height * 0.5
            : metrics.h * 0.56;

        const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const COVER_MS = reducedMotion ? 320 : 920;
        const HOLD_MS = reducedMotion ? 90 : 150;
        const DISPERSE_MS = reducedMotion ? 360 : 1220;

        const actors = buildPaintActors(ox, oy, metrics.w, metrics.h);
        const maskCanvas = document.createElement("canvas");
        maskCanvas.width = metrics.pw;
        maskCanvas.height = metrics.ph;
        const maskCtx = maskCanvas.getContext("2d");

        let coverSwapped = false;
        let maskCaptured = false;
        const t0 = performance.now();

        if (typeof opts.onBurstStart === "function") {
            opts.onBurstStart();
        }

        const stepPaintReveal = (now) => {
            if (!haikyuuScene.classList.contains("active")) {
                paintRaf = null;
                return;
            }

            const curMetrics = syncPaintCanvas();
            if (!curMetrics) {
                if (typeof opts.onCovered === "function" && !coverSwapped) opts.onCovered();
                if (typeof opts.onComplete === "function") opts.onComplete();
                paintRaf = null;
                return;
            }
            const { w, h, pw, ph, dpr } = curMetrics;
            const elapsed = now - t0;

            if (elapsed <= COVER_MS + HOLD_MS) {
                const rawCover = Math.min(1, elapsed / COVER_MS);
                const coverEase = 1 - Math.pow(1 - rawCover, 2.35);

                paintCtx.clearRect(0, 0, w, h);

                // Chorros veloces radiales anticipando la explosión de color Karasuno
                for (let i = 0; i < actors.jets.length; i++) {
                    const j = actors.jets[i];
                    const jp = Math.max(0, Math.min(1, (rawCover - j.delay) / Math.max(0.25, 1 - j.delay)));
                    if (jp <= 0) continue;
                    const len = j.length * (1 - Math.pow(1 - jp, 2.6));
                    const ctrlAngle = j.angle + j.curve * jp;
                    const tipX = ox + Math.cos(j.angle) * len;
                    const tipY = oy + Math.sin(j.angle) * len;
                    const midX = ox + Math.cos(ctrlAngle) * (len * 0.54);
                    const midY = oy + Math.sin(ctrlAngle) * (len * 0.54);
                    const baseW = j.width * (0.45 + 0.75 * jp);
                    const nx = -Math.sin(j.angle);
                    const ny = Math.cos(j.angle);

                    paintCtx.fillStyle = j.color;
                    paintCtx.beginPath();
                    paintCtx.moveTo(ox + nx * baseW * 0.25, oy + ny * baseW * 0.25);
                    paintCtx.quadraticCurveTo(midX + nx * baseW * 0.55, midY + ny * baseW * 0.55, tipX, tipY);
                    paintCtx.quadraticCurveTo(midX - nx * baseW * 0.55, midY - ny * baseW * 0.55, ox - nx * baseW * 0.25, oy - ny * baseW * 0.25);
                    paintCtx.closePath();
                    paintCtx.fill();
                }

                // Ondas orgánicas de pintura cubriendo progresivamente toda la pantalla
                for (let i = 0; i < actors.pools.length; i++) {
                    const p = actors.pools[i];
                    const localP = Math.max(0, Math.min(1, (coverEase - p.delay) * p.speed));
                    if (localP <= 0) continue;
                    const easedR = p.maxR * (1 - Math.pow(1 - localP, 2.1));
                    paintCtx.fillStyle = p.color;
                    drawOrganicSplatter(paintCtx, p.x, p.y, easedR, p.shape);
                    paintCtx.fill();
                }

                // Cobertura sólida final garantizada en bordes antes del intercambio de fondo
                if (rawCover >= 0.78) {
                    const sealAlpha = Math.min(1, (rawCover - 0.78) / 0.2);
                    paintCtx.save();
                    paintCtx.globalAlpha = sealAlpha;
                    const grad = paintCtx.createRadialGradient(ox, oy, 20, ox, oy, actors.maxDist);
                    grad.addColorStop(0, "#ff6b14");
                    grad.addColorStop(0.42, "#0d0b10");
                    grad.addColorStop(0.8, "#161116");
                    grad.addColorStop(1, "#09080b");
                    paintCtx.fillStyle = grad;
                    paintCtx.fillRect(0, 0, w, h);

                    // Trazos dinámicos sobre la capa sellada para mantener textura de pintura viva
                    for (let i = 0; i < actors.pools.length; i += 3) {
                        const p = actors.pools[i];
                        paintCtx.fillStyle = p.color;
                        paintCtx.globalAlpha = sealAlpha * 0.92;
                        drawOrganicSplatter(paintCtx, p.x, p.y, p.maxR * 0.72, p.shape);
                        paintCtx.fill();
                    }
                    paintCtx.restore();
                }

                if (rawCover >= 1 && !coverSwapped) {
                    coverSwapped = true;
                    if (typeof opts.onCovered === "function") {
                        opts.onCovered();
                    }
                }
            } else {
                // Captura única del lienzo completamente cubierto de pintura para rasgarlo en vivo
                if (!maskCaptured && maskCtx) {
                    maskCaptured = true;
                    if (typeof opts.onDisperseStart === "function") {
                        opts.onDisperseStart();
                    }
                    if (maskCanvas.width !== pw || maskCanvas.height !== ph) {
                        maskCanvas.width = pw;
                        maskCanvas.height = ph;
                    }
                    maskCtx.setTransform(1, 0, 0, 1, 0, 0);
                    maskCtx.clearRect(0, 0, pw, ph);
                    maskCtx.drawImage(paintCanvas, 0, 0);
                }

                const dispRaw = Math.min(1, (elapsed - (COVER_MS + HOLD_MS)) / DISPERSE_MS);
                const dispEase = 1 - Math.pow(1 - dispRaw, 2.25);

                if (maskCtx) {
                    maskCtx.save();
                    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    maskCtx.globalCompositeOperation = "destination-out";

                    // Rasgadura central principal estilo explosión de tinta hacia afuera
                    const coreTearR = actors.maxDist * (0.04 + dispEase * 1.18);
                    drawOrganicSplatter(maskCtx, ox, oy, coreTearR, actors.tearCuts[0].shape);
                    maskCtx.fill();

                    // Desgarros periféricos irregulares abriendo el gimnasio desde el centro a las esquinas
                    for (let i = 0; i < actors.tearCuts.length; i++) {
                        const cut = actors.tearCuts[i];
                        const cutP = Math.max(0, Math.min(1, (dispEase - cut.delay) / Math.max(0.35, 1 - cut.delay)));
                        if (cutP <= 0) continue;
                        drawOrganicSplatter(maskCtx, cut.cx, cut.cy, cut.maxR * cutP, cut.shape);
                        maskCtx.fill();
                    }

                    // Limpieza suave de cualquier remanente final en esquinas extremas
                    if (dispRaw >= 0.84) {
                        maskCtx.globalAlpha = Math.min(1, (dispRaw - 0.84) / 0.16);
                        maskCtx.fillRect(0, 0, w, h);
                    }
                    maskCtx.restore();
                }

                paintCtx.clearRect(0, 0, w, h);
                if (maskCtx) {
                    paintCtx.drawImage(maskCanvas, 0, 0, w, h);
                }

                // Gotas voladoras y estelas de pintura alejándose hacia los bordes al despejarse la escena
                const dropFade = dispRaw < 0.72 ? 1 : Math.max(0, 1 - (dispRaw - 0.72) / 0.28);
                if (dropFade > 0.02) {
                    for (let i = 0; i < actors.flyDrops.length; i++) {
                        const fd = actors.flyDrops[i];
                        const dist = fd.startDist + fd.speed * dispEase;
                        const px = ox + Math.cos(fd.angle) * dist;
                        const py = oy + Math.sin(fd.angle) * dist;
                        if (px < -60 || px > w + 60 || py < -60 || py > h + 60) continue;
                        const tailX = px - Math.cos(fd.angle) * fd.radius * fd.stretch * (1 - dispEase * 0.45);
                        const tailY = py - Math.sin(fd.angle) * fd.radius * fd.stretch * (1 - dispEase * 0.45);

                        paintCtx.save();
                        paintCtx.globalAlpha = dropFade * 0.92;
                        paintCtx.strokeStyle = fd.color;
                        paintCtx.lineWidth = fd.radius * (1 - dispEase * 0.35);
                        paintCtx.lineCap = "round";
                        paintCtx.beginPath();
                        paintCtx.moveTo(tailX, tailY);
                        paintCtx.lineTo(px, py);
                        paintCtx.stroke();
                        paintCtx.restore();
                    }
                }

                if (dispRaw >= 1) {
                    paintCtx.clearRect(0, 0, w, h);
                    paintRaf = null;
                    if (typeof opts.onComplete === "function") {
                        opts.onComplete();
                    }
                    return;
                }
            }

            paintRaf = requestAnimationFrame(stepPaintReveal);
        };

        paintRaf = requestAnimationFrame(stepPaintReveal);
    }

    function finishGymRevealTransition() {
        if (paintCtx && paintCanvas) {
            const rect = haikyuuScene.getBoundingClientRect();
            paintCtx.clearRect(0, 0, rect.width || window.innerWidth, rect.height || window.innerHeight);
        }
        haikyuuScene.dataset.revealStage = "gym-revealed";
        haikyuuScene.dataset.gymRevealed = "true";
        haikyuuScene.classList.add("is-gym-visible", "is-ball-hidden", "is-gym-revealed");
        if (gymLayer) {
            gymLayer.setAttribute("aria-hidden", "false");
        }
        gymRevealedMode = true;
        paintRaf = null;
        haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:gymRevealed", { bubbles: true }));
    }

    function startPaintExplosionReveal() {
        if (gymRevealStarted) return;
        gymRevealStarted = true;
        preloadGymBackground();
        playPaintSplashSequence({
            originEl: ballBtn,
            onBurstStart: () => {
                haikyuuScene.dataset.revealStage = "paint-burst";
            },
            onCovered: () => {
                haikyuuScene.dataset.revealStage = "paint-covered";
                haikyuuScene.classList.add("is-gym-visible", "is-ball-hidden");
                if (gymLayer) {
                    gymLayer.setAttribute("aria-hidden", "false");
                }
                gymRevealedMode = true;
            },
            onDisperseStart: () => {
                haikyuuScene.dataset.revealStage = "paint-dispersing";
            },
            onComplete: finishGymRevealTransition
        });
    }

    function advanceAfterBallTouch() {
        state = "activated";
        vibX = 0;
        vibY = 0;
        vibRot = 0;
        squashAmt = 0;
        squashVel = 0;
        applyBallTransforms();

        haikyuuScene.dataset.ballActivated = "true";
        haikyuuScene.dataset.phase = "ball-activated";
        haikyuuScene.dataset.ballStage = "activated";
        haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:ballActivated", { bubbles: true }));
        startPaintExplosionReveal();
    }

    function dismissHinataAndAdvance() {
        if (!hinataEl || !hinataVisible) {
            advanceAfterBallTouch();
            return;
        }
        hinataVisible = false;
        hinataEl.dataset.state = "reacting";
        hinataEl.classList.remove("is-entering", "is-impatient");
        hinataEl.classList.add("is-reacting");

        setTimeout(() => {
            if (!hinataEl) return;
            hinataEl.classList.remove("is-reacting");
            hinataEl.classList.add("is-exiting");
        }, 280);

        setTimeout(() => {
            if (hinataEl) {
                hinataEl.classList.remove("is-visible", "is-exiting");
                hinataEl.setAttribute("aria-hidden", "true");
                hinataEl.dataset.state = "dismissed";
            }
            if (hinataDialogueEl) {
                hinataDialogueEl.setAttribute("aria-hidden", "true");
            }
            if (hinataLayer) {
                hinataLayer.setAttribute("aria-hidden", "true");
            }
            advanceAfterBallTouch();
        }, 760);
    }

    function enterRestingState(nowTs) {
        state = "resting";
        y = 0;
        vy = 0;
        vx = 0;
        angVel = 0;
        vibX = 0;
        vibY = 0;
        vibRot = 0;
        restEnteredAt = nowTs || performance.now();

        ballBtn.classList.remove("is-interactive");
        ballBtn.classList.add("is-in-flight");
        ballBtn.disabled = true;
        ballBtn.style.pointerEvents = "none";
        ballBtn.style.cursor = "default";
        haikyuuScene.dataset.phase = "ball-resting";
        haikyuuScene.dataset.ballStage = "resting";
        haikyuuScene.dataset.vibrationEnergy = "0.000";
    }

    function stepPhysics(ts) {
        if (!haikyuuScene.classList.contains("active")) {
            physicsRaf = null;
            return;
        }
        if (!lastTime) lastTime = ts;
        const dt = Math.min((ts - lastTime) / 1000, 0.04);
        lastTime = ts;

        const stiffness = 210;
        const damping = 15;
        const springAcc = -stiffness * squashAmt - damping * squashVel;
        squashVel += springAcc * dt;
        squashAmt += squashVel * dt;

        if (state === "dropping") {
            // Desaceleración sutil por aire y caída acelerada por gravedad
            const airDrag = Math.max(0, 1 - 0.16 * dt);
            vx *= airDrag;
            vy += gravity * dt;
            x += vx * dt;
            y += vy * dt;
            rotDeg += angVel * dt;

            if (y >= 0) {
                y = 0;
                const impactSpeed = Math.abs(vy);

                bounces += 1;
                haikyuuScene.dataset.bounceCount = String(bounces);

                if (bounces === 1) {
                    haikyuuScene.dataset.ballStage = "bouncing";
                    haikyuuScene.dataset.phase = "ball-bouncing";
                    triggerHaikyuuMusicOnFirstImpact();
                    squashAmt = 0.125;
                    squashVel = -3.1;
                    vx *= 0.62;
                    // Rotación acoplada al impacto real contra el suelo
                    angVel = (vx / Math.max(40, ballRadius)) * (180 / Math.PI) * 1.15 + 42;
                    triggerImpactShake();
                    spawnGroundImpact(0.92);
                    // Primer rebote alto (~38% de la altura total de entrada)
                    vy = -Math.sqrt(2 * gravity * (dropDistance * 0.38));
                } else if (bounces === 2) {
                    squashAmt = 0.072;
                    squashVel = -2.1;
                    vx *= 0.6;
                    angVel = (vx / Math.max(40, ballRadius)) * (180 / Math.PI) * 1.05 + 16;
                    spawnGroundImpact(0.5);
                    // Segundo rebote intermedio (~14.5% de la altura)
                    vy = -Math.sqrt(2 * gravity * (dropDistance * 0.145));
                } else if (bounces === 3) {
                    squashAmt = 0.036;
                    squashVel = -1.35;
                    vx *= 0.54;
                    angVel = (vx / Math.max(40, ballRadius)) * (180 / Math.PI);
                    spawnGroundImpact(0.22);
                    // Tercer rebote corto (~4.8% de la altura)
                    vy = -Math.sqrt(2 * gravity * (dropDistance * 0.048));
                } else if (bounces === 4) {
                    squashAmt = 0.018;
                    squashVel = -0.85;
                    vx *= 0.45;
                    angVel = (vx / Math.max(40, ballRadius)) * (180 / Math.PI);
                    // Cuarto micro-rebote breve para asentamiento natural
                    vy = -Math.sqrt(2 * gravity * (dropDistance * 0.013));
                } else if (bounces === 5 && impactSpeed > 75) {
                    squashAmt = 0.008;
                    squashVel = -0.45;
                    vx *= 0.35;
                    angVel = (vx / Math.max(40, ballRadius)) * (180 / Math.PI);
                    vy = -Math.sqrt(2 * gravity * (dropDistance * 0.0028));
                } else {
                    enterRestingState(ts);
                }
            }
        } else if (state === "resting") {
            vibX = 0;
            vibY = 0;
            vibRot = 0;
            // Mantener el balón completamente quieto un instante tras asentarse la compresión
            const settledWait = ts - restEnteredAt;
            if (settledWait >= REST_BEFORE_VIBRATION_MS && Math.abs(squashAmt) < 0.003) {
                state = "vibrating";
                vibrationStartedAt = ts;
                ballBtn.disabled = false;
                ballBtn.style.pointerEvents = "auto";
                ballBtn.style.cursor = "pointer";
                haikyuuScene.dataset.phase = "ball-vibrating";
                haikyuuScene.dataset.ballStage = "vibrating";
            }
        } else if (state === "vibrating") {
            const vibElapsed = ts - vibrationStartedAt;
            const linearRamp = Math.min(1, vibElapsed / VIBRATION_RAMP_MS);
            // Incremento progresivo suave con micro-tensión energética interna (sin flotar)
            const energy = Math.pow(linearRamp, 1.35);
            const tSec = vibElapsed * 0.001;

            // Oscilaciones combinadas no uniformes para evitar movimiento robótico
            const freqShift = 28 + energy * 18;
            const waveA = Math.sin(tSec * freqShift);
            const waveB = Math.sin(tSec * (freqShift * 1.63 + 4.1));
            const waveC = Math.cos(tSec * (freqShift * 2.17 + 1.3));
            const pulseMod = 0.72 + 0.28 * Math.sin(tSec * 5.2);

            const maxShiftX = (window.innerWidth <= 768 ? 2.1 : 2.6) * energy * pulseMod;
            const maxShiftY = 0.85 * energy;
            const maxRot = 1.95 * energy * pulseMod;

            vibX = (waveA * 0.62 + waveB * 0.38) * maxShiftX;
            // Solo micro-hundimiento/contacto sobre la duela (nunca flotando arriba del suelo)
            vibY = -Math.abs(waveB * 0.55 + waveC * 0.45) * maxShiftY;
            vibRot = (waveC * 0.65 + waveA * 0.35) * maxRot;
            squashAmt = Math.abs(waveB) * 0.014 * energy;

            haikyuuScene.dataset.vibrationEnergy = energy.toFixed(3);

            // Al completar el incremento de vibración, inicia una sola vez el temporizador de 5s
            if (linearRamp >= 1 && !idleWaitStarted && !ballTouched) {
                startHinataInactivityTimer();
            }
        }

        applyBallTransforms();

        if (state === "dropping" || state === "resting" || state === "vibrating") {
            physicsRaf = requestAnimationFrame(stepPhysics);
        } else {
            physicsRaf = null;
            lastTime = 0;
        }
    }

    function ensurePhysicsLoop() {
        if (physicsRaf === null) {
            lastTime = 0;
            physicsRaf = requestAnimationFrame(stepPhysics);
        }
    }

    function startBallEntrance() {
        if (animationStarted) return;
        animationStarted = true;

        syncAtmoCanvas();
        syncFxCanvas();
        ensureAtmoLoop();

        if (ballTargetRing) {
            ballTargetRing.classList.remove("is-visible");
        }
        if (ballCue) {
            ballCue.classList.remove("is-visible");
        }

        const origin = getFloorOriginInStage();
        const ballRect = ballBtn.getBoundingClientRect();
        const ballDiameter = ballRect.width > 0 ? ballRect.width : 210;
        ballRadius = ballDiameter * 0.5;

        const isMobile = window.innerWidth <= 768;
        // Entrada lanzada desde arriba ligeramente fuera del centro para aterrizar cerca del centro de la cancha
        originFloorYForShadow = origin.y;
        dropDistance = origin.y + ballDiameter * 1.28;
        gravity = Math.max(2500, origin.stageH * 2.9);

        const flightApproxSec = Math.sqrt((2 * dropDistance) / gravity) + 0.85;
        x = isMobile ? -46 : -92;
        vx = -x / Math.max(1.1, flightApproxSec * 0.96);
        y = -dropDistance;
        vy = 110;
        bounces = 0;
        rotDeg = -48;
        angVel = (vx / Math.max(40, ballRadius)) * (180 / Math.PI) * 1.35 + 78;
        squashAmt = 0;
        squashVel = 0;
        vibX = 0;
        vibY = 0;
        vibRot = 0;
        state = "dropping";
        ballTouched = false;
        idleWaitStarted = false;
        hinataShownOnce = false;
        hinataVisible = false;
        cancelHinataInactivityTimer();

        ballBtn.disabled = true;
        ballBtn.style.pointerEvents = "none";
        ballBtn.style.cursor = "default";
        ballBtn.classList.remove("is-interactive", "is-activated");
        ballBtn.classList.add("is-in-flight");
        haikyuuScene.dataset.phase = "ball-entering";
        haikyuuScene.dataset.ballStage = "dropping";
        haikyuuScene.dataset.bounceCount = "0";
        haikyuuScene.dataset.vibrationEnergy = "0.000";

        applyBallTransforms();
        ensurePhysicsLoop();
    }

    // ==========================================
    // FASES 2 Y 3: RECEIVE Y THE SECRET RALLY
    // ==========================================
    const RECEIVE_START_DELAY_MS = 1000;
    const RECEIVE_RETRY_DELAY_MS = 920;
    const RALLY_TARGET_HITS = 5;
    const RALLY_FLIGHT_DURATIONS = [1.56, 1.40, 1.26, 1.14, 1.04];

    let activityPhase = "intro"; // intro | waiting-receive | receive | receive-return | rally-incoming | rally-return | rally-climax | rally-complete
    let activityRaf = null;
    let activityTimer = null;
    let activityLastTs = 0;
    let serveAttempt = 0;
    let rallyHits = 0;
    let rallyResets = 0;
    let lastZoneIndex = -1;

    let rX = 0;
    let rY = 0;
    let rVx = 0;
    let rVy = 0;
    let rGravity = 0;
    let rRot = 0;
    let rAngVel = 0;
    let rScale = 1;
    let rScaleStart = 1;
    let rScaleEnd = 1;
    let rSquash = 0;
    let rSquashVel = 0;
    let rElapsed = 0;
    let rPlannedSec = 1.4;
    let rReturnTargetX = 0;
    let rReturnTargetY = 0;
    let rStartX = 0;
    let rStartY = 0;
    let rHitLocked = false;
    let rOpacity = 1;
    let lastPointerHitAt = 0;

    const rTrail = [];
    const rRings = [];
    const rSparks = [];

    function scheduleActivityStep(fn, delayMs) {
        if (activityTimer !== null) {
            clearTimeout(activityTimer);
            activityTimer = null;
        }
        activityTimer = setTimeout(() => {
            activityTimer = null;
            fn();
        }, delayMs);
    }

    function getSceneMetrics() {
        const rect = haikyuuScene.getBoundingClientRect();
        return {
            w: rect.width || window.innerWidth,
            h: rect.height || window.innerHeight,
            isMobile: (rect.width || window.innerWidth) <= 768
        };
    }

    function syncActivityBallAsset() {
        if (!rallyBallImg) return;
        rallyBallImg.dataset.asset = "images/haikyuu_assets/haikyuu_volleyball.png";
        if (cleanBallDataUrl && rallyBallImg.src !== cleanBallDataUrl) {
            rallyBallImg.src = cleanBallDataUrl;
            rallyBallImg.style.clipPath = "none";
        }
    }

    function setReceiveCueState(mode) {
        if (!receiveCueEl) return;
        receiveCueEl.classList.remove("is-visible", "is-exiting");
        if (mode === "visible") {
            receiveCueEl.setAttribute("aria-hidden", "false");
            receiveCueEl.classList.add("is-visible");
        } else if (mode === "exiting") {
            receiveCueEl.setAttribute("aria-hidden", "true");
            receiveCueEl.classList.add("is-exiting");
        } else {
            receiveCueEl.setAttribute("aria-hidden", "true");
        }
    }

    function updateRallyHud(hits, pop) {
        const clamped = Math.max(0, Math.min(RALLY_TARGET_HITS, hits));
        haikyuuScene.dataset.rallyHits = String(clamped);
        haikyuuScene.style.setProperty("--rally-heat", (clamped / RALLY_TARGET_HITS).toFixed(2));
        if (rallyCounterEl) {
            rallyCounterEl.textContent = `RALLY ${clamped} / ${RALLY_TARGET_HITS}`;
        }
        for (let i = 0; i < rallyPipEls.length; i++) {
            rallyPipEls[i].classList.toggle("is-lit", i < clamped);
        }
        if (rallyHudEl && pop) {
            rallyHudEl.classList.remove("is-hit-pop");
            void rallyHudEl.offsetWidth;
            rallyHudEl.classList.add("is-hit-pop");
        }
    }

    function setRallyHudVisible(visible) {
        if (!rallyHudEl) return;
        rallyHudEl.setAttribute("aria-hidden", visible ? "false" : "true");
        rallyHudEl.classList.toggle("is-visible", visible);
    }

    function hideRallyBall() {
        if (!rallyBallBtn) return;
        rallyBallBtn.disabled = true;
        rallyBallBtn.setAttribute("aria-hidden", "true");
        rallyBallBtn.classList.remove("is-active", "is-targetable", "is-ghost-flight");
        rallyBallBtn.style.opacity = "";
    }

    function showRallyBallInteractive(interactive) {
        if (!rallyBallBtn) return;
        rallyBallBtn.setAttribute("aria-hidden", "false");
        rallyBallBtn.style.opacity = "";
        if (interactive) {
            rallyBallBtn.disabled = false;
            rallyBallBtn.classList.remove("is-ghost-flight");
            rallyBallBtn.classList.add("is-active", "is-targetable");
        } else {
            rallyBallBtn.disabled = true;
            rallyBallBtn.classList.remove("is-active", "is-targetable");
            rallyBallBtn.classList.add("is-ghost-flight");
        }
    }

    function applyRallyBallTransform() {
        if (!rallyBallBtn || !rallyBallSquash || !rallyBallImg) return;
        const speed = Math.hypot(rVx, rVy);
        const stretch = Math.min(0.06, speed * 0.000028);
        const sx = (1 + rSquash - stretch * 0.45) * rScale;
        const sy = Math.max(0.42, (1 - rSquash * 0.8 + stretch) * rScale);

        rallyBallBtn.style.transform = `translate3d(calc(${rX.toFixed(2)}px - 50%), calc(${rY.toFixed(2)}px - 50%), 0)`;
        rallyBallBtn.style.opacity = String(rOpacity);
        rallyBallSquash.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        rallyBallImg.style.transform = `rotate(${rRot.toFixed(2)}deg)`;
    }

    function spawnActivityBurst(bx, by, intensity, isCelebration) {
        const scale = intensity || 1;
        const count = isCelebration ? 48 : Math.round(18 + scale * 14);
        rRings.push(
            {
                x: bx,
                y: by,
                r: 22,
                maxR: isCelebration ? 320 : 125 + scale * 75,
                life: 0,
                maxLife: isCelebration ? 0.68 : 0.42,
                width: isCelebration ? 5 : 3.2,
                color: "rgba(255, 118, 24, 0.94)"
            },
            {
                x: bx,
                y: by,
                r: 14,
                maxR: isCelebration ? 225 : 88 + scale * 48,
                life: 0,
                maxLife: isCelebration ? 0.52 : 0.32,
                width: isCelebration ? 3.5 : 2.2,
                color: "rgba(255, 245, 232, 0.92)"
            }
        );

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
            const speed = (isCelebration ? 240 : 145) + Math.random() * (isCelebration ? 520 : 280) * scale;
            const pick = i % 3;
            rSparks.push({
                x: bx + Math.cos(angle) * 14,
                y: by + Math.sin(angle) * 14,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - (isCelebration ? 60 : 25),
                gravity: isCelebration ? 260 : 210,
                size: (isCelebration ? 2.6 : 1.8) + Math.random() * 2.8,
                life: 0,
                maxLife: (isCelebration ? 0.62 : 0.36) + Math.random() * 0.34,
                color: pick === 0 ? "#ff6b14" : pick === 1 ? "#ffc45e" : "#fff5ea"
            });
        }
    }

    function renderActivityCanvas(dt) {
        if (!paintCtx || !paintCanvas) return;
        const metrics = syncPaintCanvas();
        if (!metrics) return;
        paintCtx.clearRect(0, 0, metrics.w, metrics.h);

        // Estela curva aerodinámica detrás del balón en vuelo
        if (rTrail.length > 1) {
            for (let i = 1; i < rTrail.length; i++) {
                const prev = rTrail[i - 1];
                const curr = rTrail[i];
                const t = i / rTrail.length;
                paintCtx.save();
                paintCtx.globalAlpha = t * (activityPhase === "rally-climax" ? 0.62 : 0.34);
                paintCtx.strokeStyle = i > rTrail.length * 0.65 ? "#ff9f38" : "#ff6b14";
                paintCtx.lineWidth = Math.max(2, curr.size * t);
                paintCtx.lineCap = "round";
                paintCtx.beginPath();
                paintCtx.moveTo(prev.x, prev.y);
                paintCtx.lineTo(curr.x, curr.y);
                paintCtx.stroke();
                paintCtx.restore();
            }
        }

        // Ondas de impacto naranja/marfil
        for (let i = rRings.length - 1; i >= 0; i--) {
            const ring = rRings[i];
            ring.life += dt;
            if (ring.life >= ring.maxLife) {
                rRings.splice(i, 1);
                continue;
            }
            const p = ring.life / ring.maxLife;
            const ease = 1 - Math.pow(1 - p, 3);
            const curR = ring.r + (ring.maxR - ring.r) * ease;
            paintCtx.save();
            paintCtx.globalAlpha = (1 - p) * 0.9;
            paintCtx.strokeStyle = ring.color;
            paintCtx.lineWidth = Math.max(1, ring.width * (1 - p));
            paintCtx.beginPath();
            paintCtx.arc(ring.x, ring.y, curR, 0, Math.PI * 2);
            paintCtx.stroke();
            paintCtx.restore();
        }

        // Chispas y estelas de velocidad
        for (let i = rSparks.length - 1; i >= 0; i--) {
            const sp = rSparks[i];
            sp.life += dt;
            if (sp.life >= sp.maxLife) {
                rSparks.splice(i, 1);
                continue;
            }
            const px = sp.x;
            const py = sp.y;
            sp.vy += sp.gravity * dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            const alpha = 1 - sp.life / sp.maxLife;

            paintCtx.save();
            paintCtx.globalAlpha = alpha;
            paintCtx.strokeStyle = sp.color;
            paintCtx.lineWidth = sp.size;
            paintCtx.lineCap = "round";
            paintCtx.beginPath();
            paintCtx.moveTo(px, py);
            paintCtx.lineTo(sp.x, sp.y);
            paintCtx.stroke();
            paintCtx.restore();
        }
    }

    function launchReceiveServe() {
        if (!haikyuuScene.classList.contains("active") || !rallyBallBtn) return;
        syncActivityBallAsset();
        if (activityLayer) {
            activityLayer.setAttribute("aria-hidden", "false");
        }

        const { w, h, isMobile } = getSceneMetrics();
        serveAttempt += 1;
        const fromRight = serveAttempt % 2 === 1;

        activityPhase = "receive";
        haikyuuScene.dataset.activityPhase = "receive";
        haikyuuScene.dataset.receiveAttempt = String(serveAttempt);

        rStartX = fromRight ? w + 78 : -78;
        rStartY = h * (isMobile ? 0.16 : 0.18);
        const targetX = fromRight ? w * (isMobile ? 0.44 : 0.43) : w * (isMobile ? 0.56 : 0.57);
        const targetY = h * (isMobile ? 0.62 : 0.63);

        rPlannedSec = isMobile ? 1.56 : 1.48;
        rGravity = h * (isMobile ? 0.96 : 1.08);
        rVx = (targetX - rStartX) / rPlannedSec;
        rVy = (targetY - rStartY - 0.5 * rGravity * rPlannedSec * rPlannedSec) / rPlannedSec;

        rX = rStartX;
        rY = rStartY;
        rScaleStart = isMobile ? 0.62 : 0.56;
        rScaleEnd = isMobile ? 1.12 : 1.1;
        rScale = rScaleStart;
        rOpacity = 1;
        rRot = fromRight ? 35 : -35;
        rAngVel = fromRight ? -560 : 560;
        rSquash = 0;
        rSquashVel = 0;
        rElapsed = 0;
        rHitLocked = false;
        rTrail.length = 0;

        setReceiveCueState("hidden");
        showRallyBallInteractive(false);
        applyRallyBallTransform();
        ensureActivityLoop();
    }

    function pickNextRallyZone() {
        const { w, h, isMobile } = getSceneMetrics();
        const zones = isMobile
            ? [
                { nx: 0.25, ny: 0.56 },
                { nx: 0.75, ny: 0.50 },
                { nx: 0.30, ny: 0.38 },
                { nx: 0.72, ny: 0.64 },
                { nx: 0.50, ny: 0.45 }
            ]
            : [
                { nx: 0.27, ny: 0.57 },
                { nx: 0.73, ny: 0.51 },
                { nx: 0.35, ny: 0.38 },
                { nx: 0.68, ny: 0.64 },
                { nx: 0.50, ny: 0.45 }
            ];

        let idx = (lastZoneIndex + 1 + ((rallyHits + rallyResets) % 2)) % zones.length;
        if (idx === lastZoneIndex) {
            idx = (idx + 1) % zones.length;
        }
        lastZoneIndex = idx;
        return {
            x: w * zones[idx].nx,
            y: h * zones[idx].ny
        };
    }

    function launchNextRallyIncoming(startX, startY) {
        if (!haikyuuScene.classList.contains("active") || !rallyBallBtn) return;
        const { w, h, isMobile } = getSceneMetrics();
        const hitIdx = Math.min(RALLY_TARGET_HITS - 1, rallyHits);

        activityPhase = "rally-incoming";
        haikyuuScene.dataset.activityPhase = "rally";

        const sx = typeof startX === "number" ? startX : w * (lastZoneIndex % 2 === 0 ? 0.68 : 0.32);
        const sy = typeof startY === "number" ? startY : h * 0.22;
        const dest = pickNextRallyZone();

        const baseDur = RALLY_FLIGHT_DURATIONS[hitIdx] + (isMobile ? 0.08 : 0);
        rPlannedSec = baseDur;
        rGravity = h * (0.92 + hitIdx * 0.14);
        rVx = (dest.x - sx) / baseDur;
        rVy = (dest.y - sy - 0.5 * rGravity * baseDur * baseDur) / baseDur;

        rStartX = sx;
        rStartY = sy;
        rX = sx;
        rY = sy;
        rScaleStart = 0.68;
        rScaleEnd = 1.04 + hitIdx * 0.025;
        rScale = rScaleStart;
        rOpacity = 1;
        rAngVel = (dest.x >= sx ? 1 : -1) * (440 + hitIdx * 130);
        rSquash = 0;
        rSquashVel = 0;
        rElapsed = 0;
        rHitLocked = false;
        rTrail.length = 0;

        showRallyBallInteractive(true);
        applyRallyBallTransform();
        ensureActivityLoop();
    }

    function startSecretRallyPhase(originX, originY) {
        rallyHits = 0;
        updateRallyHud(0, false);
        setRallyHudVisible(true);
        launchNextRallyIncoming(originX, originY);
    }

    function triggerFinalRallySpike() {
        const { w, h } = getSceneMetrics();
        activityPhase = "rally-climax";
        haikyuuScene.dataset.activityPhase = "rally-climax";

        triggerImpactShake();
        spawnActivityBurst(rX, rY, 1.45, true);

        const targetX = rX < w * 0.5 ? w * 0.78 : w * 0.22;
        const targetY = -h * 0.14;
        rPlannedSec = 0.76;
        rGravity = -h * 0.32;
        rVx = (targetX - rX) / rPlannedSec;
        rVy = (targetY - rY - 0.5 * rGravity * rPlannedSec * rPlannedSec) / rPlannedSec;
        rAngVel = (targetX >= rX ? 1 : -1) * 1150;
        rScaleStart = rScale;
        rScaleEnd = 0.34;
        rSquash = 0.18;
        rSquashVel = -4.2;
        rElapsed = 0;
        rHitLocked = true;

        showRallyBallInteractive(false);
    }

    function completeRallyCelebration() {
        activityPhase = "rally-complete";
        hideRallyBall();
        haikyuuScene.dataset.activityPhase = "rally-complete";
        haikyuuScene.dataset.rallyComplete = "true";

        const { w, h } = getSceneMetrics();
        spawnActivityBurst(w * 0.5, h * 0.48, 1.35, true);

        if (rallyCompleteEl) {
            rallyCompleteEl.setAttribute("aria-hidden", "false");
            rallyCompleteEl.classList.add("is-visible");
        }
        haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:rallyComplete", { bubbles: true }));
    }

    function handleActiveBallHit() {
        if (rHitLocked) return;
        const { w, h } = getSceneMetrics();

        if (activityPhase === "receive") {
            rHitLocked = true;
            activityPhase = "receive-return";
            haikyuuScene.dataset.activityPhase = "receive-return";
            setReceiveCueState("exiting");
            triggerImpactShake();
            spawnActivityBurst(rX, rY, 1.05, false);

            const apexX = w * 0.5 + (rX < w * 0.5 ? w * 0.12 : -w * 0.12);
            const apexY = h * 0.21;
            rPlannedSec = 0.52;
            rGravity = h * 1.15;
            rVx = (apexX - rX) / rPlannedSec;
            rVy = (apexY - rY - 0.5 * rGravity * rPlannedSec * rPlannedSec) / rPlannedSec;
            rReturnTargetX = apexX;
            rReturnTargetY = apexY;
            rAngVel = -rAngVel * 1.25;
            rScaleStart = rScale;
            rScaleEnd = 0.68;
            rSquash = 0.16;
            rSquashVel = -3.8;
            rElapsed = 0;
            showRallyBallInteractive(false);
            return;
        }

        if (activityPhase === "rally-incoming") {
            rHitLocked = true;
            rallyHits += 1;
            updateRallyHud(rallyHits, true);

            if (rallyHits >= RALLY_TARGET_HITS) {
                triggerFinalRallySpike();
                return;
            }

            activityPhase = "rally-return";
            triggerImpactShake();
            spawnActivityBurst(rX, rY, 0.92 + rallyHits * 0.12, false);

            const nextApexX = rX < w * 0.5 ? w * (0.58 + Math.random() * 0.18) : w * (0.24 + Math.random() * 0.18);
            const nextApexY = h * 0.21;
            rPlannedSec = Math.max(0.34, 0.48 - rallyHits * 0.03);
            rGravity = h * 1.1;
            rVx = (nextApexX - rX) / rPlannedSec;
            rVy = (nextApexY - rY - 0.5 * rGravity * rPlannedSec * rPlannedSec) / rPlannedSec;
            rReturnTargetX = nextApexX;
            rReturnTargetY = nextApexY;
            rAngVel = (nextApexX >= rX ? 1 : -1) * (620 + rallyHits * 115);
            rScaleStart = rScale;
            rScaleEnd = 0.68;
            rSquash = 0.15;
            rSquashVel = -3.6;
            rElapsed = 0;
            showRallyBallInteractive(false);
        }
    }

    function stepActivityPhysics(ts) {
        if (!haikyuuScene.classList.contains("active")) {
            activityRaf = null;
            return;
        }
        if (!activityLastTs) activityLastTs = ts;
        const dt = Math.min((ts - activityLastTs) / 1000, 0.04);
        activityLastTs = ts;

        const { w, h } = getSceneMetrics();

        // Resorte de squash-stretch
        const springAcc = -240 * rSquash - 16 * rSquashVel;
        rSquashVel += springAcc * dt;
        rSquash += rSquashVel * dt;

        const ballInFlight =
            activityPhase === "receive" ||
            activityPhase === "receive-return" ||
            activityPhase === "rally-incoming" ||
            activityPhase === "rally-return" ||
            activityPhase === "rally-climax";

        if (ballInFlight) {
            rElapsed += dt;
            rVy += rGravity * dt;
            rX += rVx * dt;
            rY += rVy * dt;
            rRot += rAngVel * dt;

            const prog = Math.min(1, rElapsed / Math.max(0.15, rPlannedSec));
            rScale = rScaleStart + (rScaleEnd - rScaleStart) * prog;

            if (activityPhase === "rally-climax") {
                rOpacity = prog < 0.65 ? 1 : Math.max(0, 1 - (prog - 0.65) / 0.35);
            }

            rTrail.push({ x: rX, y: rY, size: 10 * rScale + (rallyHits * 1.4) });
            if (rTrail.length > 15) {
                rTrail.shift();
            }

            if (activityPhase === "receive") {
                if (rElapsed >= 0.20 && receiveCueEl && !receiveCueEl.classList.contains("is-visible")) {
                    setReceiveCueState("visible");
                }
                const insidePlayable = rX >= -10 && rX <= w + 10 && rY >= 20 && rY <= h - 10;
                if (insidePlayable && !rHitLocked && rallyBallBtn && rallyBallBtn.disabled) {
                    showRallyBallInteractive(true);
                }

                if (rY > h + 115 || rX < -150 || rX > w + 150) {
                    hideRallyBall();
                    setReceiveCueState("hidden");
                    rTrail.length = 0;
                    activityPhase = "waiting-receive";
                    haikyuuScene.dataset.activityPhase = "waiting-receive";
                    haikyuuScene.dataset.receiveMisses = String((Number(haikyuuScene.dataset.receiveMisses || "0") + 1));
                    scheduleActivityStep(launchReceiveServe, RECEIVE_RETRY_DELAY_MS);
                }
            } else if (activityPhase === "receive-return") {
                if (rElapsed >= rPlannedSec) {
                    startSecretRallyPhase(rReturnTargetX, rReturnTargetY);
                }
            } else if (activityPhase === "rally-incoming") {
                if (rY > h + 115 || rX < -150 || rX > w + 150) {
                    hideRallyBall();
                    rTrail.length = 0;
                    rallyHits = 0;
                    rallyResets += 1;
                    updateRallyHud(0, false);
                    activityPhase = "rally-reset";
                    haikyuuScene.dataset.activityPhase = "rally-reset";
                    scheduleActivityStep(() => {
                        launchNextRallyIncoming();
                    }, 860);
                }
            } else if (activityPhase === "rally-return") {
                if (rElapsed >= rPlannedSec) {
                    launchNextRallyIncoming(rReturnTargetX, rReturnTargetY);
                }
            } else if (activityPhase === "rally-climax") {
                if (rElapsed >= rPlannedSec) {
                    rTrail.length = 0;
                    completeRallyCelebration();
                }
            }

            applyRallyBallTransform();
        } else if (rTrail.length > 0) {
            rTrail.shift();
        }

        renderActivityCanvas(dt);

        if (ballInFlight || rRings.length > 0 || rSparks.length > 0 || rTrail.length > 0) {
            activityRaf = requestAnimationFrame(stepActivityPhysics);
        } else {
            activityRaf = null;
            activityLastTs = 0;
        }
    }

    function ensureActivityLoop() {
        if (activityRaf === null) {
            activityLastTs = 0;
            activityRaf = requestAnimationFrame(stepActivityPhysics);
        }
    }

    if (rallyBallBtn) {
        rallyBallBtn.addEventListener("pointerdown", (event) => {
            event.stopPropagation();
            if (rallyBallBtn.disabled || rHitLocked) return;
            lastPointerHitAt = performance.now();
            handleActiveBallHit();
        });

        rallyBallBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (performance.now() - lastPointerHitAt < 450) return;
            if (rallyBallBtn.disabled || rHitLocked) return;
            handleActiveBallHit();
        });
    }

    let gameIntroStarted = false;
    let gameIntroCompleted = false;

    function beginReceiveFlowAfterIntro() {
        if (activityPhase !== "intro") return;
        activityPhase = "waiting-receive";
        haikyuuScene.dataset.activityPhase = "waiting-receive";
        scheduleActivityStep(launchReceiveServe, 520);
    }

    function startHaikyuuGameIntro() {
        if (gameIntroStarted) return;
        gameIntroStarted = true;

        if (!introLayer || !introScreen1 || !introScreen2 || !introStartBtn) {
            haikyuuScene.dataset.introStage = "done";
            beginReceiveFlowAfterIntro();
            return;
        }

        haikyuuScene.dataset.introStage = "prompt-1";
        introLayer.setAttribute("aria-hidden", "false");
        introLayer.classList.add("is-active");
        introScreen1.setAttribute("aria-hidden", "false");
        introScreen1.classList.remove("is-exiting");
        requestAnimationFrame(() => {
            introScreen1.classList.add("is-visible");
        });

        setTimeout(() => {
            if (gameIntroCompleted) return;
            introScreen1.classList.remove("is-visible");
            introScreen1.classList.add("is-exiting");
            introScreen1.setAttribute("aria-hidden", "true");
        }, 2550);

        setTimeout(() => {
            if (gameIntroCompleted) return;
            haikyuuScene.dataset.introStage = "prompt-2";
            introScreen2.setAttribute("aria-hidden", "false");
            introScreen2.classList.remove("is-exiting");
            introStartBtn.disabled = false;
            requestAnimationFrame(() => {
                introScreen2.classList.add("is-visible");
            });
        }, 2980);
    }

    if (introStartBtn) {
        introStartBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (gameIntroCompleted || introStartBtn.disabled) return;
            gameIntroCompleted = true;
            introStartBtn.disabled = true;

            if (introScreen2) {
                introScreen2.classList.remove("is-visible");
                introScreen2.classList.add("is-exiting");
                introScreen2.setAttribute("aria-hidden", "true");
            }
            if (introLayer) {
                introLayer.classList.remove("is-active");
                introLayer.setAttribute("aria-hidden", "true");
            }

            haikyuuScene.dataset.introStage = "done";
            haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:introCompleted", { bubbles: true }));
            beginReceiveFlowAfterIntro();
        });
    }

    haikyuuScene.addEventListener("haikyuu:gymRevealed", () => {
        if (activityPhase !== "intro") return;
        syncActivityBallAsset();
        preloadRewardAssets();
        setTimeout(startHaikyuuGameIntro, 380);
    });

    // ==========================================
    // RECOMPENSA LEGENDARIA: CAJA KARASUNO Y PHOTOCARD
    // ==========================================
    let rewardPreloaded = false;
    let rewardPresented = false;
    let rewardOpened = false;
    let rewardClosing = false;
    let giftOpenCount = 0;

    function setCloseGiftBtnVisible(visible) {
        if (!closeGiftBtn) return;
        closeGiftBtn.disabled = !visible;
        closeGiftBtn.setAttribute("aria-hidden", visible ? "false" : "true");
        closeGiftBtn.classList.toggle("is-visible", visible);
    }

    function setGiftTrollVisible(visible) {
        if (!giftTrollMsg) return;
        giftTrollMsg.setAttribute("aria-hidden", visible ? "false" : "true");
        giftTrollMsg.classList.toggle("is-visible", visible);
    }

    function preloadRewardAssets() {
        if (rewardPreloaded) return;
        rewardPreloaded = true;
        if (giftBoxImg && typeof giftBoxImg.decode === "function") {
            giftBoxImg.decode().catch(() => {});
        }
        if (photocardImg && typeof photocardImg.decode === "function") {
            photocardImg.decode().catch(() => {});
        }
        if (novelCharImg && typeof novelCharImg.decode === "function") {
            novelCharImg.decode().catch(() => {});
        }
    }

    function presentLegendaryBox() {
        if (rewardPresented || !rewardLayer || !giftBoxBtn) return;
        rewardPresented = true;
        preloadRewardAssets();

        haikyuuScene.dataset.rewardStage = "box-entering";
        rewardLayer.setAttribute("aria-hidden", "false");
        rewardLayer.classList.add("is-box-present");

        if (rallyCompleteEl) {
            rallyCompleteEl.classList.add("is-dismissing");
            rallyCompleteEl.classList.remove("is-visible");
            rallyCompleteEl.setAttribute("aria-hidden", "true");
        }

        requestAnimationFrame(() => {
            giftBoxBtn.classList.add("is-entered");
        });

        setTimeout(() => {
            if (!giftBoxBtn || rewardOpened) return;
            giftBoxBtn.disabled = false;
            giftBoxBtn.classList.add("is-interactive");
            haikyuuScene.dataset.rewardStage = "box-ready";
            haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:boxReady", { bubbles: true }));
        }, 900);
    }

    function openLegendaryBox() {
        if (rewardOpened || rewardClosing || !giftBoxBtn || !rewardLayer) return;
        rewardOpened = true;
        giftOpenCount += 1;
        haikyuuScene.dataset.giftOpenCount = String(giftOpenCount);

        setGiftTrollVisible(false);
        setCloseGiftBtnVisible(false);
        if (photocardWrap) {
            photocardWrap.classList.remove("is-closing", "is-prominent", "is-emerging");
        }

        giftBoxBtn.disabled = true;
        giftBoxBtn.classList.remove("is-interactive", "is-closing-flash", "is-settled");
        giftBoxBtn.classList.add("is-shaking", "is-seam-glow");
        rewardLayer.classList.remove("is-photocard-hero");
        rewardLayer.classList.add("is-interior-lit");
        haikyuuScene.dataset.rewardStage = "box-opening";

        setTimeout(() => {
            if (!giftBoxBtn) return;
            giftBoxBtn.classList.remove("is-shaking");
            giftBoxBtn.classList.add("is-lid-open");
            triggerImpactShake();

            const { w, h } = getSceneMetrics();
            spawnActivityBurst(w * 0.5, h * 0.45, 1.25, true);
            ensureActivityLoop();
        }, 380);

        setTimeout(() => {
            if (!photocardWrap) return;
            haikyuuScene.dataset.rewardStage = "photocard-emerging";
            photocardWrap.setAttribute("aria-hidden", "false");
            photocardWrap.classList.add("is-emerging");
        }, 620);

        setTimeout(() => {
            if (photocardWrap) {
                photocardWrap.classList.remove("is-emerging");
                photocardWrap.classList.add("is-prominent");
            }
            if (giftBoxBtn) {
                giftBoxBtn.classList.add("is-settled");
            }
            if (rewardLayer) {
                rewardLayer.classList.add("is-photocard-hero");
            }
            setCloseGiftBtnVisible(true);
            haikyuuScene.dataset.rewardStage = "photocard-revealed";
            haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:photocardRevealed", { bubbles: true }));
        }, 1340);
    }

    function closeLegendaryBox() {
        if (!rewardOpened || rewardClosing || !giftBoxBtn || !rewardLayer) return;
        rewardClosing = true;

        setCloseGiftBtnVisible(false);
        haikyuuScene.dataset.rewardStage = "box-closing";

        if (photocardWrap) {
            photocardWrap.classList.remove("is-prominent", "is-emerging");
            photocardWrap.classList.add("is-closing");
        }

        setTimeout(() => {
            if (!giftBoxBtn || !rewardLayer) return;
            rewardLayer.classList.remove("is-photocard-hero", "is-interior-lit");
            giftBoxBtn.classList.remove("is-settled", "is-lid-open", "is-seam-glow");
            giftBoxBtn.classList.add("is-closing-flash");

            const { w, h } = getSceneMetrics();
            spawnActivityBurst(w * 0.5, h * 0.48, 0.95, false);
            ensureActivityLoop();
        }, 280);

        setTimeout(() => {
            if (photocardWrap) {
                photocardWrap.classList.remove("is-closing");
                photocardWrap.setAttribute("aria-hidden", "true");
            }
            if (giftBoxBtn) {
                giftBoxBtn.classList.remove("is-closing-flash");
                giftBoxBtn.disabled = false;
                giftBoxBtn.classList.add("is-interactive");
            }
            setGiftTrollVisible(true);
            rewardOpened = false;
            rewardClosing = false;
            haikyuuScene.dataset.rewardStage = "box-reclosed";
            haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:giftClosed", { bubbles: true }));
        }, 720);
    }

    if (closeGiftBtn) {
        closeGiftBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (closeGiftBtn.disabled || rewardClosing) return;
            closeLegendaryBox();
        });
    }

    function openSecondGiftNovelTransition() {
        if (rewardOpened || rewardClosing || !giftBoxBtn || !rewardLayer) return;
        rewardOpened = true;
        giftOpenCount += 1;
        haikyuuScene.dataset.giftOpenCount = String(giftOpenCount);

        setGiftTrollVisible(false);
        setCloseGiftBtnVisible(false);
        giftBoxBtn.disabled = true;
        giftBoxBtn.classList.remove("is-interactive", "is-closing-flash");
        giftBoxBtn.classList.add("is-shaking", "is-seam-glow");
        rewardLayer.classList.add("is-interior-lit");
        preloadRewardAssets();

        playPaintSplashSequence({
            originEl: giftBoxBtn,
            onBurstStart: () => {
                haikyuuScene.dataset.rewardStage = "second-paint-burst";
            },
            onCovered: () => {
                haikyuuScene.dataset.rewardStage = "second-paint-covered";
                haikyuuScene.classList.add("is-novel-mode");
                if (rewardLayer) {
                    rewardLayer.setAttribute("aria-hidden", "true");
                }
                if (novelLayer) {
                    novelLayer.setAttribute("aria-hidden", "false");
                    novelLayer.classList.add("is-visible");
                }
            },
            onDisperseStart: () => {
                haikyuuScene.dataset.rewardStage = "second-paint-dispersing";
            },
            onComplete: () => {
                if (novelLayer) {
                    novelLayer.classList.add("is-revealed");
                }
                haikyuuScene.dataset.rewardStage = "novel-revealed";
                haikyuuScene.dataset.novelActive = "true";
                haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:novelRevealed", { bubbles: true }));
            }
        });
    }

    if (giftBoxBtn) {
        giftBoxBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (giftBoxBtn.disabled || rewardOpened || rewardClosing) return;
            if (giftOpenCount >= 1) {
                openSecondGiftNovelTransition();
            } else {
                openLegendaryBox();
            }
        });
    }

    const HAIKYUU_NOVEL_DIALOGUES = [
        "Y pensar que hoy nació la persona más chida que he podido conocer.",
        "Tanto los buenos momentos como los más random se vuelven especiales contigo, JAJA.",
        "Espero que la vida te dé tantas razones para sonreír como las que tú, sin darte cuenta, puedes darle a las personas que te rodean.",
        "Nunca pienses que tienes que hacer algo extraordinario para ser alguien especial, porque siendo tú ya tienes mucho de eso.",
        "Mamá Coco estaría orgullosa JAJAJAJAJA."
    ];
    const NOVEL_TYPEWRITER_CHAR_MS = 26;

    let novelDialogueStarted = false;
    let novelDialogueIndex = 0;
    let novelIsTyping = false;
    let novelDialogueComplete = false;
    let novelTypeTimer = null;

    function clearNovelTypeTimer() {
        if (novelTypeTimer !== null) {
            clearTimeout(novelTypeTimer);
            novelTypeTimer = null;
        }
    }

    function syncNovelNavigationUi() {
        const total = HAIKYUU_NOVEL_DIALOGUES.length;
        const stepNum = Math.min(total, Math.max(1, novelDialogueIndex + 1));

        if (novelProgressText) {
            novelProgressText.textContent = `${stepNum} / ${total}`;
        }
        for (let i = 0; i < novelProgressPips.length; i++) {
            novelProgressPips[i].classList.toggle("is-active", i <= novelDialogueIndex);
        }
        if (novelPrevBtn) {
            novelPrevBtn.disabled = novelDialogueIndex <= 0;
        }
        if (novelNextBtn) {
            const isAtFinalCompleted = novelDialogueComplete && novelDialogueIndex >= total - 1;
            novelNextBtn.disabled = isAtFinalCompleted;
        }
    }

    function finishCurrentNovelDialogueLine() {
        clearNovelTypeTimer();
        if (novelDialogueText) {
            novelDialogueText.textContent = HAIKYUU_NOVEL_DIALOGUES[novelDialogueIndex] || "";
        }
        novelIsTyping = false;
        haikyuuScene.dataset.novelDialogueTyping = "false";

        if (novelDialogueIndex >= HAIKYUU_NOVEL_DIALOGUES.length - 1) {
            novelDialogueComplete = true;
            haikyuuScene.dataset.novelDialogueComplete = "true";
            if (novelDialogueBox) {
                novelDialogueBox.classList.remove("is-ready-advance");
                novelDialogueBox.classList.add("is-dialogue-complete");
            }
            haikyuuScene.dispatchEvent(new CustomEvent("haikyuu:novelDialogueFinished", { bubbles: true }));
        } else if (novelDialogueBox) {
            novelDialogueBox.classList.add("is-ready-advance");
        }
        syncNovelNavigationUi();
    }

    function startNovelDialogueLine(index) {
        if (!novelDialogueText || index < 0 || index >= HAIKYUU_NOVEL_DIALOGUES.length) return;
        clearNovelTypeTimer();

        novelDialogueIndex = index;
        novelIsTyping = true;
        novelDialogueComplete = false;
        haikyuuScene.dataset.novelDialogueIndex = String(index + 1);
        haikyuuScene.dataset.novelDialogueTyping = "true";
        haikyuuScene.dataset.novelDialogueComplete = "false";

        if (novelDialogueBox) {
            novelDialogueBox.classList.remove("is-ready-advance", "is-dialogue-complete");
        }
        syncNovelNavigationUi();

        const chars = Array.from(HAIKYUU_NOVEL_DIALOGUES[index]);
        let cursor = 0;
        novelDialogueText.textContent = "";

        const tickChar = () => {
            if (!novelIsTyping || novelDialogueIndex !== index) return;
            cursor += 1;
            novelDialogueText.textContent = chars.slice(0, cursor).join("");
            if (cursor >= chars.length) {
                finishCurrentNovelDialogueLine();
                return;
            }
            novelTypeTimer = setTimeout(tickChar, NOVEL_TYPEWRITER_CHAR_MS);
        };

        novelTypeTimer = setTimeout(tickChar, NOVEL_TYPEWRITER_CHAR_MS);
    }

    function handleNovelDialogueAdvance() {
        if (!novelDialogueStarted || novelDialogueComplete) return;
        if (novelIsTyping) {
            finishCurrentNovelDialogueLine();
            return;
        }
        if (novelDialogueIndex < HAIKYUU_NOVEL_DIALOGUES.length - 1) {
            startNovelDialogueLine(novelDialogueIndex + 1);
        }
    }

    function handleNovelDialogueBack() {
        if (!novelDialogueStarted || novelDialogueIndex <= 0) return;
        startNovelDialogueLine(novelDialogueIndex - 1);
    }

    if (novelPrevBtn) {
        novelPrevBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (novelPrevBtn.disabled) return;
            handleNovelDialogueBack();
        });
    }

    if (novelNextBtn) {
        novelNextBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (novelNextBtn.disabled) return;
            handleNovelDialogueAdvance();
        });
    }

    if (novelCharStage) {
        novelCharStage.addEventListener("click", (event) => {
            event.stopPropagation();
            handleNovelDialogueAdvance();
        });

        novelCharStage.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                handleNovelDialogueAdvance();
            }
        });
    }

    if (novelDialogueBox) {
        novelDialogueBox.addEventListener("click", (event) => {
            if (event.target && event.target.closest && event.target.closest(".haikyuu-novel-nav-btn")) {
                return;
            }
            event.stopPropagation();
            handleNovelDialogueAdvance();
        });

        novelDialogueBox.addEventListener("keydown", (event) => {
            if (event.target && event.target.closest && event.target.closest(".haikyuu-novel-nav-btn")) {
                return;
            }
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                handleNovelDialogueAdvance();
            }
        });
    }

    haikyuuScene.addEventListener("haikyuu:novelRevealed", () => {
        if (novelDialogueStarted) return;
        novelDialogueStarted = true;
        setTimeout(() => {
            startNovelDialogueLine(0);
        }, 320);
    });

    haikyuuScene.addEventListener("haikyuu:rallyComplete", () => {
        if (rewardPresented) return;
        preloadRewardAssets();
        setTimeout(presentLegendaryBox, 1650);
    });

    ballBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (ballTouched || ballBtn.disabled) return;
        if (state !== "vibrating" && state !== "resting") return;

        ballTouched = true;
        ballBtn.disabled = true;
        ballBtn.style.pointerEvents = "none";
        ballBtn.style.cursor = "default";
        cancelHinataInactivityTimer();
        spawnTouchBurst();

        dismissHinataAndAdvance();
    });

    haikyuuScene.addEventListener("haikyuu:sceneEntered", () => {
        preloadGymBackground();
        ensureAtmoLoop();
        setTimeout(startBallEntrance, 120);
    });

    haikyuuScene.addEventListener("pointermove", (event) => {
        if (!gymRevealedMode || window.innerWidth <= 768) return;
        const rect = haikyuuScene.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        haikyuuScene.style.setProperty("--gym-pan-x", `${(-nx * 14).toFixed(2)}px`);
        haikyuuScene.style.setProperty("--gym-pan-y", `${(-ny * 9).toFixed(2)}px`);
    });

    window.addEventListener("resize", () => {
        if (haikyuuScene.classList.contains("active")) {
            syncAtmoCanvas();
            syncFxCanvas();
            syncPaintCanvas();
            applyBallTransforms();
        }
    });
})();

/* ===== ESCENA 6: TRANSICIÓN DE PÁGINA HACIA GOJO SATORU ===== */
(function initHaikyuuToGojoTransition() {
    const haikyuuScene = document.getElementById("haikyuu-scene");
    const pageCornerBtn = document.getElementById("haikyuu-page-corner");
    const transitionStage = document.getElementById("gojo-transition-stage");
    const titleWrap = document.getElementById("gojo-transition-title-wrap");
    const videoLayer = document.getElementById("gojo-video-layer");
    const videoEl = document.getElementById("gojo-transition-video");
    const fallbackBtn = document.getElementById("gojo-video-fallback-btn");
    const haikyuuAudio = document.getElementById("haikyuu-scene-audio");

    if (!haikyuuScene || !pageCornerBtn || !transitionStage || !videoEl) {
        return;
    }

    const PAGE_TURN_DURATION_MS = 1580;
    const BLACK_HOLD_BEFORE_TITLE_MS = 1850;
    const TITLE_HOLD_MS = 3400;
    const TITLE_FADE_OUT_MS = 1450;
    const BLACK_HOLD_BEFORE_VIDEO_MS = 500;

    let cornerUnlocked = false;
    let transitionStarted = false;
    let videoPreloaded = false;
    let audioFadeTimer = null;

    function preloadTransitionVideo() {
        if (videoPreloaded) return;
        videoPreloaded = true;
        try {
            videoEl.muted = true;
            videoEl.defaultMuted = true;
            videoEl.loop = false;
            videoEl.controls = false;
            videoEl.playsInline = true;
            videoEl.preload = "auto";
            videoEl.load();
        } catch (_err) {
            /* Ignorar errores de precarga previa */
        }
    }

    function fadeOutHaikyuuMusic(durationMs) {
        if (!haikyuuAudio || haikyuuAudio.paused) return;
        if (audioFadeTimer !== null) {
            clearInterval(audioFadeTimer);
            audioFadeTimer = null;
        }
        const initialVolume = typeof haikyuuAudio.volume === "number" ? haikyuuAudio.volume : 0.44;
        const stepMs = 40;
        const steps = Math.max(1, Math.round(durationMs / stepMs));
        let currentStep = 0;

        audioFadeTimer = setInterval(() => {
            currentStep += 1;
            const ratio = Math.max(0, 1 - currentStep / steps);
            try {
                haikyuuAudio.volume = Math.max(0, initialVolume * ratio);
            } catch (_err) {
                /* noop */
            }
            if (currentStep >= steps || ratio <= 0) {
                clearInterval(audioFadeTimer);
                audioFadeTimer = null;
                try {
                    haikyuuAudio.pause();
                } catch (_err) {
                    /* noop */
                }
            }
        }, stepMs);
    }

    function unlockPageCorner() {
        if (cornerUnlocked || transitionStarted) return;
        cornerUnlocked = true;
        preloadTransitionVideo();

        setTimeout(() => {
            if (transitionStarted) return;
            pageCornerBtn.disabled = false;
            pageCornerBtn.setAttribute("aria-hidden", "false");
            haikyuuScene.classList.add("is-page-turn-ready");
            transitionStage.dataset.gojoTransition = "corner-ready";
        }, 440);
    }

    function hideFallbackButton() {
        if (!fallbackBtn) return;
        fallbackBtn.hidden = true;
        fallbackBtn.setAttribute("aria-hidden", "true");
    }

    function showFallbackButton() {
        if (!fallbackBtn) return;
        fallbackBtn.hidden = false;
        fallbackBtn.setAttribute("aria-hidden", "false");
        transitionStage.classList.add("is-video-visible");
        transitionStage.dataset.gojoTransition = "video-autoplay-blocked";
    }

    function startTransitionVideoPlayback() {
        transitionStage.dataset.gojoTransition = "video-starting";
        if (videoLayer) {
            videoLayer.setAttribute("aria-hidden", "false");
        }

        videoEl.muted = true;
        videoEl.defaultMuted = true;
        videoEl.loop = false;
        videoEl.controls = false;
        videoEl.playsInline = true;
        try {
            videoEl.currentTime = 0;
        } catch (_err) {
            /* noop */
        }

        const onStarted = () => {
            hideFallbackButton();
            transitionStage.classList.add("is-video-visible");
            transitionStage.dataset.gojoTransition = "video-playing";
        };

        try {
            const playPromise = videoEl.play();
            if (playPromise && typeof playPromise.then === "function") {
                playPromise.then(onStarted).catch(() => {
                    showFallbackButton();
                });
            } else {
                onStarted();
            }
        } catch (_err) {
            showFallbackButton();
        }
    }

    function beginPageTurnSequence() {
        if (transitionStarted) return;
        transitionStarted = true;
        preloadTransitionVideo();

        pageCornerBtn.disabled = true;
        pageCornerBtn.setAttribute("aria-hidden", "true");

        /* Prepara el fondo negro puro debajo de la hoja de Haikyuu antes de voltearla */
        transitionStage.setAttribute("aria-hidden", "false");
        transitionStage.classList.add("is-underlay", "is-casting-shadow");
        transitionStage.dataset.gojoTransition = "turning-page";

        fadeOutHaikyuuMusic(1320);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                haikyuuScene.classList.add("is-turning-page");
            });
        });

        /* Fase 2: Pantalla negra pura tras completar el volteo de página */
        setTimeout(() => {
            haikyuuScene.classList.add("is-page-turned-away");
            haikyuuScene.classList.remove("active", "is-revealed", "is-turning-page");
            haikyuuScene.setAttribute("aria-hidden", "true");

            transitionStage.classList.remove("is-underlay", "is-casting-shadow");
            transitionStage.classList.add("is-foreground");
            transitionStage.dataset.gojoTransition = "blackout";

            if (haikyuuAudio && !haikyuuAudio.paused) {
                try {
                    haikyuuAudio.pause();
                } catch (_err) {
                    /* noop */
                }
            }
        }, PAGE_TURN_DURATION_MS);

        /* Pausa en negro -> Entrada cinematográfica del título */
        const titleInDelay = PAGE_TURN_DURATION_MS + BLACK_HOLD_BEFORE_TITLE_MS;
        setTimeout(() => {
            if (titleWrap) {
                titleWrap.setAttribute("aria-hidden", "false");
            }
            transitionStage.classList.add("is-title-visible");
            transitionStage.dataset.gojoTransition = "title-in";
        }, titleInDelay);

        /* Desvanecimiento gradual del título */
        const titleOutDelay = titleInDelay + TITLE_HOLD_MS;
        setTimeout(() => {
            transitionStage.classList.add("is-title-exiting");
            transitionStage.dataset.gojoTransition = "title-out";
        }, titleOutDelay);

        /* Breve respiro negro tras desaparecer el título -> Reproducción del video */
        const preVideoBlackDelay = titleOutDelay + TITLE_FADE_OUT_MS;
        setTimeout(() => {
            transitionStage.classList.remove("is-title-visible", "is-title-exiting");
            if (titleWrap) {
                titleWrap.setAttribute("aria-hidden", "true");
            }
            transitionStage.dataset.gojoTransition = "pre-video-black";
        }, preVideoBlackDelay);

        const videoStartDelay = preVideoBlackDelay + BLACK_HOLD_BEFORE_VIDEO_MS;
        setTimeout(startTransitionVideoPlayback, videoStartDelay);
    }

    haikyuuScene.addEventListener("haikyuu:novelDialogueFinished", unlockPageCorner);

    pageCornerBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (pageCornerBtn.disabled || transitionStarted) return;
        beginPageTurnSequence();
    });

    pageCornerBtn.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            if (!pageCornerBtn.disabled && !transitionStarted) {
                beginPageTurnSequence();
            }
        }
    });

    if (fallbackBtn) {
        fallbackBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            hideFallbackButton();
            try {
                videoEl.muted = true;
                videoEl.loop = false;
                const retryPromise = videoEl.play();
                if (retryPromise && typeof retryPromise.then === "function") {
                    retryPromise
                        .then(() => {
                            transitionStage.classList.add("is-video-visible");
                            transitionStage.dataset.gojoTransition = "video-playing";
                        })
                        .catch(() => {
                            showFallbackButton();
                        });
                } else {
                    transitionStage.classList.add("is-video-visible");
                    transitionStage.dataset.gojoTransition = "video-playing";
                }
            } catch (_err) {
                showFallbackButton();
            }
        });
    }

    videoEl.addEventListener("ended", () => {
        try {
            videoEl.pause();
        } catch (_err) {
            /* noop */
        }
        transitionStage.dataset.gojoTransition = "video-ended";
        transitionStage.dispatchEvent(new CustomEvent("gojo:transitionVideoEnded", { bubbles: true }));
    });
})();

/* ===== ESCENA 7: PÁGINA TEMÁTICA DE GOJO SATORU + CARTA INTERACTIVA ===== */
(function initGojoThemeScene() {
    const transitionStage = document.getElementById("gojo-transition-stage");
    const transitionVideo = document.getElementById("gojo-transition-video");
    const gojoScene = document.getElementById("gojo-scene");
    const atmoCanvas = document.getElementById("gojo-atmo-canvas");
    const ringsEl = gojoScene ? gojoScene.querySelector(".gojo-infinity-rings") : null;
    const heroImg = document.getElementById("gojo-hero-img");
    const hotspotBtn = document.getElementById("gojo-letter-hotspot");
    const mobileCtaBtn = document.getElementById("gojo-letter-cta-mobile");
    const letterModal = document.getElementById("gojo-letter-modal");
    const letterBackdrop = document.getElementById("gojo-letter-backdrop");
    const letterCloseBtn = document.getElementById("gojo-letter-close-btn");
    const pageCornerBtn = document.getElementById("haikyuu-page-corner");
    const fallbackBtn = document.getElementById("gojo-video-fallback-btn");
    const gojoAudio = document.getElementById("gojo-scene-audio");
    const haikyuuAudio = document.getElementById("haikyuu-scene-audio");
    const gojoMusicToggleBtn = document.getElementById("gojo-music-toggle");
    const gojoMusicStateText = document.getElementById("gojo-music-state-text");
    const gojoMusicStateShort = document.getElementById("gojo-music-state-short");

    if (!gojoScene || !hotspotBtn || !letterModal || !letterCloseBtn) {
        return;
    }

    const atmoCtx = atmoCanvas ? atmoCanvas.getContext("2d") : null;
    const LETTER_CLOSE_MS = 420;
    const SCENE_FADE_MS = 1180;
    const GOJO_TARGET_VOLUME = 0.42;

    let sceneEntered = false;
    let scenePreloaded = false;
    let letterOpen = false;
    let letterAnimating = false;
    let atmoRaf = null;
    let atmoLastTime = 0;
    let particles = [];
    let gojoMusicEnabled = true;
    let gojoMusicHasPlayedOnce = false;
    let gojoAudioPrimed = false;

    function syncGojoMusicUi() {
        const isPlaying = Boolean(
            gojoMusicEnabled &&
            sceneEntered &&
            gojoAudio &&
            !gojoAudio.paused
        );
        const stateLabel = !gojoMusicEnabled
            ? "off"
            : !sceneEntered
                ? "standby"
                : isPlaying
                    ? "playing"
                    : "paused";

        gojoScene.dataset.musicEnabled = gojoMusicEnabled ? "true" : "false";
        gojoScene.dataset.musicState = stateLabel;

        if (gojoAudio) {
            gojoScene.dataset.musicPaused = String(gojoAudio.paused);
        }
        if (gojoMusicStateText) {
            gojoMusicStateText.textContent = gojoMusicEnabled ? "ON" : "OFF";
        }
        if (gojoMusicStateShort) {
            gojoMusicStateShort.textContent = gojoMusicEnabled ? "ON" : "OFF";
        }
        if (gojoMusicToggleBtn) {
            gojoMusicToggleBtn.setAttribute("aria-pressed", gojoMusicEnabled ? "true" : "false");
            gojoMusicToggleBtn.classList.toggle("is-on", gojoMusicEnabled);
            gojoMusicToggleBtn.classList.toggle("is-off", !gojoMusicEnabled);
            gojoMusicToggleBtn.classList.toggle("is-playing", isPlaying);
        }
    }

    function primeGojoMusicInGesture() {
        if (!gojoAudio || gojoAudioPrimed || sceneEntered) return;
        gojoAudioPrimed = true;
        try {
            gojoAudio.muted = true;
            gojoAudio.volume = 0;
            const p = gojoAudio.play();
            if (p && typeof p.then === "function") {
                p.then(() => {
                    if (!sceneEntered) {
                        gojoAudio.pause();
                        gojoAudio.currentTime = 0;
                    }
                    gojoAudio.muted = false;
                    gojoAudio.volume = GOJO_TARGET_VOLUME;
                    syncGojoMusicUi();
                }).catch(() => {
                    gojoAudio.muted = false;
                    gojoAudio.volume = GOJO_TARGET_VOLUME;
                    syncGojoMusicUi();
                });
            }
        } catch (_err) {
            gojoAudio.muted = false;
        }
    }

    function playGojoMusicSafely(fromStart) {
        if (!gojoAudio || !gojoMusicEnabled || !sceneEntered) {
            syncGojoMusicUi();
            return;
        }
        if (!gojoAudio.paused) {
            syncGojoMusicUi();
            return;
        }
        try {
            if (fromStart || !gojoMusicHasPlayedOnce) {
                gojoAudio.currentTime = 0;
            }
            gojoAudio.muted = false;
            gojoAudio.volume = GOJO_TARGET_VOLUME;
            const p = gojoAudio.play();
            gojoMusicHasPlayedOnce = true;
            if (p && typeof p.then === "function") {
                p.then(() => {
                    syncGojoMusicUi();
                }).catch(() => {
                    syncGojoMusicUi();
                });
            } else {
                syncGojoMusicUi();
            }
        } catch (_err) {
            syncGojoMusicUi();
        }
    }

    function triggerGojoMusicOnEnter() {
        if (haikyuuAudio && !haikyuuAudio.paused) {
            try {
                haikyuuAudio.pause();
            } catch (_err) {
                /* noop */
            }
        }
        if (gojoMusicEnabled) {
            playGojoMusicSafely(true);
        } else {
            syncGojoMusicUi();
        }
    }

    if (gojoAudio) {
        gojoAudio.addEventListener("canplay", () => {
            gojoScene.dataset.gojoAudioStatus = "ready";
        });
        gojoAudio.addEventListener("error", () => {
            gojoScene.dataset.gojoAudioStatus = "error";
        });
        gojoAudio.addEventListener("play", syncGojoMusicUi);
        gojoAudio.addEventListener("pause", syncGojoMusicUi);
    }

    if (gojoMusicToggleBtn) {
        gojoMusicToggleBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            gojoMusicEnabled = !gojoMusicEnabled;
            if (!gojoMusicEnabled) {
                if (gojoAudio && !gojoAudio.paused) {
                    gojoAudio.pause();
                }
            } else if (sceneEntered) {
                playGojoMusicSafely(!gojoMusicHasPlayedOnce);
            }
            syncGojoMusicUi();
        });
    }

    syncGojoMusicUi();

    function preloadGojoAssets() {
        if (scenePreloaded || !heroImg) return;
        scenePreloaded = true;
        const img = new Image();
        img.decoding = "async";
        img.src = heroImg.getAttribute("src") || "images/imagesgojo_asset/gojo_full_composition.png";
    }

    function buildParticles(w, h) {
        const count = window.innerWidth <= 768 ? 34 : 58;
        particles = [];
        for (let i = 0; i < count; i++) {
            const isOrb = i % 7 === 0;
            particles.push({
                x: Math.random() * w,
                y: Math.random() * h,
                r: isOrb ? 2.4 + Math.random() * 2.8 : 0.8 + Math.random() * 1.7,
                vx: (Math.random() - 0.5) * 14,
                vy: -(8 + Math.random() * 18),
                alpha: 0.2 + Math.random() * 0.55,
                phase: Math.random() * Math.PI * 2,
                speed: 1.2 + Math.random() * 1.8,
                hue: i % 3 === 0 ? "215, 240, 255" : i % 2 === 0 ? "128, 206, 255" : "92, 168, 255",
                isOrb
            });
        }
    }

    function syncAtmoCanvas() {
        if (!atmoCanvas || !atmoCtx) return;
        const rect = gojoScene.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width || window.innerWidth));
        const h = Math.max(1, Math.round(rect.height || window.innerHeight));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (atmoCanvas.width !== Math.round(w * dpr) || atmoCanvas.height !== Math.round(h * dpr)) {
            atmoCanvas.width = Math.round(w * dpr);
            atmoCanvas.height = Math.round(h * dpr);
            atmoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            buildParticles(w, h);
        }
    }

    function tickAtmo(now) {
        if (!gojoScene.classList.contains("is-active") || !atmoCtx || !atmoCanvas) {
            atmoRaf = null;
            return;
        }
        const dt = Math.min(0.05, atmoLastTime ? (now - atmoLastTime) / 1000 : 0.016);
        atmoLastTime = now;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = atmoCanvas.width / dpr;
        const h = atmoCanvas.height / dpr;
        atmoCtx.clearRect(0, 0, w, h);

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += (p.vx + Math.sin(now * 0.0008 + p.phase) * 7) * dt;
            p.y += p.vy * dt;

            if (p.y < -18) {
                p.y = h + 16;
                p.x = Math.random() * w;
            }
            if (p.x < -18) p.x = w + 16;
            if (p.x > w + 18) p.x = -16;

            const pulse = 0.55 + 0.45 * Math.sin(now * 0.001 * p.speed + p.phase);
            const alpha = p.alpha * pulse;

            if (p.isOrb) {
                const grad = atmoCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5.2);
                grad.addColorStop(0, `rgba(${p.hue}, ${alpha.toFixed(3)})`);
                grad.addColorStop(0.45, `rgba(${p.hue}, ${(alpha * 0.35).toFixed(3)})`);
                grad.addColorStop(1, `rgba(${p.hue}, 0)`);
                atmoCtx.fillStyle = grad;
                atmoCtx.beginPath();
                atmoCtx.arc(p.x, p.y, p.r * 5.2, 0, Math.PI * 2);
                atmoCtx.fill();
            } else {
                atmoCtx.fillStyle = `rgba(${p.hue}, ${alpha.toFixed(3)})`;
                atmoCtx.beginPath();
                atmoCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                atmoCtx.fill();
            }
        }

        atmoRaf = requestAnimationFrame(tickAtmo);
    }

    function ensureAtmoLoop() {
        if (!atmoCanvas || !atmoCtx) return;
        syncAtmoCanvas();
        if (atmoRaf === null) {
            atmoLastTime = 0;
            atmoRaf = requestAnimationFrame(tickAtmo);
        }
    }

    function enterGojoScene() {
        if (sceneEntered) return;
        sceneEntered = true;
        preloadGojoAssets();

        gojoScene.classList.add("is-active");
        gojoScene.setAttribute("aria-hidden", "false");
        gojoScene.dataset.gojoScene = "entering";
        ensureAtmoLoop();
        triggerGojoMusicOnEnter();

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                gojoScene.classList.add("is-revealed");
            });
        });

        setTimeout(() => {
            gojoScene.dataset.gojoScene = "active";
            gojoScene.dispatchEvent(new CustomEvent("gojo:sceneEntered", { bubbles: true }));
        }, SCENE_FADE_MS);
    }

    function scheduleGojoOverlayDuringVideo() {
        if (sceneEntered) return;
        preloadGojoAssets();
        setTimeout(() => {
            if (transitionVideo && !transitionVideo.ended) {
                enterGojoScene();
            } else if (!sceneEntered) {
                enterGojoScene();
            }
        }, 260);
    }

    function openGojoLetter() {
        if (letterOpen || letterAnimating || !sceneEntered) return;
        letterAnimating = true;
        letterOpen = true;

        gojoScene.dataset.letterOpen = "true";
        hotspotBtn.setAttribute("aria-expanded", "true");
        if (mobileCtaBtn) {
            mobileCtaBtn.setAttribute("aria-expanded", "true");
        }

        letterModal.classList.remove("is-closing");
        letterModal.classList.add("is-mounted");
        letterModal.setAttribute("aria-hidden", "false");

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                letterModal.classList.add("is-open");
            });
        });

        setTimeout(() => {
            letterAnimating = false;
            try {
                letterCloseBtn.focus({ preventScroll: true });
            } catch (_err) {
                /* noop */
            }
        }, 480);
    }

    function closeGojoLetter() {
        if (!letterOpen || letterAnimating) return;
        letterAnimating = true;
        letterOpen = false;

        gojoScene.dataset.letterOpen = "false";
        hotspotBtn.setAttribute("aria-expanded", "false");
        if (mobileCtaBtn) {
            mobileCtaBtn.setAttribute("aria-expanded", "false");
        }

        letterModal.classList.remove("is-open");
        letterModal.classList.add("is-closing");

        setTimeout(() => {
            letterModal.classList.remove("is-mounted", "is-closing");
            letterModal.setAttribute("aria-hidden", "true");
            letterAnimating = false;
            try {
                hotspotBtn.focus({ preventScroll: true });
            } catch (_err) {
                /* noop */
            }
        }, LETTER_CLOSE_MS);
    }

    if (pageCornerBtn) {
        pageCornerBtn.addEventListener("click", primeGojoMusicInGesture, { once: true });
    }

    if (fallbackBtn) {
        fallbackBtn.addEventListener("click", primeGojoMusicInGesture, { once: true });
    }

    if (transitionVideo) {
        transitionVideo.addEventListener("loadstart", preloadGojoAssets, { once: true });
        transitionVideo.addEventListener("playing", scheduleGojoOverlayDuringVideo, { once: true });
    }

    if (transitionStage) {
        transitionStage.addEventListener("gojo:transitionVideoEnded", enterGojoScene);
    }

    hotspotBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        openGojoLetter();
    });

    if (mobileCtaBtn) {
        mobileCtaBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            openGojoLetter();
        });
    }

    letterCloseBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        closeGojoLetter();
    });

    if (letterBackdrop) {
        letterBackdrop.addEventListener("click", (event) => {
            event.stopPropagation();
            closeGojoLetter();
        });
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && letterOpen) {
            event.preventDefault();
            closeGojoLetter();
        }
    });

    gojoScene.addEventListener("pointermove", (event) => {
        if (!ringsEl || !sceneEntered || window.innerWidth <= 768) return;
        const rect = gojoScene.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        ringsEl.style.transform = `translate3d(${(-nx * 14).toFixed(2)}px, ${(-ny * 10).toFixed(2)}px, 0)`;
    });

    window.addEventListener("resize", () => {
        if (gojoScene.classList.contains("is-active")) {
            syncAtmoCanvas();
        }
    });
})();

/* ===== ESCENA 8: TRANSICIÓN FINAL — RAMO DE FLORES DIGITAL EN PARTÍCULAS LUMINOSAS ===== */
(function initBouquetParticleTransition() {
    const gojoScene = document.getElementById("gojo-scene");
    const transitionStage = document.getElementById("gojo-transition-stage");
    const transitionVideo = document.getElementById("gojo-transition-video");
    const gojoContinueBtn = document.getElementById("gojo-continue-btn");
    const gojoLetterModal = document.getElementById("gojo-letter-modal");
    const gojoAudio = document.getElementById("gojo-scene-audio");
    const bouquetScene = document.getElementById("bouquet-transition-scene");
    const canvas = document.getElementById("bouquet-canvas");

    if (!gojoScene || !gojoContinueBtn || !bouquetScene || !canvas) {
        return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        return;
    }

    const EXIT_GOJO_MS = 1150;
    const BLACK_PAUSE_MS = 650;
    const BOUQUET_STAGE_1_END = 2.6;   // Lluvia digital verde/amarilla inicial
    const BOUQUET_STAGE_2_END = 5.6;   // Formación progresiva de base, tallos y hojas
    const BOUQUET_STAGE_3_END = 9.4;   // Nacimiento progresivo de flores rosadas, blancas y centros dorados
    const BOUQUET_HOLD_END = 12.8;     // Estabilización luminosa y definición plena
    const BOUQUET_FADE_MS = 1550;

    let sequenceStarted = false;
    let fadeTriggered = false;
    let rafId = null;
    let animStartMs = 0;
    let sceneW = window.innerWidth;
    let sceneH = window.innerHeight;
    let sprites = null;
    let structuralParticles = [];
    let ambientParticles = [];
    let sparklePoints = [];

    const PALETTE = {
        greenBright: { rgb: "94, 255, 138", hex: "#5eff8a" },
        greenDeep: { rgb: "34, 212, 96", hex: "#22d460" },
        greenLime: { rgb: "184, 255, 114", hex: "#b8ff72" },
        gold: { rgb: "255, 232, 110", hex: "#ffe86e" },
        pinkSoft: { rgb: "255, 196, 222", hex: "#ffc4de" },
        pinkMid: { rgb: "255, 116, 172", hex: "#ff74ac" },
        pinkDeep: { rgb: "255, 58, 136", hex: "#ff3a88" },
        white: { rgb: "255, 248, 252", hex: "#fff8fc" }
    };

    function clamp01(v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function easeOutCubic(t) {
        const inv = 1 - t;
        return 1 - inv * inv * inv;
    }

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function buildGlowSprites() {
        if (sprites) return sprites;
        sprites = {};
        const keys = Object.keys(PALETTE);
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const c = document.createElement("canvas");
            c.width = 24;
            c.height = 24;
            const sctx = c.getContext("2d");
            const grad = sctx.createRadialGradient(12, 12, 0.4, 12, 12, 12);
            grad.addColorStop(0, "rgba(255, 255, 255, 1)");
            grad.addColorStop(0.24, `rgba(${PALETTE[key].rgb}, 0.92)`);
            grad.addColorStop(0.55, `rgba(${PALETTE[key].rgb}, 0.34)`);
            grad.addColorStop(1, `rgba(${PALETTE[key].rgb}, 0)`);
            sctx.fillStyle = grad;
            sctx.fillRect(0, 0, 24, 24);
            sprites[key] = c;
        }
        return sprites;
    }

    function fadeOutGojoAudio(durationMs) {
        if (!gojoAudio || gojoAudio.paused) return;
        const startVol = typeof gojoAudio.volume === "number" ? gojoAudio.volume : 0.42;
        const stepMs = 40;
        const steps = Math.max(1, Math.round(durationMs / stepMs));
        let count = 0;
        const timer = setInterval(() => {
            count += 1;
            const ratio = Math.max(0, 1 - count / steps);
            try {
                gojoAudio.volume = Math.max(0, startVol * ratio);
            } catch (_err) {
                /* noop */
            }
            if (count >= steps || ratio <= 0) {
                clearInterval(timer);
                try {
                    gojoAudio.pause();
                } catch (_err) {
                    /* noop */
                }
            }
        }, stepMs);
    }

    function addStructuralDot(nx, ny, colorKey, size, brightness, revealStart, revealDur, stageGroup) {
        // Origen inicial en columnas verticales digitales en zona superior/central
        const laneCount = 26;
        const laneIndex = Math.floor(Math.random() * laneCount);
        const laneX = ((laneIndex + 0.5) / laneCount - 0.5) * 0.92;
        const rainSeedX = nx * 0.45 + laneX * 0.55 + (Math.random() - 0.5) * 0.025;
        const rainSeedY = -0.92 + Math.random() * 1.15;

        structuralParticles.push({
            nx,
            ny,
            tx: 0,
            ty: 0,
            colorKey,
            size,
            brightness,
            revealStart,
            revealDur,
            stageGroup, // 0: base/tallos, 1: hojas, 2: flores
            seedX: rainSeedX,
            seedY: rainSeedY,
            fallSpeed: 0.14 + Math.random() * 0.24,
            swirlDir: (Math.random() < 0.5 ? -1 : 1) * (0.04 + Math.random() * 0.11),
            twinklePhase: Math.random() * Math.PI * 2,
            twinkleFreq: 2.2 + Math.random() * 3.4,
            isRim: brightness >= 0.92
        });
    }

    function sampleBezierStem(p0, p1, p2, samples, revealBase, revealSpan, toneBias) {
        for (let i = 0; i <= samples; i++) {
            const u = i / samples;
            const inv = 1 - u;
            const x = inv * inv * p0[0] + 2 * inv * u * p1[0] + u * u * p2[0];
            const y = inv * inv * p0[1] + 2 * inv * u * p1[1] + u * u * p2[1];
            const jitter = (Math.random() - 0.5) * 0.011;
            const colorKey = i % 5 === 0 ? "greenLime" : toneBias && i % 2 === 0 ? "greenBright" : "greenDeep";
            // Progresa de abajo hacia arriba según u
            const rStart = revealBase + u * revealSpan;
            addStructuralDot(
                x + jitter,
                y + (Math.random() - 0.5) * 0.008,
                colorKey,
                i % 3 === 0 ? 1.55 : 1.15,
                0.76 + Math.random() * 0.24,
                rStart,
                0.78 + Math.random() * 0.42,
                0
            );
        }
    }

    function sampleLeaf(cx, cy, length, width, angle, revealBase, dotCount) {
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);

        for (let i = 0; i < dotCount; i++) {
            const u = Math.pow(Math.random(), 0.85);
            const halfW = width * Math.sin(Math.PI * u) * (1 - 0.18 * u);
            const isOutlineOrVein = i % 3 === 0;
            let v;
            if (i % 5 === 0) {
                v = 0; // nervadura central
            } else if (isOutlineOrVein) {
                v = (Math.random() < 0.5 ? -1 : 1) * (0.86 + Math.random() * 0.16);
            } else {
                v = (Math.random() * 2 - 1) * 0.82;
            }

            const lx = u * length;
            const ly = v * halfW;
            const nx = cx + lx * cosA - ly * sinA;
            const ny = cy + lx * sinA + ly * cosA;
            const colorKey = isOutlineOrVein
                ? Math.random() < 0.35
                    ? "greenLime"
                    : "greenBright"
                : "greenDeep";

            addStructuralDot(
                nx,
                ny,
                colorKey,
                isOutlineOrVein ? 1.5 : 1.15,
                isOutlineOrVein ? 0.92 : 0.7 + Math.random() * 0.2,
                revealBase + u * 0.95,
                0.85 + Math.random() * 0.45,
                1
            );
        }
    }

    function sampleFlower(fx, fy, radius, petalCount, rotOffset, paletteSet, revealBase, dotCount) {
        const innerRadius = radius * 0.54;
        const rimStepsPerPetal = Math.max(10, Math.round((dotCount * 0.34) / petalCount));
        const innerRimSteps = Math.max(7, Math.round((dotCount * 0.22) / petalCount));
        const maxSpread = (Math.PI / petalCount) * 0.88;

        // 1. Contorno nítido de cada pétalo exterior
        for (let pIdx = 0; pIdx < petalCount; pIdx++) {
            const baseAngle = rotOffset + (pIdx * Math.PI * 2) / petalCount;
            for (let s = 0; s <= rimStepsPerPetal; s++) {
                const t = s / rimStepsPerPetal;
                const localSpread = (t * 2 - 1) * maxSpread;
                const petalShape = Math.pow(Math.max(0.14, Math.cos((localSpread * petalCount) / 2.02)), 0.52);
                const r = radius * petalShape;
                const angle = baseAngle + localSpread;
                const nx = fx + Math.cos(angle) * r;
                const ny = fy + Math.sin(angle) * r * 0.92;

                addStructuralDot(
                    nx,
                    ny,
                    paletteSet.rim,
                    1.28,
                    0.95,
                    revealBase + (pIdx / petalCount) * 0.4 + Math.abs(t - 0.5) * 0.35,
                    0.88,
                    2
                );
            }
        }

        // 2. Relleno interior delicado de pétalos exteriores
        const outerFillDots = Math.round(dotCount * 0.36);
        for (let i = 0; i < outerFillDots; i++) {
            const pIdx = i % petalCount;
            const baseAngle = rotOffset + (pIdx * Math.PI * 2) / petalCount;
            const localSpread = (Math.random() * 2 - 1) * maxSpread * 0.84;
            const petalShape = Math.pow(Math.max(0.14, Math.cos((localSpread * petalCount) / 2.02)), 0.54);
            const radialFrac = 0.32 + Math.random() * 0.6;
            const r = radius * petalShape * radialFrac;
            const angle = baseAngle + localSpread;

            addStructuralDot(
                fx + Math.cos(angle) * r,
                fy + Math.sin(angle) * r * 0.92,
                paletteSet.outer,
                1.08,
                0.58 + Math.random() * 0.18,
                revealBase + radialFrac * 0.6 + (pIdx / petalCount) * 0.3,
                0.92,
                2
            );
        }

        // 3. Segunda capa de pétalos interiores rotados (contorno + relleno suave)
        for (let pIdx = 0; pIdx < petalCount; pIdx++) {
            const baseAngle = rotOffset + Math.PI / petalCount + (pIdx * Math.PI * 2) / petalCount;
            for (let s = 0; s <= innerRimSteps; s++) {
                const t = s / innerRimSteps;
                const localSpread = (t * 2 - 1) * maxSpread * 0.92;
                const petalShape = Math.pow(Math.max(0.16, Math.cos((localSpread * petalCount) / 2.0)), 0.52);
                const r = innerRadius * petalShape;
                const angle = baseAngle + localSpread;

                addStructuralDot(
                    fx + Math.cos(angle) * r,
                    fy + Math.sin(angle) * r * 0.92,
                    paletteSet.innerRim,
                    1.18,
                    0.92,
                    revealBase + 0.45 + (pIdx / petalCount) * 0.3,
                    0.82,
                    2
                );
            }
        }

        const innerFillDots = Math.round(dotCount * 0.16);
        for (let i = 0; i < innerFillDots; i++) {
            const pIdx = i % petalCount;
            const baseAngle = rotOffset + Math.PI / petalCount + (pIdx * Math.PI * 2) / petalCount;
            const localSpread = (Math.random() * 2 - 1) * maxSpread * 0.78;
            const petalShape = Math.pow(Math.max(0.16, Math.cos((localSpread * petalCount) / 2.0)), 0.54);
            const r = innerRadius * petalShape * (0.3 + Math.random() * 0.62);
            const angle = baseAngle + localSpread;

            addStructuralDot(
                fx + Math.cos(angle) * r,
                fy + Math.sin(angle) * r * 0.92,
                paletteSet.inner,
                1.05,
                0.62,
                revealBase + 0.52 + Math.random() * 0.35,
                0.8,
                2
            );
        }

        // 4. Centro amarillo/dorado luminoso
        const centerDots = Math.max(16, Math.round(dotCount * 0.18));
        for (let i = 0; i < centerDots; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = radius * 0.19 * Math.sqrt(Math.random());
            addStructuralDot(
                fx + Math.cos(angle) * r,
                fy + Math.sin(angle) * r * 0.9,
                i % 5 === 0 ? "white" : "gold",
                1.22 + Math.random() * 0.32,
                0.94,
                revealBase + 0.78 + Math.random() * 0.3,
                0.76,
                2
            );
        }
    }

    function sampleBabysBreathCluster(cx, cy, spread, dots, revealBase) {
        for (let i = 0; i < dots; i++) {
            const subX = cx + (Math.random() - 0.5) * spread;
            const subY = cy + (Math.random() - 0.5) * spread * 0.85;
            const colorKey = i % 5 === 0 ? "pinkSoft" : "white";
            addStructuralDot(
                subX,
                subY,
                colorKey,
                1.1 + Math.random() * 0.65,
                0.88 + Math.random() * 0.12,
                revealBase + Math.random() * 0.75,
                0.85 + Math.random() * 0.4,
                2
            );
        }
    }

    function generateBouquetBlueprint() {
        structuralParticles = [];
        ambientParticles = [];
        sparklePoints = [];

        const isMobile = window.innerWidth <= 768;
        const density = isMobile ? 0.74 : 1.0;

        // 1. Base reunida y atadura del ramo (aparece primero en Etapa 2)
        const waistY = 0.35;
        for (let i = 0; i < Math.round(90 * density); i++) {
            const band = (i / Math.round(90 * density)) * 2 - 1;
            const nx = band * 0.068 + (Math.random() - 0.5) * 0.012;
            const ny = waistY + Math.sin(band * Math.PI) * 0.02 + (Math.random() - 0.5) * 0.03;
            addStructuralDot(
                nx,
                ny,
                i % 4 === 0 ? "gold" : i % 2 === 0 ? "greenLime" : "greenBright",
                1.5,
                0.92,
                2.05 + Math.random() * 0.7,
                0.85,
                0
            );
        }

        // Tallos inferiores agrupados bajo la atadura
        const lowerStalkOffsets = [-0.042, -0.026, -0.012, 0.0, 0.014, 0.028, 0.044];
        for (let s = 0; s < lowerStalkOffsets.length; s++) {
            const off = lowerStalkOffsets[s];
            sampleBezierStem(
                [off * 2.5, 0.78 - Math.abs(off) * 0.8],
                [off * 1.3, 0.56],
                [off * 0.75, waistY],
                Math.round(24 * density),
                2.0 + s * 0.08,
                0.85,
                s % 2 === 0
            );
        }

        // 2. Flores (11 flores en diferentes tamaños, capas y colores) + sus tallos ascendentes
        const PALETTES = {
            heroRose: { outer: "pinkMid", rim: "pinkSoft", inner: "pinkDeep", innerRim: "white" },
            blushCream: { outer: "pinkSoft", rim: "white", inner: "pinkMid", innerRim: "white" },
            intenseRose: { outer: "pinkDeep", rim: "pinkMid", inner: "pinkSoft", innerRim: "white" },
            pureWhite: { outer: "white", rim: "pinkSoft", inner: "pinkSoft", innerRim: "white" }
        };

        const blooms = [
            // Corona superior central
            { x: 0.0, y: -0.52, r: 0.165, p: 6, rot: 0.2, pal: PALETTES.blushCream, rev: 5.2, dots: 120 },
            { x: -0.22, y: -0.41, r: 0.145, p: 5, rot: 0.55, pal: PALETTES.heroRose, rev: 5.65, dots: 105 },
            { x: 0.21, y: -0.40, r: 0.142, p: 6, rot: 0.9, pal: PALETTES.pureWhite, rev: 5.85, dots: 105 },
            // Nivel medio abundante
            { x: -0.03, y: -0.23, r: 0.175, p: 6, rot: 0.12, pal: PALETTES.intenseRose, rev: 5.4, dots: 132 },
            { x: -0.35, y: -0.17, r: 0.135, p: 5, rot: 1.1, pal: PALETTES.pureWhite, rev: 6.15, dots: 96 },
            { x: 0.34, y: -0.18, r: 0.138, p: 5, rot: 0.4, pal: PALETTES.heroRose, rev: 6.3, dots: 96 },
            { x: -0.19, y: -0.04, r: 0.148, p: 6, rot: 0.72, pal: PALETTES.blushCream, rev: 6.55, dots: 108 },
            { x: 0.18, y: -0.03, r: 0.15, p: 6, rot: 0.35, pal: PALETTES.intenseRose, rev: 6.75, dots: 108 },
            // Brotes inferiores del domo
            { x: 0.01, y: 0.09, r: 0.135, p: 5, rot: 0.88, pal: PALETTES.pureWhite, rev: 7.0, dots: 95 },
            { x: -0.31, y: 0.06, r: 0.115, p: 5, rot: 0.18, pal: PALETTES.heroRose, rev: 7.2, dots: 82 },
            { x: 0.32, y: 0.05, r: 0.115, p: 5, rot: 1.35, pal: PALETTES.blushCream, rev: 7.35, dots: 82 }
        ];

        for (let b = 0; b < blooms.length; b++) {
            const fl = blooms[b];
            const stemBaseX = fl.x * 0.12;
            const ctrlX = fl.x * 0.42 + (b % 2 === 0 ? -0.03 : 0.03);
            const ctrlY = 0.16 + fl.y * 0.25;

            sampleBezierStem(
                [stemBaseX, waistY],
                [ctrlX, ctrlY],
                [fl.x * 0.92, fl.y + fl.r * 0.55],
                Math.round(18 * density),
                2.55 + (b % 4) * 0.22,
                1.05,
                b % 2 === 0
            );

            sampleFlower(
                fl.x,
                fl.y,
                fl.r,
                fl.p,
                fl.rot,
                fl.pal,
                fl.rev,
                Math.round(fl.dots * density)
            );
        }

        // 3. Hojas verdes luminosas enmarcando el ramo y entre flores
        const leaves = [
            // Base del ramo (izquierda y derecha)
            { x: -0.05, y: 0.31, len: 0.27, wid: 0.088, ang: -2.42, rev: 3.45, dots: 42 },
            { x: 0.05, y: 0.31, len: 0.27, wid: 0.088, ang: -0.72, rev: 3.55, dots: 42 },
            { x: -0.07, y: 0.24, len: 0.31, wid: 0.095, ang: -2.72, rev: 3.7, dots: 48 },
            { x: 0.07, y: 0.24, len: 0.31, wid: 0.095, ang: -0.42, rev: 3.8, dots: 48 },
            // Hojas laterales medias
            { x: -0.22, y: 0.16, len: 0.26, wid: 0.085, ang: -2.88, rev: 3.95, dots: 42 },
            { x: 0.22, y: 0.16, len: 0.26, wid: 0.085, ang: -0.26, rev: 4.02, dots: 42 },
            { x: -0.34, y: -0.02, len: 0.22, wid: 0.075, ang: -2.65, rev: 4.15, dots: 36 },
            { x: 0.34, y: -0.02, len: 0.22, wid: 0.075, ang: -0.49, rev: 4.2, dots: 36 },
            // Hojas altas de contorno
            { x: -0.29, y: -0.28, len: 0.23, wid: 0.072, ang: -2.35, rev: 4.3, dots: 36 },
            { x: 0.29, y: -0.28, len: 0.23, wid: 0.072, ang: -0.79, rev: 4.35, dots: 36 },
            { x: -0.14, y: -0.48, len: 0.2, wid: 0.065, ang: -2.05, rev: 4.45, dots: 32 },
            { x: 0.14, y: -0.48, len: 0.2, wid: 0.065, ang: -1.09, rev: 4.5, dots: 32 },
            // Hojas interiores sutiles
            { x: -0.1, y: 0.15, len: 0.19, wid: 0.068, ang: -1.9, rev: 4.1, dots: 30 },
            { x: 0.1, y: 0.15, len: 0.19, wid: 0.068, ang: -1.24, rev: 4.15, dots: 30 }
        ];

        for (let l = 0; l < leaves.length; l++) {
            const lf = leaves[l];
            sampleLeaf(lf.x, lf.y, lf.len, lf.wid, lf.ang, lf.rev, Math.round(lf.dots * density));
        }

        // 4. Ramilletes delicados de flores blancas / rosadas pequeñas (gypsophila)
        const microClusters = [
            [-0.12, -0.36], [0.11, -0.35], [-0.28, -0.28], [0.27, -0.27],
            [-0.14, -0.14], [0.13, -0.13], [-0.41, -0.06], [0.40, -0.07],
            [-0.10, 0.01], [0.09, 0.01], [-0.23, 0.16], [0.22, 0.15],
            [-0.01, -0.66], [0.01, 0.22]
        ];
        for (let c = 0; c < microClusters.length; c++) {
            sampleBabysBreathCluster(
                microClusters[c][0],
                microClusters[c][1],
                0.085,
                Math.round(16 * density),
                6.8 + (c % 5) * 0.28
            );
        }

        // 5. Partículas ambientales / columnas de código digital descendentes + luciérnagas finales
        const ambientTotal = isMobile ? 165 : 270;
        const columnCount = isMobile ? 18 : 28;
        for (let i = 0; i < ambientTotal; i++) {
            const isRain = i < Math.round(ambientTotal * 0.62);
            const lane = i % columnCount;
            const laneNormX = (lane + 0.5) / columnCount;
            const colorChoices = isRain
                ? ["greenBright", "greenDeep", "greenLime", "gold"]
                : ["greenBright", "gold", "pinkSoft", "white"];
            const colorKey = colorChoices[i % colorChoices.length];

            ambientParticles.push({
                isRain,
                keepFloatingAtEnd: i % 2 === 0,
                xNorm: isRain ? laneNormX + (Math.random() - 0.5) * 0.014 : Math.random(),
                yNorm: isRain ? Math.random() * 1.15 - 0.15 : Math.random(),
                vy: isRain ? 0.09 + Math.random() * 0.17 : -(0.015 + Math.random() * 0.03),
                vx: isRain ? 0 : (Math.random() - 0.5) * 0.025,
                size: isRain ? 1.1 + Math.random() * 1.25 : 0.9 + Math.random() * 1.5,
                alpha: 0.32 + Math.random() * 0.58,
                colorKey,
                phase: Math.random() * Math.PI * 2,
                tailDots: isRain && i % 3 === 0 ? 3 : 0
            });
        }

        // 6. Puntos de destello estelar sutiles alrededor del ramo
        const glintCount = isMobile ? 16 : 26;
        for (let g = 0; g < glintCount; g++) {
            const angle = (g / glintCount) * Math.PI * 2 + Math.random() * 0.25;
            const dist = 0.42 + Math.random() * 0.34;
            sparklePoints.push({
                nx: Math.cos(angle) * dist * 0.95,
                ny: -0.08 + Math.sin(angle) * dist * 0.95,
                phase: Math.random() * Math.PI * 2,
                speed: 1.8 + Math.random() * 2.2,
                size: 4 + Math.random() * 5,
                colorKey: g % 3 === 0 ? "white" : g % 2 === 0 ? "pinkSoft" : "gold"
            });
        }
    }

    function updatePixelTargets() {
        const cx = sceneW * 0.5;
        const cy = sceneH * 0.51;
        const radius = window.innerWidth <= 768
            ? Math.min(sceneW * 0.48, sceneH * 0.34)
            : Math.min(sceneW * 0.42, sceneH * 0.43);

        for (let i = 0; i < structuralParticles.length; i++) {
            const p = structuralParticles[i];
            p.tx = cx + p.nx * radius;
            p.ty = cy + p.ny * radius;
        }
    }

    function syncBouquetCanvas() {
        const rect = bouquetScene.getBoundingClientRect();
        sceneW = Math.max(1, Math.round(rect.width || window.innerWidth));
        sceneH = Math.max(1, Math.round(rect.height || window.innerHeight));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (canvas.width !== Math.round(sceneW * dpr) || canvas.height !== Math.round(sceneH * dpr)) {
            canvas.width = Math.round(sceneW * dpr);
            canvas.height = Math.round(sceneH * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        updatePixelTargets();
    }

    function drawFloralAuraGlow(cx, cy, radius, intensity) {
        if (intensity <= 0.01) return;
        const glowRadius = radius * 0.92;
        const grad = ctx.createRadialGradient(cx, cy - radius * 0.14, radius * 0.08, cx, cy - radius * 0.1, glowRadius);
        grad.addColorStop(0, `rgba(255, 178, 214, ${(0.24 * intensity).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(255, 96, 162, ${(0.11 * intensity).toFixed(3)})`);
        grad.addColorStop(0.75, `rgba(68, 224, 128, ${(0.05 * intensity).toFixed(3)})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy - radius * 0.1, glowRadius, 0, Math.PI * 2);
        ctx.fill();
    }

    function updateStageDataset(elapsedSec) {
        let stage = "stage-1-particles";
        if (elapsedSec >= BOUQUET_HOLD_END) {
            stage = fadeTriggered ? "completed" : "fading-out";
        } else if (elapsedSec >= BOUQUET_STAGE_3_END) {
            stage = "stage-4-stabilized";
        } else if (elapsedSec >= BOUQUET_STAGE_2_END) {
            stage = "stage-3-flowers";
        } else if (elapsedSec >= BOUQUET_STAGE_1_END) {
            stage = "stage-2-stems-leaves";
        }
        if (bouquetScene.dataset.bouquetStage !== stage) {
            bouquetScene.dataset.bouquetStage = stage;
        }
    }

    function renderBouquetFrame(now) {
        if (!bouquetScene.classList.contains("is-active")) {
            rafId = null;
            return;
        }

        const elapsedSec = (now - animStartMs) / 1000;
        updateStageDataset(elapsedSec);

        // Fondo completamente negro
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, sceneW, sceneH);

        const cx = sceneW * 0.5;
        const cy = sceneH * 0.51;
        const radius = window.innerWidth <= 768
            ? Math.min(sceneW * 0.48, sceneH * 0.34)
            : Math.min(sceneW * 0.42, sceneH * 0.43);

        ctx.globalCompositeOperation = "lighter";

        // Resplandor suave alrededor de las flores conforme nacen y se estabilizan
        const flowerGlowProgress = clamp01((elapsedSec - 5.4) / 4.2);
        drawFloralAuraGlow(cx, cy, radius, easeOutCubic(flowerGlowProgress));

        // 1. Lluvia digital verde/amarilla & partículas flotantes alrededor
        const rainFadeFactor = elapsedSec < 7.5 ? 1 : Math.max(0.24, 1 - (elapsedSec - 7.5) / 5.5);
        for (let i = 0; i < ambientParticles.length; i++) {
            const a = ambientParticles[i];
            if (!a.isRain && elapsedSec < 0.8) continue;
            if (a.isRain && !a.keepFloatingAtEnd && elapsedSec > 9.8) continue;

            const ageY = (a.yNorm + a.vy * elapsedSec) % 1.15;
            const py = (ageY < 0 ? ageY + 1.15 : ageY) * sceneH - sceneH * 0.07;
            const px = (a.xNorm + a.vx * elapsedSec + Math.sin(elapsedSec * 0.9 + a.phase) * 0.012) * sceneW;

            const twinkle = 0.55 + 0.45 * Math.sin(elapsedSec * 2.6 + a.phase);
            const introAlpha = clamp01(elapsedSec / 1.1);
            const alpha = a.alpha * twinkle * introAlpha * (a.isRain ? rainFadeFactor : 0.85);
            if (alpha <= 0.02) continue;

            const sprite = sprites[a.colorKey];
            const drawSize = a.size * 5.2;
            ctx.globalAlpha = alpha;
            ctx.drawImage(sprite, px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);

            // Pequeña estela vertical tipo columna digital para las partículas descendentes
            for (let t = 1; t <= a.tailDots; t++) {
                const tailAlpha = alpha * (1 - t / (a.tailDots + 1)) * 0.55;
                if (tailAlpha <= 0.02) continue;
                const tailSize = drawSize * (1 - t * 0.14);
                ctx.globalAlpha = tailAlpha;
                ctx.drawImage(sprite, px - tailSize * 0.5, py - t * 11 - tailSize * 0.5, tailSize, tailSize);
            }
        }

        // 2. Partículas estructurales del ramo (etapas 1 -> 2 -> 3 -> 4)
        const stabilized = elapsedSec >= BOUQUET_STAGE_3_END;
        for (let i = 0; i < structuralParticles.length; i++) {
            const p = structuralParticles[i];

            // Aparición inicial por etapa:
            // Verdes visibles gradualmente desde 0..2.2s; flores desde ~4.4s en adelante
            const entryTime = p.stageGroup < 2 ? (p.revealStart - 2.0) * 0.42 : Math.max(4.1, p.revealStart - 1.55);
            if (elapsedSec < entryTime) continue;

            const fadeInAlpha = clamp01((elapsedSec - entryTime) / 0.65);
            const gatherProgress = clamp01((elapsedSec - p.revealStart) / p.revealDur);
            const eased = easeInOutCubic(gatherProgress);

            // Trayectoria digital descendente continua sin acumularse en línea inferior
            const rawFallY = p.seedY + elapsedSec * p.fallSpeed;
            const wrappedY = ((rawFallY + 1.05) % 2.1) - 1.05;
            const driftX = cx + (p.seedX * radius * 1.45) + Math.sin(elapsedSec * 1.7 + p.twinklePhase) * 14 * (1 - eased);
            const driftY = cy + wrappedY * radius * 0.92;

            // Ligero arco espiral durante la convergencia hacia su coordenada exacta
            const arcOffset = Math.sin(eased * Math.PI) * radius * p.swirlDir;
            const px = driftX + (p.tx - driftX) * eased + arcOffset;
            const py = driftY + (p.ty - driftY) * eased;

            const pulse = 0.74 + 0.26 * Math.sin(elapsedSec * p.twinkleFreq + p.twinklePhase);
            const defBoost = stabilized && p.isRim ? 1.12 : 1.0;
            const sprite = sprites[p.colorKey];
            const haloFactor = p.stageGroup === 2 ? 3.2 : 3.9;
            const spriteDim = p.size * (stabilized && p.isRim ? haloFactor + 0.35 : haloFactor);

            ctx.globalAlpha = Math.min(1, fadeInAlpha * p.brightness * pulse * defBoost);
            ctx.drawImage(sprite, px - spriteDim * 0.5, py - spriteDim * 0.5, spriteDim, spriteDim);

            // Centro LED nítido para definición tipo píxel luminoso
            if (eased > 0.75) {
                ctx.globalAlpha = Math.min(1, fadeInAlpha * p.brightness * (eased - 0.5) * 1.7);
                ctx.fillStyle = PALETTE[p.colorKey].hex;
                const coreSize = p.size * 0.95;
                ctx.fillRect(px - coreSize * 0.5, py - coreSize * 0.5, coreSize, coreSize);
            }
        }

        // 3. Pequeños destellos estelares alrededor del ramo cuando toma forma
        if (elapsedSec > 5.0) {
            const glintMaster = clamp01((elapsedSec - 5.0) / 2.2);
            for (let g = 0; g < sparklePoints.length; g++) {
                const sp = sparklePoints[g];
                const wave = Math.max(0, Math.sin(elapsedSec * sp.speed + sp.phase));
                const ga = glintMaster * wave * wave * 0.82;
                if (ga <= 0.04) continue;

                const sx = cx + sp.nx * radius;
                const sy = cy + sp.ny * radius;
                const arm = sp.size * (0.65 + wave * 0.55);

                ctx.globalAlpha = ga;
                ctx.strokeStyle = PALETTE[sp.colorKey].hex;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(sx - arm, sy);
                ctx.lineTo(sx + arm, sy);
                ctx.moveTo(sx, sy - arm);
                ctx.lineTo(sx, sy + arm);
                ctx.stroke();
            }
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";

        // Cierre elegante después de mantener el ramo completamente formado
        if (elapsedSec >= BOUQUET_HOLD_END && !fadeTriggered) {
            fadeTriggered = true;
            bouquetScene.classList.add("is-exiting");
            setTimeout(() => {
                bouquetScene.dataset.bouquetStage = "completed";
                bouquetScene.classList.remove("is-exiting");
                bouquetScene.classList.add("is-completed");
                if (rafId !== null) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
                bouquetScene.dispatchEvent(new CustomEvent("birthday:bouquetTransitionEnded", { bubbles: true }));
            }, BOUQUET_FADE_MS);
        }

        rafId = requestAnimationFrame(renderBouquetFrame);
    }

    function beginBouquetTransition() {
        if (sequenceStarted) return;
        sequenceStarted = true;
        gojoContinueBtn.disabled = true;

        buildGlowSprites();
        generateBouquetBlueprint();

        // Si la carta estuviera abierta, cerrarla suavemente junto con la escena de Gojo
        if (gojoLetterModal && gojoLetterModal.classList.contains("is-open")) {
            gojoLetterModal.classList.remove("is-open");
            gojoScene.dataset.letterOpen = "false";
        }

        // Activar capa negra detrás/encima con transición suave
        bouquetScene.classList.add("is-active");
        bouquetScene.setAttribute("aria-hidden", "false");
        bouquetScene.dataset.bouquetStage = "exiting-gojo";
        syncBouquetCanvas();

        fadeOutGojoAudio(1080);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                gojoScene.classList.add("is-exiting-to-bouquet");
                if (transitionStage) {
                    transitionStage.classList.add("is-exiting-to-bouquet");
                }
                bouquetScene.classList.add("is-visible");
            });
        });

        // Al terminar el desvanecimiento de Gojo -> pausa en negro -> arranque del ramo digital
        setTimeout(() => {
            gojoScene.classList.remove("is-active", "is-revealed", "is-exiting-to-bouquet");
            gojoScene.setAttribute("aria-hidden", "true");
            if (transitionVideo && !transitionVideo.paused) {
                try {
                    transitionVideo.pause();
                } catch (_err) {
                    /* noop */
                }
            }
            if (transitionStage) {
                transitionStage.classList.remove("is-foreground", "is-video-visible", "is-exiting-to-bouquet");
                transitionStage.setAttribute("aria-hidden", "true");
                transitionStage.style.display = "none";
            }
            if (gojoAudio && !gojoAudio.paused) {
                try {
                    gojoAudio.pause();
                } catch (_err) {
                    /* noop */
                }
            }
            bouquetScene.dataset.bouquetStage = "black-pause";

            setTimeout(() => {
                animStartMs = performance.now();
                bouquetScene.dataset.bouquetStage = "stage-1-particles";
                rafId = requestAnimationFrame(renderBouquetFrame);
            }, BLACK_PAUSE_MS);
        }, EXIT_GOJO_MS);
    }

    gojoContinueBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (gojoContinueBtn.disabled || sequenceStarted) return;
        beginBouquetTransition();
    });

    window.addEventListener("resize", () => {
        if (bouquetScene.classList.contains("is-active")) {
            syncBouquetCanvas();
        }
    });
})();

/* ===== ESCENA 9: PÁGINA FINAL — TABLERO DE RECUERDOS SCRAPBOOK ===== */
(function initScrapbookBoardScene() {
    const bouquetScene = document.getElementById("bouquet-transition-scene");
    const scrapbookScene = document.getElementById("scrapbook-scene");
    const mainImg = document.getElementById("scrapbook-main-img");
    const notePreviewEl = document.getElementById("scrapbook-note-preview");
    const noteFullEl = document.getElementById("scrapbook-note-full");
    const modal = document.getElementById("scrapbook-modal");
    const modalBackdrop = document.getElementById("scrapbook-modal-backdrop");
    const modalImg = document.getElementById("scrapbook-modal-img");
    const modalPlaceholder = document.getElementById("scrapbook-modal-placeholder");
    const modalTitle = document.getElementById("scrapbook-modal-title");
    const modalText = document.getElementById("scrapbook-modal-text");
    const modalCloseBtn = document.getElementById("scrapbook-modal-close");
    const scrapbookAudio = document.getElementById("scrapbook-scene-audio");
    const musicToggleBtn = document.getElementById("scrapbook-music-toggle");
    const musicStateText = document.getElementById("scrapbook-music-state-text");
    const musicStateShort = document.getElementById("scrapbook-music-state-short");
    const priorAudios = [
        document.getElementById("gaara-scene-audio"),
        document.getElementById("haikyuu-scene-audio"),
        document.getElementById("gojo-scene-audio")
    ];

    if (!scrapbookScene || !modal || !modalCloseBtn) {
        return;
    }

    const items = Array.from(scrapbookScene.querySelectorAll(".scrapbook-item"));
    const MODAL_CLOSE_MS = 300;
    const SCENE_FADE_MS = 1250;
    const FRAGMENT_START_SEC = 50;
    const FRAGMENT_END_SEC = 77;
    const FADE_IN_DURATION_SEC = 1.4;
    const FADE_OUT_DURATION_SEC = 2.0;
    const TARGET_VOLUME = 0.44;

    let sceneEntered = false;
    let mainPreloaded = false;
    let modalOpen = false;
    let modalAnimating = false;
    let lastTriggerEl = null;
    let musicEnabled = true;
    let audioPrimed = false;
    let hasPlayedFragmentOnce = false;
    let fragmentCompleted = false;
    let fadeInOriginSec = FRAGMENT_START_SEC;
    let envelopeTimer = null;

    function clamp01(val) {
        return val < 0 ? 0 : val > 1 ? 1 : val;
    }

    function stopEnvelopeMonitor() {
        if (envelopeTimer !== null) {
            clearInterval(envelopeTimer);
            envelopeTimer = null;
        }
    }

    function syncMusicUi() {
        const isPlaying = Boolean(
            musicEnabled &&
            sceneEntered &&
            scrapbookAudio &&
            !scrapbookAudio.paused
        );
        const stateLabel = fragmentCompleted && !musicEnabled
            ? "ended"
            : !musicEnabled
                ? "off"
                : !sceneEntered
                    ? "standby"
                    : isPlaying
                        ? "playing"
                        : "paused";

        scrapbookScene.dataset.musicEnabled = musicEnabled ? "true" : "false";
        scrapbookScene.dataset.musicState = stateLabel;

        if (scrapbookAudio) {
            scrapbookScene.dataset.musicPaused = String(scrapbookAudio.paused);
            scrapbookScene.dataset.musicTime = String(Math.round((scrapbookAudio.currentTime || 0) * 10) / 10);
        }
        if (musicStateText) {
            musicStateText.textContent = musicEnabled ? "ON" : "OFF";
        }
        if (musicStateShort) {
            musicStateShort.textContent = musicEnabled ? "ON" : "OFF";
        }
        if (musicToggleBtn) {
            musicToggleBtn.setAttribute("aria-pressed", musicEnabled ? "true" : "false");
            musicToggleBtn.classList.toggle("is-on", musicEnabled);
            musicToggleBtn.classList.toggle("is-off", !musicEnabled);
            musicToggleBtn.classList.toggle("is-playing", isPlaying);
        }
    }

    function stopScrapbookMusicImmediately(markCompleted) {
        stopEnvelopeMonitor();
        if (scrapbookAudio) {
            try {
                scrapbookAudio.volume = 0;
                if (!scrapbookAudio.paused) {
                    scrapbookAudio.pause();
                }
            } catch (_err) {
                /* noop */
            }
        }
        if (markCompleted) {
            fragmentCompleted = true;
            musicEnabled = false;
        }
        scrapbookScene.dataset.musicVolume = "0";
        syncMusicUi();
    }

    function updateFragmentEnvelope() {
        if (!scrapbookAudio || scrapbookAudio.paused || !musicEnabled || !sceneEntered) {
            stopEnvelopeMonitor();
            syncMusicUi();
            return;
        }

        const t = Number(scrapbookAudio.currentTime) || 0;
        if (t < FRAGMENT_START_SEC - 0.5) {
            try {
                scrapbookAudio.currentTime = FRAGMENT_START_SEC;
            } catch (_err) {
                /* noop */
            }
            return;
        }

        if (t >= FRAGMENT_END_SEC) {
            stopScrapbookMusicImmediately(true);
            return;
        }

        const fadeIn = clamp01((t - fadeInOriginSec) / FADE_IN_DURATION_SEC);
        const fadeOut = clamp01((FRAGMENT_END_SEC - t) / FADE_OUT_DURATION_SEC);
        const gain = Math.min(fadeIn, fadeOut);
        const vol = TARGET_VOLUME * gain;
        try {
            scrapbookAudio.volume = vol;
        } catch (_err) {
            /* noop */
        }
        scrapbookScene.dataset.musicTime = String(Math.round(t * 10) / 10);
        scrapbookScene.dataset.musicVolume = String(Math.round(vol * 100) / 100);
    }

    function startEnvelopeMonitor() {
        stopEnvelopeMonitor();
        updateFragmentEnvelope();
        envelopeTimer = setInterval(updateFragmentEnvelope, 50);
    }

    function primeScrapbookMusicInGesture() {
        if (!scrapbookAudio || audioPrimed || sceneEntered) return;
        audioPrimed = true;
        try {
            scrapbookAudio.muted = true;
            scrapbookAudio.volume = 0;
            const p = scrapbookAudio.play();
            if (p && typeof p.then === "function") {
                p.then(() => {
                    if (!sceneEntered) {
                        scrapbookAudio.pause();
                        if (scrapbookAudio.readyState >= 1) {
                            scrapbookAudio.currentTime = FRAGMENT_START_SEC;
                        }
                    }
                    scrapbookAudio.muted = false;
                    scrapbookAudio.volume = 0;
                    syncMusicUi();
                }).catch(() => {
                    scrapbookAudio.muted = false;
                    scrapbookAudio.volume = 0;
                    syncMusicUi();
                });
            }
        } catch (_err) {
            scrapbookAudio.muted = false;
        }
    }

    function startScrapbookFragment(fromStart) {
        for (let i = 0; i < priorAudios.length; i++) {
            const a = priorAudios[i];
            if (a && !a.paused) {
                try {
                    a.pause();
                } catch (_err) {
                    /* noop */
                }
            }
        }

        if (!scrapbookAudio || !musicEnabled || !sceneEntered) {
            syncMusicUi();
            return;
        }
        if (!scrapbookAudio.paused) {
            syncMusicUi();
            return;
        }

        const shouldRestart = fromStart || !hasPlayedFragmentOnce || fragmentCompleted;
        const resumeAt = Number(scrapbookAudio.currentTime) || FRAGMENT_START_SEC;
        const targetTime = shouldRestart
            ? FRAGMENT_START_SEC
            : Math.max(FRAGMENT_START_SEC, Math.min(FRAGMENT_END_SEC - 0.35, resumeAt));

        const launchPlayback = () => {
            if (!musicEnabled || !sceneEntered || !scrapbookAudio.paused) {
                syncMusicUi();
                return;
            }
            try {
                if (Math.abs((scrapbookAudio.currentTime || 0) - targetTime) > 0.25) {
                    scrapbookAudio.currentTime = targetTime;
                }
            } catch (_err) {
                /* noop */
            }
            fadeInOriginSec = targetTime;
            fragmentCompleted = false;
            hasPlayedFragmentOnce = true;
            scrapbookAudio.muted = false;
            scrapbookAudio.volume = 0;

            try {
                const p = scrapbookAudio.play();
                if (p && typeof p.then === "function") {
                    p.then(() => {
                        if (!musicEnabled || !sceneEntered) {
                            stopScrapbookMusicImmediately(false);
                            return;
                        }
                        startEnvelopeMonitor();
                        syncMusicUi();
                    }).catch(() => {
                        syncMusicUi();
                    });
                } else {
                    startEnvelopeMonitor();
                    syncMusicUi();
                }
            } catch (_err) {
                syncMusicUi();
            }
        };

        if (scrapbookAudio.readyState >= 1) {
            launchPlayback();
        } else {
            scrapbookAudio.addEventListener("loadedmetadata", launchPlayback, { once: true });
            try {
                scrapbookAudio.load();
            } catch (_err) {
                /* noop */
            }
        }
    }

    if (scrapbookAudio) {
        scrapbookAudio.addEventListener("canplay", () => {
            scrapbookScene.dataset.scrapbookAudioStatus = "ready";
        });
        scrapbookAudio.addEventListener("error", () => {
            scrapbookScene.dataset.scrapbookAudioStatus = "error";
        });
        scrapbookAudio.addEventListener("play", () => {
            if (!sceneEntered) {
                scrapbookAudio.pause();
                return;
            }
            syncMusicUi();
        });
        scrapbookAudio.addEventListener("pause", () => {
            stopEnvelopeMonitor();
            syncMusicUi();
        });
    }

    if (musicToggleBtn) {
        musicToggleBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            musicEnabled = !musicEnabled;
            if (!musicEnabled) {
                stopScrapbookMusicImmediately(false);
            } else if (sceneEntered) {
                startScrapbookFragment(fragmentCompleted || !hasPlayedFragmentOnce);
            } else {
                syncMusicUi();
            }
        });
    }

    syncMusicUi();

    function preloadMainScrapbookPhoto() {
        if (mainPreloaded || !mainImg) return;
        mainPreloaded = true;
        const sources = [
            mainImg.getAttribute("src") || "images/scrapbook/birthday_group_main.jpg",
            "images/scrapbook/memory_1.jpg",
            "images/scrapbook/memory_2.jpg",
            "images/scrapbook/memory_3.jpg",
            "images/scrapbook/memory_4.jpg",
            "images/scrapbook/memory_5.jpg"
        ];
        for (let i = 0; i < sources.length; i++) {
            const loader = new Image();
            loader.decoding = "async";
            loader.src = sources[i];
        }
    }

    function syncPolaroidMediaSlots() {
        for (let i = 0; i < items.length; i++) {
            const btn = items[i];
            if (!btn.classList.contains("scrapbook-polaroid")) continue;
            const imgEl = btn.querySelector(".scrapbook-polaroid-img");
            const placeholderEl = btn.querySelector(".scrapbook-polaroid-placeholder");
            if (!imgEl || !placeholderEl) continue;

            const src = (btn.dataset.memorySrc || imgEl.getAttribute("src") || "").trim();
            if (src) {
                if (imgEl.getAttribute("src") !== src) {
                    imgEl.setAttribute("src", src);
                }
                imgEl.hidden = false;
                placeholderEl.hidden = true;
            } else {
                imgEl.hidden = true;
                placeholderEl.hidden = false;
            }
        }
    }

    function enterScrapbookScene() {
        if (sceneEntered) return;
        sceneEntered = true;
        preloadMainScrapbookPhoto();
        syncPolaroidMediaSlots();

        scrapbookScene.classList.add("is-active", "is-entering", "is-settling");
        scrapbookScene.setAttribute("aria-hidden", "false");
        scrapbookScene.dataset.scrapbookStage = "entering";
        startScrapbookFragment(true);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                scrapbookScene.classList.add("is-revealed");
                scrapbookScene.classList.remove("is-entering");
            });
        });

        setTimeout(() => {
            scrapbookScene.classList.remove("is-settling");
            if (bouquetScene) {
                bouquetScene.classList.remove("is-active", "is-visible", "is-completed");
                bouquetScene.setAttribute("aria-hidden", "true");
                bouquetScene.style.display = "none";
            }
            scrapbookScene.dataset.scrapbookStage = "active";
            scrapbookScene.dispatchEvent(new CustomEvent("scrapbook:sceneEntered", { bubbles: true }));
        }, SCENE_FADE_MS);
    }

    function renderParagraphsSafely(container, rawText) {
        container.textContent = "";
        const blocks = String(rawText || "")
            .split(/\n{2,}/)
            .map((part) => part.trim())
            .filter(Boolean);

        if (blocks.length === 0) {
            return;
        }
        for (let i = 0; i < blocks.length; i++) {
            const p = document.createElement("p");
            p.textContent = blocks[i];
            container.appendChild(p);
        }
    }

    function openScrapbookModal(triggerEl) {
        if (!triggerEl || modalOpen || modalAnimating || !sceneEntered) return;
        modalAnimating = true;
        modalOpen = true;
        lastTriggerEl = triggerEl;

        const type = triggerEl.dataset.memoryType || "polaroid";
        const title = triggerEl.dataset.memoryTitle || "Recuerdo";
        const src = (triggerEl.dataset.memorySrc || "").trim();
        let message = triggerEl.dataset.memoryMessage || "";

        if (type === "note") {
            if (noteFullEl) {
                const paragraphs = Array.from(noteFullEl.querySelectorAll("p"))
                    .map((p) => p.textContent.trim())
                    .filter(Boolean);
                message = paragraphs.join("\n\n");
            } else {
                const liveNote = triggerEl.dataset.noteFull || (notePreviewEl ? notePreviewEl.textContent : "");
                message = liveNote.trim();
            }
        }

        modal.dataset.modalType = type;
        modalTitle.textContent = title;
        renderParagraphsSafely(modalText, message);

        if (modalImg && modalPlaceholder) {
            if (type !== "note" && src) {
                modalImg.setAttribute("src", src);
                modalImg.setAttribute("alt", title);
                modalImg.hidden = false;
                modalPlaceholder.hidden = true;
            } else {
                modalImg.removeAttribute("src");
                modalImg.hidden = true;
                modalPlaceholder.hidden = false;
            }
        }

        scrapbookScene.dataset.modalOpen = "true";
        modal.classList.remove("is-closing");
        modal.classList.add("is-mounted");
        modal.setAttribute("aria-hidden", "false");

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                modal.classList.add("is-open");
            });
        });

        setTimeout(() => {
            modalAnimating = false;
            try {
                modalCloseBtn.focus({ preventScroll: true });
            } catch (_err) {
                /* noop */
            }
        }, 380);
    }

    function closeScrapbookModal() {
        if (!modalOpen || modalAnimating) return;
        modalAnimating = true;
        modalOpen = false;

        scrapbookScene.dataset.modalOpen = "false";
        modal.classList.remove("is-open");
        modal.classList.add("is-closing");

        setTimeout(() => {
            modal.classList.remove("is-mounted", "is-closing");
            modal.setAttribute("aria-hidden", "true");
            modal.dataset.modalType = "";
            modalAnimating = false;
            if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
                try {
                    lastTriggerEl.focus({ preventScroll: true });
                } catch (_err) {
                    /* noop */
                }
            }
        }, MODAL_CLOSE_MS);
    }

    if (bouquetScene) {
        bouquetScene.addEventListener("birthday:bouquetTransitionEnded", enterScrapbookScene);
    }

    const gojoContinueBtn = document.getElementById("gojo-continue-btn");
    if (gojoContinueBtn) {
        gojoContinueBtn.addEventListener("click", () => {
            preloadMainScrapbookPhoto();
            primeScrapbookMusicInGesture();
        }, { once: true });
    }

    if (typeof MutationObserver === "function") {
        const leaveObserver = new MutationObserver(() => {
            if (sceneEntered && (!scrapbookScene.classList.contains("is-active") || scrapbookScene.getAttribute("aria-hidden") === "true")) {
                stopScrapbookMusicImmediately(false);
            }
        });
        leaveObserver.observe(scrapbookScene, { attributes: true, attributeFilter: ["class", "aria-hidden"] });
    }

    window.addEventListener("pagehide", () => {
        stopScrapbookMusicImmediately(false);
    });

    window.addEventListener("beforeunload", () => {
        stopScrapbookMusicImmediately(false);
    });

    for (let i = 0; i < items.length; i++) {
        items[i].addEventListener("click", (event) => {
            event.stopPropagation();
            openScrapbookModal(items[i]);
        });
    }

    modalCloseBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        closeScrapbookModal();
    });

    if (modalBackdrop) {
        modalBackdrop.addEventListener("click", (event) => {
            event.stopPropagation();
            closeScrapbookModal();
        });
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && modalOpen) {
            event.preventDefault();
            closeScrapbookModal();
        }
    });

    syncPolaroidMediaSlots();
})();