"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const DESKTOP_SRC = "/video/assembly-desktop-v1.mp4";
const MOBILE_SRC = "/video/assembly-mobile-v1.mp4";
const POSTER = "/video/assembly-first-v1.webp";
const FINAL_POSTER = "/video/assembly-last-v1.webp";
const FRAME_RATE = 24;
const FRAME_COUNT = 241;
const DURATION = FRAME_COUNT / FRAME_RATE;
const TRACK_UNITS = Math.round(Math.min(900, Math.max(220, 100 + DURATION * 60)));

type HeroCopy = {
  imageAlt: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
};

function frameTime(progress: number, duration: number) {
  const maxFrame = Math.max(0, Math.round(duration * FRAME_RATE) - 1);
  return Math.min(maxFrame, Math.max(0, Math.round(progress * maxFrame))) / FRAME_RATE;
}

export default function Hero({ copy }: { copy: HeroCopy }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef(0);
  const widthRef = useRef(0);
  const [compact, setCompact] = useState(false);
  const [phone, setPhone] = useState(false);
  const [source, setSource] = useState<string>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [track, setTrack] = useState(TRACK_UNITS + "svh");
  const reduceMotion = useReducedMotion();
  const scrubbing = !compact && !failed;

  useEffect(() => {
    const section = sectionRef.current;
    const embedded = Boolean(section?.closest(".studio-preview-screen-inner, .studio-preview-card"));
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    // The portrait encode uses the same center framing as object-cover on a narrow phone.
    // Wide tablets and landscape phones keep the landscape composition.
    const portrait = window.matchMedia("(pointer: coarse) and (max-width: 600px) and (orientation: portrait)");
    const configure = () => {
      const still = embedded || motionQuery.matches;
      const isPhone = coarse.matches;
      const width = window.innerWidth;
      if (!viewportRef.current || Math.abs(width - widthRef.current) > 40 || !isPhone) {
        viewportRef.current = window.visualViewport?.height || window.innerHeight;
        widthRef.current = width;
      }
      setCompact(still);
      setPhone(isPhone);
      setSource(still ? undefined : portrait.matches ? MOBILE_SRC : DESKTOP_SRC);
      setTrack(isPhone ? Math.round(TRACK_UNITS * viewportRef.current / 100) + "px" : TRACK_UNITS + "svh");
    };
    configure();
    motionQuery.addEventListener("change", configure);
    coarse.addEventListener("change", configure);
    portrait.addEventListener("change", configure);
    window.addEventListener("resize", configure);
    return () => {
      motionQuery.removeEventListener("change", configure);
      coarse.removeEventListener("change", configure);
      portrait.removeEventListener("change", configure);
      window.removeEventListener("resize", configure);
    };
  }, []);

  useEffect(() => {
    setReady(false);
    setFailed(false);
  }, [source]);

  useEffect(() => {
    if (!scrubbing || !source) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !video || !canvas) return;

    let disposed = false;
    let visible = false;
    let raf = 0;
    let videoCallback = 0;
    let target = 0;
    let top = 0;
    let scrollable = 0;
    let viewport = 0;
    let pin = "";
    let pinHeight = 0;
    let lastProgress = -1;
    let lastPainted = -1;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let priming = false;
    let primed = false;
    const context = phone ? canvas.getContext("2d", { alpha: false }) : null;

    // Layout reads run only on size changes, not on every scroll event.
    function measure() {
      if (disposed || !section) return;
      viewport = phone ? viewportRef.current || window.innerHeight : window.innerHeight;
      top = section.getBoundingClientRect().top + window.scrollY;
      scrollable = Math.max(0, section.offsetHeight - viewport);
    }

    function measureCanvas() {
      if (!phone || !canvas || !context || disposed) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width < 2 || height < 2) return;
      // Cap the backing store: a 3x-DPR phone does not need millions of pixels per decoded frame.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(900000 / (width * height)));
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      if (w === canvasWidth && h === canvasHeight) return;
      canvasWidth = w;
      canvasHeight = h;
      // Only resize the backing store immediately before a decoded frame can be drawn.
      lastPainted = -1;
      paint();
    }

    function paint() {
      if (disposed || !video || !canvas || !section || video.seeking || video.readyState < 2) return;
      const frame = Math.round(video.currentTime * FRAME_RATE);
      if (phone) {
        if (!context || !canvasWidth || !canvasHeight || !video.videoWidth || frame === lastPainted) return;
        if (canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
          canvas.width = canvasWidth;
          canvas.height = canvasHeight;
        }
        const scale = Math.max(canvasWidth / video.videoWidth, canvasHeight / video.videoHeight);
        const w = video.videoWidth * scale;
        const h = video.videoHeight * scale;
        try {
          context.drawImage(video, (canvasWidth - w) / 2, (canvasHeight - h) / 2, w, h);
        } catch {
          return; // A decoder frame is not yet available; keep the previous image.
        }
      } else if (frame === lastPainted) {
        return;
      }
      lastPainted = frame;
      section.dataset.assemblyFrame = String(frame);
      if (!visible) {
        visible = true;
        setReady(true);
      }
    }

    function seekLatest() {
      if (disposed || !video || priming || !Number.isFinite(video.duration) || video.duration <= 0 || video.seeking) return;
      // At most one asynchronous seek is active. Always keep the latest scroll target.
      if (Math.abs(video.currentTime - target) < 0.5 / FRAME_RATE) {
        paint();
        return;
      }
      try {
        video.currentTime = target;
      } catch {
        // Metadata or the seekable range may not be ready yet. Media events retry.
      }
    }

    function place(y: number) {
      if (!phone || !stage) return;
      const release = top + scrollable;
      const next = y <= top + 1 ? "start" : y < release ? "pinned" : "end";
      if (next === pin && pinHeight === viewport) return;
      pin = next;
      pinHeight = viewport;
      // Do not write six layout-affecting properties on every touch-scroll event.
      stage.style.left = "0";
      stage.style.right = "0";
      stage.style.width = "100%";
      stage.style.position = next === "pinned" ? "fixed" : "absolute";
      stage.style.top = next === "end" ? "auto" : "0";
      stage.style.bottom = next === "start" ? "auto" : "0";
      stage.style.height = next === "pinned" ? "auto" : viewport + "px";
    }

    function apply() {
      raf = 0;
      if (disposed || !video) return;
      const y = window.scrollY;
      place(y);
      const progress = scrollable > 0 ? Math.max(0, Math.min(1, (y - top) / scrollable)) : 0;
      if (progress !== lastProgress) {
        if (playheadRef.current) playheadRef.current.style.width = (progress * 100) + "%";
        lastProgress = progress;
      }
      target = frameTime(progress, Number.isFinite(video.duration) && video.duration > 0 ? video.duration : DURATION);
      seekLatest();
    }

    function schedule() {
      if (!raf && !disposed) raf = window.requestAnimationFrame(apply);
    }

    function onMediaReady() {
      // If the visitor has already scrolled, prefer the latest position to flashing frame zero.
      schedule();
    }

    function onSeeked() {
      // Crucial: present each decoded frame BEFORE requesting a newer position.
      // The former code could continually seek without painting any intermediate frames.
      paint();
      schedule();
    }

    function onError() {
      if (!disposed) setFailed(true);
    }

    function onResize() {
      measure();
      measureCanvas();
      schedule();
    }

    function prime() {
      // Some mobile browsers defer paused-video decoding until the first gesture.
      // Do not autoplay the whole sequence and never prime desktop video.
      if (!phone || !video || disposed || primed || priming || visible || video.seeking) return;
      priming = true;
      video.muted = true;
      void video.play().then(() => {
        if (disposed) return;
        video.pause();
        primed = true;
      }).catch(() => {
        // Native preload/seek still works where autoplay is disallowed.
      }).finally(() => {
        priming = false;
        if (!disposed) schedule();
      });
    }

    function decoded() {
      if (disposed || !video) return;
      paint();
      if (phone && typeof video.requestVideoFrameCallback === "function") {
        videoCallback = video.requestVideoFrameCallback(decoded);
      }
    }

    const observer = new ResizeObserver(onResize);
    observer.observe(section);
    if (phone) observer.observe(canvas);
    observer.observe(document.body);
    video.addEventListener("loadedmetadata", onMediaReady);
    video.addEventListener("loadeddata", onMediaReady);
    video.addEventListener("canplay", onMediaReady);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    window.addEventListener("touchstart", prime, { passive: true });
    if (phone && typeof video.requestVideoFrameCallback === "function") {
      videoCallback = video.requestVideoFrameCallback(decoded);
    }
    void document.fonts.ready.then(() => { if (!disposed) onResize(); });
    measure();
    measureCanvas();
    apply();
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      window.removeEventListener("touchstart", prime);
      video.removeEventListener("loadedmetadata", onMediaReady);
      video.removeEventListener("loadeddata", onMediaReady);
      video.removeEventListener("canplay", onMediaReady);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
      video.pause();
      if (raf) window.cancelAnimationFrame(raf);
      if (videoCallback && typeof video.cancelVideoFrameCallback === "function") video.cancelVideoFrameCallback(videoCallback);
      for (const prop of ["left", "right", "width", "position", "top", "bottom", "height"]) stage.style.removeProperty(prop);
    };
  }, [scrubbing, source, phone]);

  return (
    <section
      ref={sectionRef}
      id="top"
      data-assembly-ready={ready ? "true" : "false"}
      data-assembly-mode={scrubbing ? (phone ? "canvas" : "video") : "still"}
      className="relative bg-ink"
      style={{ height: scrubbing ? track : undefined }}
    >
      <div
        ref={stageRef}
        className={
          phone && scrubbing
            ? "absolute left-0 top-0 h-[100svh] w-full touch-pan-y overflow-clip"
            : scrubbing
              ? "sticky top-0 h-[100svh] overflow-clip"
              : "relative min-h-[100svh] overflow-clip"
        }
      >
        {/* The first frame is available without waiting for the video decoder. */}
        <Image
          src={scrubbing ? POSTER : FINAL_POSTER}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="pointer-events-none object-cover"
          aria-hidden="true"
        />
        <video
          ref={videoRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ opacity: !phone && ready && scrubbing ? 1 : 0 }}
          src={scrubbing ? source : undefined}
          muted
          playsInline
          preload={scrubbing && source ? "auto" : "none"}
          disablePictureInPicture
          aria-hidden="true"
        />
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ opacity: phone && ready && scrubbing ? 1 : 0 }}
          aria-hidden="true"
        />

        <div className="pointer-events-none absolute inset-y-0 left-0 w-[min(100%,48rem)] bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-ink" />
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-ink" />
        {scrubbing ? (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-0.5 bg-ivory/20"
            aria-hidden="true"
          >
            <div ref={playheadRef} className="h-full w-0 bg-caramel" />
          </div>
        ) : null}

        <div className="container-luxury relative z-10 flex h-full min-h-[100svh] flex-col justify-center pt-16">
          <motion.div
            initial={compact || reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: compact || reduceMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-6"
          >
            <h1 className="font-serif text-4xl leading-tight text-ivory sm:text-5xl md:text-6xl">
              {copy.title}
            </h1>
            <p className="max-w-xl text-sm text-ivory/85 sm:text-base">{copy.subtitle}</p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#collection"
                className="focus-ring inline-flex min-h-11 items-center rounded-full bg-caramel px-6 py-3 text-sm font-medium text-ink transition-[color,background-color,transform] duration-100 ease-out hover:bg-[#c99d6b] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                {copy.ctaSecondary}
              </a>
              <a
                href="#inquiry"
                className="focus-ring inline-flex min-h-11 items-center rounded-full border border-ivory/50 px-6 py-3 text-sm text-ivory transition-[color,border-color,transform] duration-100 ease-out hover:border-caramel hover:text-caramel active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                {copy.ctaPrimary}
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
