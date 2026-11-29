"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { GALLERY_PREVIEW_COUNT } from "@/lib/galleryConstants";
import { flattenGalleryImages, type GalleryImageGroup } from "@/lib/galleryTypes";
import RevealItem from "./RevealItem";
import SectionHeading from "./SectionHeading";
import {
  intrinsicSizesProductCard,
  intrinsicSizesProductViewerMain
} from "@/lib/intrinsicImages";

const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;
const SWIPE_THRESHOLD_PX = 50;

type GalleryCopy = {
  eyebrow: string;
  title: string;
  description: string;
  sectionAria: string;
  imageAlt: string;
  viewAll: string;
  viewImage: string;
  openGallery: string;
  backToGallery: string;
  previousImage: string;
  nextImage: string;
  zoomIn: string;
  zoomOut: string;
  closeGallery: string;
  modalAria: string;
  focusedViewAria: string;
};

function CloseGalleryButton({
  label,
  onClose,
  className = ""
}: {
  label: string;
  onClose: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClose();
      }}
      className={`focus-ring inline-flex min-h-11 items-center justify-center rounded-full border border-caramel bg-caramel/95 px-5 text-sm font-medium text-ink shadow-luxury backdrop-blur-sm transition-colors duration-150 ease-out hover:bg-caramel sm:px-6 ${className}`}
    >
      {label}
    </button>
  );
}

function galleryAlt(copy: GalleryCopy, label: string, index: number) {
  return copy.imageAlt.replace("{label}", label).replace("{n}", String(index + 1));
}

function GalleryTile({
  src,
  alt,
  ariaLabel,
  onClick,
  index,
  eager = false
}: {
  src: string;
  alt: string;
  ariaLabel: string;
  onClick: () => void;
  index: number;
  eager?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      data-gallery-index={index}
      className="focus-ring relative block aspect-[4/5] w-full overflow-hidden rounded-xl border border-ivory/10 bg-[#141414] transition hover:border-caramel/50"
    >
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover"
        sizes={intrinsicSizesProductCard(src)}
        loading={eager ? "eager" : "lazy"}
      />
    </button>
  );
}

function GalleryGrid({
  images,
  alts,
  copy,
  onSelectImage,
  previewMode = false,
  indexOffset = 0
}: {
  images: readonly string[];
  alts: readonly string[];
  copy: GalleryCopy;
  onSelectImage: (index: number) => void;
  previewMode?: boolean;
  indexOffset?: number;
}) {
  return (
    <>
      {images.map((src, index) => {
        const globalIndex = indexOffset + index;
        const tile = (
          <GalleryTile
            src={src}
            alt={alts[index] ?? ""}
            ariaLabel={
              previewMode
                ? copy.openGallery
                : copy.viewImage.replace("{n}", String(globalIndex + 1))
            }
            onClick={() => onSelectImage(globalIndex)}
            index={globalIndex}
            eager={globalIndex < 4}
          />
        );
        return (
          <li key={`${src}-${globalIndex}`}>
            {previewMode ? <RevealItem index={index}>{tile}</RevealItem> : tile}
          </li>
        );
      })}
    </>
  );
}

