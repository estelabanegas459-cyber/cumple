/* ==========================================================
   NZYXB® — CYBER Y2K STREETWEAR INTERACTION & AUDIO ENGINE
   Totalmente aislado del resto de escenas de cumpleaños.
   ========================================================== */

(() => {
    "use strict";

    // Configuración de audio local automático ("Odio — Romeo Santos ft. Drake")
    // Colocar el archivo local en nzyxb/assets/audio/odio.mp3
    const AUDIO_CONFIG = {
        localSrc: "assets/audio/odio.mp3",
        trackTitle: "Odio — Romeo Santos ft. Drake",
        useLocalFile: true,
        targetVolume: 0.24
    };

    const musicBtn = document.getElementById("nzy-music-toggle");
    const musicLabel = document.getElementById("nzy-music-label");
    const localAudioEl = document.getElementById("nzy-local-audio");
    const enterStoreBtn = document.getElementById("nzy-enter-store");
    const entryShutter = document.getElementById("nzy-entry-shutter");
    const filterButtons = Array.from(document.querySelectorAll(".nzy-filter-btn"));
    const productCards = Array.from(document.querySelectorAll(".nzy-card"));
    const quickAddButtons = Array.from(document.querySelectorAll(".nzy-quick-add"));
    const bagCountEl = document.getElementById("nzy-bag-count");
    const toastEl = document.getElementById("nzy-toast");
    const cursorHud = document.getElementById("nzy-cursor-hud");
    const cursorCoords = document.getElementById("nzy-cursor-coords");
    const glitchTargets = Array.from(document.querySelectorAll(".glitch-target"));

    let bagCount = 0;
    let toastTimer = null;
    let isMusicOn = false;

    // ------------------------------------------------------
    // 1. FEEDBACK TOAST & BAG COUNTER
    // ------------------------------------------------------
    function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add("is-visible");
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove("is-visible");
        }, 2200);
    }

    quickAddButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            bagCount += 1;
            if (bagCountEl) {
                bagCountEl.textContent = String(bagCount).padStart(2, "0");
            }
            const sku = btn.dataset.sku || "ITEM";
            showToast(`ADDED ${sku} TO BAG`);
        });
    });

    // ------------------------------------------------------
    // 2. CATALOG FILTERING (NEW DROP)
    // ------------------------------------------------------
    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const filter = btn.dataset.filter || "all";
            filterButtons.forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");

            productCards.forEach((card) => {
                const cat = card.dataset.category || "";
                const show = filter === "all" || cat === filter;
                card.classList.toggle("is-hidden", !show);
            });
        });
    });

    // ------------------------------------------------------
    // 3. SCROLL REVEAL OBSERVERS
    // ------------------------------------------------------
    const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        io.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12 }
        );
        revealEls.forEach((el) => io.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    // ------------------------------------------------------
    // 4. SUBTLE GLITCH PULSE ON TITLES
    // ------------------------------------------------------
    function triggerGlitch(el) {
        el.classList.add("is-glitching");
        setTimeout(() => {
            el.classList.remove("is-glitching");
        }, 180);
    }

    glitchTargets.forEach((target) => {
        target.addEventListener("mouseenter", () => triggerGlitch(target));
    });

    setInterval(() => {
        if (glitchTargets.length === 0) return;
        const pick = glitchTargets[Math.floor(Math.random() * glitchTargets.length)];
        triggerGlitch(pick);
    }, 5200);

    // ------------------------------------------------------
    // 5. CUSTOM CYBER HUD CURSOR
    // ------------------------------------------------------
    if (cursorHud && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        window.addEventListener(
            "mousemove",
            (event) => {
                cursorHud.classList.add("is-active");
                cursorHud.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
                if (cursorCoords) {
                    const x = String(Math.round(event.clientX)).padStart(3, "0");
                    const y = String(Math.round(event.clientY)).padStart(3, "0");
                    cursorCoords.textContent = `X:${x} Y:${y}`;
                    cursorCoords.style.transform = event.clientX > window.innerWidth - 110
                        ? "translate(-100%, 14px)"
                        : "translate(-6px, 14px)";
                }
                const target = event.target;
                const isInteractive =
                    target instanceof Element &&
                    Boolean(target.closest("a, button, .nzy-card"));
                cursorHud.classList.toggle("is-hovering", isInteractive);
            },
            { passive: true }
        );

        document.addEventListener("mouseleave", () => {
            cursorHud.classList.remove("is-active");
        });
    }

    // ------------------------------------------------------
    // 6. AUTOPLAY BACKGROUND MUSIC ENGINE ("Odio — Romeo Santos ft. Drake")
    //    - Intenta reproducir automáticamente al abrir NZYXB (sin esperar a ENTER STORE)
    //    - Si el navegador bloquea autoplay sin gesto, desbloquea en la 1ra interacción global
    //    - Volumen inicial moderado con fade-in suave
    // ------------------------------------------------------
    let audioCtx = null;
    let masterGain = null;
    let synthInterval = null;
    let padOscA = null;
    let padOscB = null;
    let stepIndex = 0;

    let userMuted = false;
    let localAudioMissing = false;
    let volumeRampTimer = null;
    let unlockBound = false;

    function updateMusicUI(playing) {
        isMusicOn = playing;
        document.body.dataset.audioState = playing ? "playing" : (userMuted ? "muted" : "standby");
        if (musicBtn) {
            musicBtn.classList.toggle("is-playing", playing);
            musicBtn.setAttribute("aria-pressed", String(playing));
        }
        if (musicLabel) {
            musicLabel.textContent = playing ? "MUSIC ON" : "MUSIC OFF";
        }
    }

    function rampLocalAudioVolume(targetVol) {
        if (!localAudioEl) return;
        if (volumeRampTimer) {
            clearInterval(volumeRampTimer);
            volumeRampTimer = null;
        }
        let current = 0.02;
        localAudioEl.volume = current;
        volumeRampTimer = setInterval(() => {
            if (!localAudioEl || localAudioEl.paused || !isMusicOn) {
                clearInterval(volumeRampTimer);
                volumeRampTimer = null;
                return;
            }
            current = Math.min(targetVol, current + 0.025);
            localAudioEl.volume = Number(current.toFixed(3));
            if (current >= targetVol) {
                clearInterval(volumeRampTimer);
                volumeRampTimer = null;
            }
        }, 90);
    }

    function startSynthAtmosphere() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return false;

        if (!audioCtx) {
            audioCtx = new AudioContextClass();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = 0.0001;
            masterGain.connect(audioCtx.destination);
        }

        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }

        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(AUDIO_CONFIG.targetVolume, now, 0.45);

        if (!padOscA) {
            const padFilter = audioCtx.createBiquadFilter();
            padFilter.type = "lowpass";
            padFilter.frequency.value = 340;
            padFilter.Q.value = 2.4;

            const padGain = audioCtx.createGain();
            padGain.gain.value = 0.22;

            padOscA = audioCtx.createOscillator();
            padOscA.type = "sawtooth";
            padOscA.frequency.value = 55;

            padOscB = audioCtx.createOscillator();
            padOscB.type = "triangle";
            padOscB.frequency.value = 82.41;

            padOscA.connect(padFilter);
            padOscB.connect(padFilter);
            padFilter.connect(padGain);
            padGain.connect(masterGain);

            padOscA.start();
            padOscB.start();
        }

        if (!synthInterval) {
            const bassNotes = [55, 55, 65.41, 55, 49, 55, 73.42, 61.74];
            synthInterval = setInterval(() => {
                if (!audioCtx || !masterGain || !isMusicOn) return;
                const t = audioCtx.currentTime;

                const osc = audioCtx.createOscillator();
                const filt = audioCtx.createBiquadFilter();
                const g = audioCtx.createGain();

                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(bassNotes[stepIndex % bassNotes.length], t);

                filt.type = "lowpass";
                filt.frequency.setValueAtTime(420, t);
                filt.frequency.exponentialRampToValueAtTime(110, t + 0.22);

                g.gain.setValueAtTime(0.001, t);
                g.gain.linearRampToValueAtTime(0.18, t + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

                osc.connect(filt);
                filt.connect(g);
                g.connect(masterGain);

                osc.start(t);
                osc.stop(t + 0.27);

                if (stepIndex % 2 === 1) {
                    const hat = audioCtx.createOscillator();
                    const hg = audioCtx.createGain();
                    hat.type = "square";
                    hat.frequency.setValueAtTime(2800 + (stepIndex % 3) * 420, t);
                    hg.gain.setValueAtTime(0.015, t);
                    hg.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
                    hat.connect(hg);
                    hg.connect(masterGain);
                    hat.start(t);
                    hat.stop(t + 0.05);
                }

                stepIndex += 1;
            }, 254);
        }

        return true;
    }

    function stopAudio(byUser = false) {
        if (byUser) userMuted = true;
        if (volumeRampTimer) {
            clearInterval(volumeRampTimer);
            volumeRampTimer = null;
        }
        if (localAudioEl && !localAudioEl.paused) {
            localAudioEl.pause();
        }
        if (audioCtx && masterGain) {
            const now = audioCtx.currentTime;
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
        }
        updateMusicUI(false);
    }

    function startPlayback(fromUserGesture = false) {
        if (userMuted && !fromUserGesture) return;

        if (AUDIO_CONFIG.useLocalFile && localAudioEl && !localAudioMissing) {
            if (!localAudioEl.getAttribute("src")) {
                localAudioEl.src = AUDIO_CONFIG.localSrc;
            }
            localAudioEl.volume = 0.02;
            const playPromise = localAudioEl.play();
            if (playPromise && typeof playPromise.then === "function") {
                playPromise
                    .then(() => {
                        updateMusicUI(true);
                        rampLocalAudioVolume(AUDIO_CONFIG.targetVolume);
                    })
                    .catch(() => {
                        if (localAudioMissing && fromUserGesture && startSynthAtmosphere()) {
                            updateMusicUI(true);
                            return;
                        }
                        // Bloqueado por política del navegador al cargar -> esperar 1ra interacción global
                        bindFirstInteractionUnlock();
                    });
            }
            return;
        }

        // Respaldo mientras se agrega nzyxb/assets/audio/odio.mp3
        if (fromUserGesture && startSynthAtmosphere()) {
            updateMusicUI(true);
        } else {
            bindFirstInteractionUnlock();
        }
    }

    function onFirstGlobalGesture(event) {
        if (userMuted || isMusicOn) return;
        const target = event.target;
        if (target instanceof Element && target.closest("#nzy-music-toggle")) {
            return;
        }
        unbindFirstInteractionUnlock();
        startPlayback(true);
    }

    function bindFirstInteractionUnlock() {
        if (unlockBound || userMuted || isMusicOn) return;
        unlockBound = true;
        document.addEventListener("pointerdown", onFirstGlobalGesture, { capture: true });
        document.addEventListener("touchstart", onFirstGlobalGesture, { capture: true, passive: true });
        document.addEventListener("keydown", onFirstGlobalGesture, { capture: true });
    }

    function unbindFirstInteractionUnlock() {
        if (!unlockBound) return;
        unlockBound = false;
        document.removeEventListener("pointerdown", onFirstGlobalGesture, { capture: true });
        document.removeEventListener("touchstart", onFirstGlobalGesture, { capture: true });
        document.removeEventListener("keydown", onFirstGlobalGesture, { capture: true });
    }

    function toggleMusic() {
        if (isMusicOn) {
            unbindFirstInteractionUnlock();
            stopAudio(true);
        } else {
            userMuted = false;
            unbindFirstInteractionUnlock();
            startPlayback(true);
        }
    }

    if (localAudioEl) {
        localAudioEl.addEventListener("error", () => {
            localAudioMissing = true;
            localAudioEl.dataset.missing = "true";
            document.body.dataset.audioFileStatus = "awaiting-local-mp3";
        });
        localAudioEl.addEventListener("canplay", () => {
            localAudioMissing = false;
            delete localAudioEl.dataset.missing;
            document.body.dataset.audioFileStatus = "ready";
        });
    }

    if (musicBtn) {
        musicBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleMusic();
        });
    }

    // Intento automático inmediato al cargar la página (sin esperar a ENTER STORE)
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => startPlayback(false), { once: true });
    } else {
        startPlayback(false);
    }

    // ------------------------------------------------------
    // 7. ENTER STORE — TRANSICIÓN SORPRESA -> MENÚ EXISTENTE DE NARUTO
    // ------------------------------------------------------
    const nextPortal = document.getElementById("nzy-next-experience");
    const narutoAudioEl = document.getElementById("nzy-naruto-audio");
    const surpriseOverlay = document.getElementById("nzy-surprise-overlay");
    const surpriseLine1 = document.getElementById("nzy-surprise-line-1");
    const surpriseLine2 = document.getElementById("nzy-surprise-line-2");
    const surpriseLine3 = document.getElementById("nzy-surprise-line-3");
    let transitioningToStore = false;

    const NARUTO_AUDIO_CONFIG = {
        distantStartVolume: 0.015,
        distantEndVolume: 0.048,
        menuNormalVolume: 0.34
    };

    let narutoVolumeRaf = null;
    let narutoAudioStarted = false;

    window.NZYXB_STORE = {
        brand: "NZYXB®",
        entered: false,
        audioConfig: AUDIO_CONFIG,
        narutoAudioConfig: NARUTO_AUDIO_CONFIG
    };

    if (narutoAudioEl) {
        narutoAudioEl.addEventListener("error", () => {
            document.body.dataset.narutoAudioFileStatus = "error";
        });
        narutoAudioEl.addEventListener("canplay", () => {
            document.body.dataset.narutoAudioFileStatus = "ready";
        });
    }

    function fadeOutMusicOnExit(durationMs = 850) {
        unbindFirstInteractionUnlock();
        if (volumeRampTimer) {
            clearInterval(volumeRampTimer);
            volumeRampTimer = null;
        }
        if (audioCtx && masterGain && isMusicOn) {
            const now = audioCtx.currentTime;
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setTargetAtTime(0.0001, now, 0.2);
        }
        if (localAudioEl && !localAudioEl.paused) {
            const startVol = localAudioEl.volume || AUDIO_CONFIG.targetVolume;
            const steps = Math.max(8, Math.round(durationMs / 40));
            let step = 0;
            const fadeId = setInterval(() => {
                step += 1;
                const nextVol = Math.max(0, startVol * (1 - step / steps));
                localAudioEl.volume = Number(nextVol.toFixed(3));
                if (step >= steps) {
                    clearInterval(fadeId);
                    localAudioEl.pause();
                    updateMusicUI(false);
                }
            }, 40);
        } else {
            updateMusicUI(false);
        }
    }

    function primeNarutoAudioInGesture() {
        if (!narutoAudioEl) return;
        try {
            narutoAudioEl.muted = true;
            narutoAudioEl.volume = 0;
            const playPromise = narutoAudioEl.play();
            if (playPromise && typeof playPromise.then === "function") {
                playPromise
                    .then(() => {
                        if (!narutoAudioStarted) {
                            narutoAudioEl.pause();
                            narutoAudioEl.currentTime = 0;
                            narutoAudioEl.muted = false;
                        }
                    })
                    .catch(() => {
                        narutoAudioEl.muted = false;
                    });
            }
        } catch (_err) {
            narutoAudioEl.muted = false;
        }
    }

    function animateNarutoVolume(toVolume, durationMs, targetState, finalState) {
        if (!narutoAudioEl) return;
        if (narutoVolumeRaf !== null) {
            cancelAnimationFrame(narutoVolumeRaf);
            narutoVolumeRaf = null;
        }
        const fromVolume = narutoAudioEl.volume;
        const startTs = performance.now();
        if (targetState) {
            document.body.dataset.narutoAudioState = targetState;
        }

        const step = (now) => {
            const t = Math.min(1, (now - startTs) / Math.max(1, durationMs));
            const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const nextVol = fromVolume + (toVolume - fromVolume) * eased;
            narutoAudioEl.volume = Number(Math.max(0, Math.min(1, nextVol)).toFixed(4));
            if (t < 1) {
                narutoVolumeRaf = requestAnimationFrame(step);
            } else {
                narutoVolumeRaf = null;
                if (finalState) {
                    document.body.dataset.narutoAudioState = finalState;
                }
            }
        };

        narutoVolumeRaf = requestAnimationFrame(step);
    }

    function startNarutoDistantAudio() {
        if (!narutoAudioEl || narutoAudioStarted) return;
        narutoAudioStarted = true;

        // Garantizar que la canción de NZYXB esté totalmente detenida antes de iniciar Naruto
        if (localAudioEl && !localAudioEl.paused) {
            localAudioEl.pause();
        }

        narutoAudioEl.muted = false;
        narutoAudioEl.volume = NARUTO_AUDIO_CONFIG.distantStartVolume;
        const playPromise = narutoAudioEl.play();
        if (playPromise && typeof playPromise.then === "function") {
            playPromise
                .then(() => {
                    animateNarutoVolume(NARUTO_AUDIO_CONFIG.distantEndVolume, 2800, "distant", "distant");
                })
                .catch(() => {
                    document.body.dataset.narutoAudioState = "blocked";
                });
        } else {
            animateNarutoVolume(NARUTO_AUDIO_CONFIG.distantEndVolume, 2800, "distant", "distant");
        }
    }

    if (enterStoreBtn) {
        enterStoreBtn.addEventListener("click", () => {
            if (transitioningToStore) return;
            transitioningToStore = true;
            enterStoreBtn.disabled = true;
            window.NZYXB_STORE.entered = true;
            document.body.dataset.storePhase = "surprise-transition";

            if (cursorHud) {
                cursorHud.classList.remove("is-active");
            }

            // Desbloquear el audio de Naruto dentro del gesto del usuario manteniendo silencio total
            primeNarutoAudioInGesture();

            // Detener la música de NZYXB antes de entrar en los textos para lograr silencio absoluto
            fadeOutMusicOnExit(680);

            if (surpriseOverlay) {
                surpriseOverlay.setAttribute("aria-hidden", "false");
                surpriseOverlay.classList.add("is-active");
            }

            if (!nextPortal) {
                setTimeout(() => {
                    window.location.href = "../index.html";
                }, 10800);
                return;
            }

            let portalLoaded = false;
            let sequenceFinished = false;
            let revealed = false;
            let narutoAudioStopped = false;

            const stopNarutoAudioForGaara = () => {
                if (narutoAudioStopped) return;
                narutoAudioStopped = true;
                if (narutoVolumeRaf !== null) {
                    cancelAnimationFrame(narutoVolumeRaf);
                    narutoVolumeRaf = null;
                }
                if (!narutoAudioEl) {
                    document.body.dataset.narutoAudioState = "stopped";
                    return;
                }
                const startVol = narutoAudioEl.volume;
                if (narutoAudioEl.paused || startVol <= 0.001) {
                    narutoAudioEl.pause();
                    narutoAudioEl.currentTime = 0;
                    narutoAudioEl.volume = 0;
                    document.body.dataset.narutoAudioState = "stopped";
                    return;
                }
                const startTs = performance.now();
                const durationMs = 420;
                document.body.dataset.narutoAudioState = "stopping";
                const fadeOut = (now) => {
                    const t = Math.min(1, (now - startTs) / durationMs);
                    narutoAudioEl.volume = Number(Math.max(0, startVol * (1 - t)).toFixed(4));
                    if (t < 1) {
                        narutoVolumeRaf = requestAnimationFrame(fadeOut);
                    } else {
                        narutoVolumeRaf = null;
                        narutoAudioEl.pause();
                        narutoAudioEl.currentTime = 0;
                        narutoAudioEl.volume = 0;
                        document.body.dataset.narutoAudioState = "stopped";
                    }
                };
                narutoVolumeRaf = requestAnimationFrame(fadeOut);
            };

            const revealNarutoMenu = () => {
                if (revealed || !portalLoaded || !sequenceFinished) return;
                revealed = true;

                document.body.classList.add("nzy-exited-to-dream");
                document.body.dataset.storePhase = "entered";
                nextPortal.classList.add("is-visible");
                nextPortal.setAttribute("aria-hidden", "false");
                document.title = "The Uzumaki Dream";

                // Aumentar gradualmente el volumen sincronizado con la revelación visual del menú
                if (!narutoAudioStopped) {
                    animateNarutoVolume(
                        NARUTO_AUDIO_CONFIG.menuNormalVolume,
                        1550,
                        "fading-in",
                        "playing"
                    );
                }

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        if (surpriseOverlay) {
                            surpriseOverlay.classList.add("is-revealing-next");
                        }
                        try {
                            nextPortal.focus();
                        } catch (_err) {
                            // Sin foco forzado si falla en iframe
                        }
                    });
                });

                setTimeout(() => {
                    if (surpriseOverlay) {
                        surpriseOverlay.classList.add("is-done");
                        surpriseOverlay.setAttribute("aria-hidden", "true");
                    }
                }, 900);

                window.dispatchEvent(new CustomEvent("nzyxb:enterStoreReady", { detail: { store: window.NZYXB_STORE } }));
            };

            // Detener completamente la música de Naruto cuando el usuario desbloquea 1509 y entra a Gaara
            window.addEventListener("message", (event) => {
                if (!event || !event.data || event.data.type !== "nzyxb:stopNarutoAudio") return;
                stopNarutoAudioForGaara();
            });

            nextPortal.addEventListener(
                "load",
                () => {
                    portalLoaded = true;
                    revealNarutoMenu();
                },
                { once: true }
            );

            // Cargar silenciosamente el menú principal de Naruto detrás del fondo oscuro
            setTimeout(() => {
                nextPortal.classList.add("is-active");
                nextPortal.src = "../index.html";
            }, 720);

            // Secuencia audiovisual fluida y legible:
            // 1) "NTC JAJAJA" — silencio absoluto (~1.9s visible + 0.55s fade out + 0.42s pausa)
            setTimeout(() => {
                if (surpriseOverlay) surpriseOverlay.dataset.step = "1";
                if (surpriseLine1) surpriseLine1.classList.add("is-in");
            }, 820);

            setTimeout(() => {
                if (surpriseLine1) {
                    surpriseLine1.classList.remove("is-in");
                    surpriseLine1.classList.add("is-out");
                }
            }, 2750);

            // 2) "Ahora sí, vamos a lo de verdad..." — continúa el silencio (~2.3s visible + 0.6s fade out + 0.48s pausa)
            setTimeout(() => {
                if (surpriseOverlay) surpriseOverlay.dataset.step = "2";
                if (surpriseLine2) surpriseLine2.classList.add("is-in");
            }, 3720);

            setTimeout(() => {
                if (surpriseLine2) {
                    surpriseLine2.classList.remove("is-in");
                    surpriseLine2.classList.add("is-out");
                }
            }, 6050);

            // 3) "WELCOMEee GIRL ♡" + inicio muy suave y lejano de naruto_intro.mp3 (~2.75s visible + 0.75s fade out)
            setTimeout(() => {
                if (surpriseOverlay) surpriseOverlay.dataset.step = "3";
                if (surpriseLine3) surpriseLine3.classList.add("is-in");
                startNarutoDistantAudio();
            }, 7130);

            setTimeout(() => {
                if (surpriseLine3) {
                    surpriseLine3.classList.remove("is-in");
                    surpriseLine3.classList.add("is-out");
                }
            }, 9900);

            // Al terminar los textos, revelar directamente el menú principal de Naruto (#menu-scene)
            setTimeout(() => {
                sequenceFinished = true;
                revealNarutoMenu();
            }, 10750);

            // Respaldo de seguridad por si el evento load tarda
            setTimeout(() => {
                portalLoaded = true;
                sequenceFinished = true;
                revealNarutoMenu();
            }, 12400);
        });
    }
})();
