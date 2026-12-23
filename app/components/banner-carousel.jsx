"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getImageProps } from "next/image";
import { buildRegisterEntryHref } from "@/lib/visit-tracking";
import { CAMPAIGN_MEDIA } from "@/lib/campaign-media";
import { IconPause, IconPlay } from "./icons";

const AUTOPLAY_MS = 5000;
const HERO_IMAGE_QUALITY = 88;

const HERO_SLIDES = CAMPAIGN_MEDIA.heroSlides.map((slide) => {
  const common = {
    alt: slide.alt,
    sizes: "100vw",
    quality: HERO_IMAGE_QUALITY,
  };
  const {
    props: { srcSet: desktopSrcSet, ...desktopRest },
  } = getImageProps({
    ...common,
    src: slide.desktop.src,
    width: slide.desktop.width,
    height: slide.desktop.height,
  });
  const {
    props: { srcSet: mobileSrcSet },
  } = getImageProps({
    ...common,
    src: slide.mobile.src,
    width: slide.mobile.width,
    height: slide.mobile.height,
  });

  return {
    ...slide,
    desktopSrcSet,
    desktopRest,
    mobileSrcSet,
  };
});

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function BannerCarousel() {
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startLeft: 0 });
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const scrollToIndex = useCallback((index) => {
    const track = trackRef.current;
    if (!track) return;
    const total = HERO_SLIDES.length;
    const normalized = ((index % total) + total) % total;
    track.scrollTo({
      left: normalized * track.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  // Keep the active dash in sync with drag, swipe and auto-advance scrolling.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let frame = 0;
    const handleScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const width = track.clientWidth;
        if (!width) return;
        const index = Math.round(track.scrollLeft / width);
        setActive(Math.min(Math.max(index, 0), HERO_SLIDES.length - 1));
      });
    };

    // Safety net for wheel / trackpad scrolling: settle on a full slide.
    const handleScrollEnd = () => {
      if (dragRef.current.active) return;
      const width = track.clientWidth;
      if (!width) return;
      const index = Math.round(track.scrollLeft / width);
      if (Math.abs(track.scrollLeft - index * width) > 1) {
        scrollToIndex(index);
      }
    };

    track.addEventListener("scroll", handleScroll, { passive: true });
    track.addEventListener("scrollend", handleScrollEnd);
    return () => {
      track.removeEventListener("scroll", handleScroll);
      track.removeEventListener("scrollend", handleScrollEnd);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [scrollToIndex]);

  const handlePointerDown = (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    dragRef.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startLeft: track.scrollLeft,
    };
  };

  const handlePointerMove = (event) => {
    const track = trackRef.current;
    const drag = dragRef.current;
    if (!track || !drag.active) return;

    // Only treat the gesture as a drag after a few pixels, so a plain click
    // still reaches the registration link inside the slide.
    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) < 6) return;
      drag.moved = true;
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }

    track.scrollLeft = drag.startLeft - (event.clientX - drag.startX);
  };

  const endDrag = (event) => {
    const drag = dragRef.current;
    const track = trackRef.current;
    if (!drag.active) return;

    const moved = drag.moved;
    drag.active = false;
    drag.moved = false;
    if (!moved) return;
    setDragging(false);
    if (
      event?.pointerId != null &&
      event.currentTarget?.hasPointerCapture?.(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    // Snap to the nearest full slide after a mouse drag.
    if (track?.clientWidth) {
      const index = Math.round(track.scrollLeft / track.clientWidth);
      window.requestAnimationFrame(() => scrollToIndex(index));
    }
  };

  useEffect(() => {
    if (userPaused || interactionPaused || dragging || prefersReducedMotion()) {
      return;
    }

    const id = window.setInterval(() => {
      const track = trackRef.current;
      if (!track || document.hidden) return;
      const width = track.clientWidth;
      if (!width) return;
      const current = Math.round(track.scrollLeft / width);
      const next = (current + 1) % HERO_SLIDES.length;
      track.scrollTo({ left: next * width, behavior: "smooth" });
    }, AUTOPLAY_MS);

    return () => window.clearInterval(id);
  }, [userPaused, interactionPaused, dragging]);

  const handleFocusCapture = (event) => {
    const isToggle = Boolean(
      event.target.closest?.("[data-carousel-autoplay-toggle]"),
    );
    setInteractionPaused(!isToggle);
  };

  const handleBlurCapture = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setInteractionPaused(false);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="แบนเนอร์ข้อเสนอพิเศษ"
      className="relative"
      onMouseEnter={() => setInteractionPaused(true)}
      onMouseLeave={() => setInteractionPaused(false)}
      onTouchStart={() => setInteractionPaused(true)}
      onTouchEnd={() => setInteractionPaused(false)}
      onTouchCancel={() => setInteractionPaused(false)}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
    >
      <div className="overflow-hidden border border-white/70 bg-[#0a1a44] shadow-2xl shadow-blue-900/20">
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={`no-scrollbar flex select-none overflow-x-auto ${
            dragging ? "cursor-grabbing" : "cursor-grab snap-x snap-mandatory"
          }`}
        >
          {HERO_SLIDES.map((slide, index) => {
            const isFirst = index === 0;
            return (
              <div
                key={slide.id}
                aria-hidden={index !== active}
                className="w-full shrink-0"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0a1a44] lg:aspect-[1920/800]">
                  <Link
                    href={buildRegisterEntryHref("home_start")}
                    aria-label="เริ่มลงทะเบียน iPhone 18 Pro Max"
                    tabIndex={index === active ? 0 : -1}
                    draggable={false}
                    className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
                  />
                  <picture className="block h-full w-full">
                    <source
                      media="(min-width: 1024px)"
                      srcSet={slide.desktopSrcSet}
                      sizes="100vw"
                    />
                    <source
                      media="(max-width: 1023px)"
                      srcSet={slide.mobileSrcSet}
                      sizes="100vw"
                    />
                    <img
                      {...slide.desktopRest}
                      alt={slide.alt}
                      loading={isFirst ? "eager" : "lazy"}
                      fetchPriority={isFirst ? "high" : undefined}
                      draggable={false}
                      className="pointer-events-none block h-full w-full select-none object-cover object-center"
                    />
                  </picture>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-1">
        <button
          type="button"
          data-carousel-autoplay-toggle
          aria-pressed={userPaused}
          aria-label={userPaused ? "เล่นแบนเนอร์" : "หยุดแบนเนอร์"}
          onClick={() => setUserPaused((value) => !value)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#0f2e52] transition hover:bg-white/70"
        >
          {userPaused ? (
            <IconPlay className="h-5 w-5" />
          ) : (
            <IconPause className="h-5 w-5" />
          )}
        </button>
        <div className="flex items-center">
          {HERO_SLIDES.map((slide, index) => {
            const isActive = index === active;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => scrollToIndex(index)}
                aria-label={`เปลี่ยนไปแสดงแบนเนอร์ที่ ${index + 1}`}
                aria-current={isActive ? "true" : undefined}
                className="group flex h-11 w-11 items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? "w-8 bg-[#0f2e52]"
                      : "w-6 bg-[#8fb0d0]/70 group-hover:bg-[#5b83ad]"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