function GalleryGroupedGrid({
  groups,
  copy,
  onSelectImage
}: {
  groups: GalleryImageGroup[];
  copy: GalleryCopy;
  onSelectImage: (index: number) => void;
}) {
  let indexOffset = 0;

  return (
    <div className="space-y-10 pb-2">
      {groups.map((group, groupIndex) => {
        const startIndex = indexOffset;
        indexOffset += group.images.length;

        return (
          <section key={group.id} aria-labelledby={`gallery-group-${groupIndex}`}>
            {groupIndex > 0 ? (
              <div className="mb-8 border-t border-ivory/10" aria-hidden />
            ) : null}
            <p
              id={`gallery-group-${groupIndex}`}
              className="mb-4 text-xs uppercase tracking-[0.22em] text-caramel/85"
            >
              {group.label}
            </p>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 lg:gap-4">
              <GalleryGrid
                images={group.images}
                alts={group.images.map((_, imageIndex) => galleryAlt(copy, group.label, imageIndex))}
                copy={copy}
                indexOffset={startIndex}
                onSelectImage={onSelectImage}
              />
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function GalleryFocusedView({
  src,
  alt,
  copy,
  onBack,
  onPrevious,
  onNext
}: {
  src: string;
  alt: string;
  copy: GalleryCopy;
  onBack: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const zoomAreaRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<{
    mode: "pan" | "pinch" | "swipe";
    pointerId: number;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    startDistance?: number;
    startZoom?: number;
  } | null>(null);

  const clampPan = useCallback((x: number, y: number, scale: number) => {
    const frame = frameRef.current;
    if (!frame || scale <= 1) return { x: 0, y: 0 };

    const maxX = (frame.clientWidth * (scale - 1)) / 2;
    const maxY = (frame.clientHeight * (scale - 1)) / 2;

    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y))
    };
  }, []);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [src]);

  useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
      return;
    }
    setPan((current) => clampPan(current.x, current.y, zoom));
  }, [zoom, clampPan]);

  useEffect(() => {
    const onResize = () => {
      setPan((current) => clampPan(current.x, current.y, zoom));
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, [clampPan, zoom]);

  const zoomIn = useCallback(() => {
    setZoom((value) => Math.min(ZOOM_MAX, Number((value + ZOOM_STEP).toFixed(2))));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((value) => Math.max(ZOOM_MIN, Number((value - ZOOM_STEP).toFixed(2))));
  }, []);

  const distanceBetweenPointers = useCallback(() => {
    const points = Array.from(pointersRef.current.values());
    if (points.length < 2) return 0;

    const [first, second] = points;
    return Math.hypot(second.x - first.x, second.y - first.y);
  }, []);

  const endGesture = useCallback((target?: HTMLDivElement, pointerId?: number) => {
    if (target && pointerId !== undefined && target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId);
    }
    gestureRef.current = null;
    pointersRef.current.clear();
    setIsDragging(false);
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointersRef.current.size >= 2) {
        gestureRef.current = {
          mode: "pinch",
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          panX: pan.x,
          panY: pan.y,
          startDistance: distanceBetweenPointers(),
          startZoom: zoom
        };
        setIsDragging(false);
        return;
      }

      gestureRef.current = {
        mode: zoom > 1 ? "pan" : "swipe",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        panX: pan.x,
        panY: pan.y
      };
      setIsDragging(zoom > 1);
    },
    [distanceBetweenPointers, pan.x, pan.y, zoom]
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const gesture = gestureRef.current;
      if (!gesture || !pointersRef.current.has(event.pointerId)) return;

      event.stopPropagation();
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (gesture.mode === "pinch") {
        const startDistance = gesture.startDistance || 1;
        const nextDistance = distanceBetweenPointers();
        if (!nextDistance) return;

        const nextZoom = Math.max(
          ZOOM_MIN,
          Math.min(
            ZOOM_MAX,
            Number(((gesture.startZoom || ZOOM_MIN) * (nextDistance / startDistance)).toFixed(2))
          )
        );
        setZoom(nextZoom);
        setPan(clampPan(gesture.panX, gesture.panY, nextZoom));
        return;
      }

      if (gesture.mode === "pan") {
        const dx = event.clientX - gesture.startX;
        const dy = event.clientY - gesture.startY;
        setPan(clampPan(gesture.panX + dx, gesture.panY + dy, zoom));
      }
    },
    [clampPan, distanceBetweenPointers, zoom]
  );

  const endDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || !pointersRef.current.has(event.pointerId)) return;

    event.stopPropagation();

    if (gesture.mode === "swipe" && gesture.pointerId === event.pointerId) {
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      const isHorizontalSwipe =
        Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.4;

      if (isHorizontalSwipe) {
        if (dx < 0) onNext();
        else onPrevious();
      }
    }

    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (pointersRef.current.size === 0 || gesture.mode === "pinch") {
      endGesture();
    }
  }, [endGesture, onNext, onPrevious]);

  useEffect(() => {
    const el = zoomAreaRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.deltaY < 0) zoomIn();
      else zoomOut();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomIn, zoomOut]);

  const canPan = zoom > 1;
  const navButtonClass =
    "focus-ring absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-ivory/20 bg-[#111]/80 text-xl text-ivory shadow-luxury backdrop-blur-sm transition-colors duration-150 ease-out hover:border-caramel hover:text-caramel sm:h-12 sm:w-12 sm:text-2xl";

  return (
    <motion.div
      key="focus"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-ivory/10 px-3 py-2 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:py-1.5 sm:gap-3 sm:px-7 sm:py-3">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onBack();
          }}
          className="focus-ring inline-flex min-h-11 min-w-11 max-w-[54vw] items-center gap-1.5 rounded-full border border-ivory/20 px-3 text-xs text-ivory transition-colors duration-150 ease-out hover:border-caramel hover:text-caramel sm:max-w-none sm:gap-2 sm:px-3 sm:text-sm"
        >
          <span aria-hidden className="text-lg leading-none">
            ←
          </span>
          <span className="truncate [@media(max-height:480px)]:sr-only">
            {copy.backToGallery}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onPrevious();
            }}
            aria-label={copy.previousImage}
            className="focus-ring hidden h-11 w-11 items-center justify-center rounded-full border border-ivory/20 text-lg text-ivory transition-colors duration-150 ease-out hover:border-caramel hover:text-caramel sm:inline-flex"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onNext();
            }}
            aria-label={copy.nextImage}
            className="focus-ring hidden h-11 w-11 items-center justify-center rounded-full border border-ivory/20 text-lg text-ivory transition-colors duration-150 ease-out hover:border-caramel hover:text-caramel sm:inline-flex"
          >
            ›
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              zoomOut();
            }}
            disabled={zoom <= ZOOM_MIN}
            aria-label={copy.zoomOut}
            className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory/20 text-base text-ivory transition-colors duration-150 ease-out hover:border-caramel hover:text-caramel disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              zoomIn();
            }}
            disabled={zoom >= ZOOM_MAX}
            aria-label={copy.zoomIn}
            className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory/20 text-base text-ivory transition-colors duration-150 ease-out hover:border-caramel hover:text-caramel disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>

      <div
        ref={zoomAreaRef}
        className="relative flex min-h-0 flex-1 cursor-zoom-out items-center justify-center overflow-hidden px-2 py-2 [@media(max-height:480px)]:py-1 sm:px-16 sm:py-5"
        onClick={onBack}
        role="presentation"
      >
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onPrevious();
          }}
          aria-label={copy.previousImage}
          className={`${navButtonClass} left-2 sm:left-5`}
        >
          ‹
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onNext();
          }}
          aria-label={copy.nextImage}
          className={`${navButtonClass} right-2 sm:right-5`}
        >
          ›
        </button>
        <div
          ref={frameRef}
          className={`relative mx-auto h-full min-h-0 w-full max-w-full overflow-hidden rounded-xl touch-none ${
            canPan ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
          }`}
          onClick={(event) => event.stopPropagation()}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div
            className={`relative h-full w-full origin-center will-change-transform ${
              isDragging ? "" : "transition-transform duration-150 ease-out"
            }`}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
            }}
          >
            <Image
              src={src}
              alt={alt}
              fill
              className="pointer-events-none object-contain select-none"
              sizes={intrinsicSizesProductViewerMain(src)}
              priority
              draggable={false}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function GallerySection({
  copy,
  groups,
  containedModal = false
}: {
  copy: GalleryCopy;
  groups: GalleryImageGroup[];
  /** Keep the modal inside the preview frame instead of the browser viewport. */
  containedModal?: boolean;
}) {
  const images = flattenGalleryImages(groups);
  const alts = groups.flatMap((group) =>
    group.images.map((_, index) => galleryAlt(copy, group.label, index))
  );
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const gridScrollRef = useRef<HTMLDivElement>(null);
  const restoreFocusedIndexRef = useRef<number | null>(null);
  const previewImages = images.slice(0, GALLERY_PREVIEW_COUNT);
  const hasMore = images.length > GALLERY_PREVIEW_COUNT;

  const closeGallery = useCallback(() => {
    setOpen(false);
    setFocusedIndex(null);
    restoreFocusedIndexRef.current = null;
  }, []);

  const openGalleryGrid = useCallback(() => {
    setOpen(true);
    setFocusedIndex(null);
  }, []);

  const focusImage = useCallback((index: number) => {
    setFocusedIndex(index);
  }, []);

  const focusPreviousImage = useCallback(() => {
    setFocusedIndex((current) => {
      if (current === null || images.length === 0) return current;
      return current === 0 ? images.length - 1 : current - 1;
    });
  }, [images.length]);

  const focusNextImage = useCallback(() => {
    setFocusedIndex((current) => {
      if (current === null || images.length === 0) return current;
      return current === images.length - 1 ? 0 : current + 1;
    });
  }, [images.length]);

  const restoreGridScroll = useCallback(() => {
    const indexToRestore = restoreFocusedIndexRef.current;
    if (indexToRestore === null) return;

    const scroller = gridScrollRef.current;
    const target = scroller?.querySelector<HTMLElement>(
      `[data-gallery-index="${indexToRestore}"]`
    );
    if (!scroller || !target) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const centeredTop =
      scroller.scrollTop +
      targetRect.top -
      scrollerRect.top -
      (scroller.clientHeight - targetRect.height) / 2;

    scroller.scrollTo({ top: Math.max(0, centeredTop), behavior: "auto" });
    restoreFocusedIndexRef.current = null;
  }, []);

  const backToGrid = useCallback(() => {
    restoreFocusedIndexRef.current = focusedIndex;
    restoreGridScroll();
    setFocusedIndex(null);
  }, [focusedIndex, restoreGridScroll]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    if (!containedModal) {
      document.body.style.overflow = "hidden";
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (focusedIndex !== null && event.key === "ArrowLeft") {
        event.preventDefault();
        focusPreviousImage();
        return;
      }
      if (focusedIndex !== null && event.key === "ArrowRight") {
        event.preventDefault();
        focusNextImage();
        return;
      }
      if (event.key !== "Escape") return;
      if (focusedIndex !== null) {
        backToGrid();
        return;
      }
      closeGallery();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      if (!containedModal) {
        document.body.style.overflow = previousOverflow;
      }
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [backToGrid, closeGallery, containedModal, focusNextImage, focusPreviousImage, focusedIndex, open]);

  useEffect(() => {
    if (!open || focusedIndex !== null || restoreFocusedIndexRef.current === null) return;

    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        restoreGridScroll();
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [focusedIndex, open, restoreGridScroll]);

  if (images.length === 0) return null;

  const focusedSrc = focusedIndex !== null ? images[focusedIndex] : null;
  const isFocused = focusedIndex !== null && focusedSrc;

  const modalPositionClass = containedModal ? "absolute inset-0" : "fixed inset-0";

  return (
    <div className={containedModal ? "relative" : undefined}>
      <section
        id="gallery"
        aria-label={copy.sectionAria}
        className="border-y border-ivory/10 bg-[#0f0f0f] py-20 sm:py-24"
      >
        <div className="container-luxury">
          <SectionHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            description={copy.description}
          />
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <GalleryGrid
              images={previewImages}
              alts={alts.slice(0, previewImages.length)}
              copy={copy}
              previewMode
              onSelectImage={() => openGalleryGrid()}
            />
          </ul>

          {hasMore ? (
            <motion.div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={openGalleryGrid}
                className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full border border-caramel px-6 py-2.5 text-sm text-caramel transition hover:bg-caramel hover:text-ink"
              >
                {copy.viewAll}
              </button>
            </motion.div>
          ) : null}
        </div>
      </section>

      <AnimatePresence>
        {open ? (
          <motion.div
            className={`${modalPositionClass} z-[60] flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isFocused ? backToGrid : closeGallery}
            aria-modal="true"
            role="dialog"
            aria-label={isFocused ? copy.focusedViewAria : copy.modalAria}
          >
            <motion.div
              ref={modalRef}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 20 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 20 }}
              transition={{ duration: reduceMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: "center bottom" }}
              className="flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-ivory/15 bg-[#111] sm:h-[90dvh] sm:max-w-6xl sm:rounded-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="relative flex min-h-0 flex-1">
                <motion.div
                  key="grid"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isFocused ? 0 : 1 }}
                  transition={{ duration: 0.15 }}
                  className={`flex min-h-0 flex-1 flex-col ${
                    isFocused ? "pointer-events-none" : ""
                  }`}
                  aria-hidden={isFocused ? true : undefined}
                >
                  <div
                    ref={gridScrollRef}
                    className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7"
                  >
                    <GalleryGroupedGrid
                      groups={groups}
                      copy={copy}
                      onSelectImage={focusImage}
                    />
                  </div>
                </motion.div>

                <AnimatePresence>
                  {isFocused ? (
                    <motion.div
                      key="focus"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="absolute inset-0 flex min-h-0 flex-col"
                    >
                      <GalleryFocusedView
                        src={focusedSrc}
                        alt={focusedIndex !== null ? (alts[focusedIndex] ?? "") : ""}
                        copy={copy}
                        onBack={backToGrid}
                        onPrevious={focusPreviousImage}
                        onNext={focusNextImage}
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <div className="flex shrink-0 justify-center border-t border-ivory/10 bg-[#111] px-4 py-2.5 [@media(max-height:480px)]:py-1.5 sm:px-7 sm:py-4">
                <CloseGalleryButton label={copy.closeGallery} onClose={closeGallery} />
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
