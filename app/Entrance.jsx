"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow, Star, Close } from "./Icons";
import Perception from "./Perception";

const SESSION_KEY = "hellena-experience-entered-v1";
const SLIDE_THRESHOLD = 0.9;

export default function Entrance({ onEnter, replay = false }) {
  const dialog = useRef(null);
  const button = useRef(null);
  const rail = useRef(null);
  const gesture = useRef(null);
  const title = useRef(null);
  const timer = useRef(null);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Browser refreshes (including Ctrl+F5) replay the entrance.
    const navigation = performance.getEntriesByType("navigation")[0];
    const refreshed = navigation?.type === "reload";
    let entered = false;
    try {
      entered = sessionStorage.getItem(SESSION_KEY) === "true";
    } catch {}
    if (entered && !replay && !refreshed) {
      onEnter();
      return;
    }
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    title.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    setOpen(true);
    return () => {
      clearTimeout(timer.current);
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [onEnter, replay]);

  const enter = () => {
    if (leaving) return;
    gesture.current = null;
    setDragging(false);
    setProgress(1);
    try {
      sessionStorage.setItem(SESSION_KEY, "true");
    } catch {}
    setLeaving(true);
    const finish = () => {
      dialog.current.close();
      document.body.style.overflow = "";
      setOpen(false);
      onEnter();
      const anchor = !replay && window.location.hash.slice(1);
      const section = anchor && document.getElementById(anchor);
      if (section && anchor !== "top") {
        const heading = section.querySelector("h1, h2");
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
        section.scrollIntoView({ behavior: "instant" });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
        history.replaceState(null, "", "#top");
        document.querySelector(".header-cta")?.focus({ preventScroll: true });
      }
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else timer.current = setTimeout(finish, 450);
  };

  const startSlide = (event) => {
    if (gesture.current || !event.isPrimary || event.button !== 0) return;
    const distance = rail.current.getBoundingClientRect().width;
    if (distance <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, startX: event.clientX, distance };
    setDragging(true);
  };

  const moveSlide = (event) => {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const fraction = (event.clientX - active.startX) / active.distance;
    setProgress(Math.max(0, Math.min(fraction, 1)));
  };

  const endSlide = (event) => {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    gesture.current = null;
    setDragging(false);
    if (
      event.type === "pointerup" &&
      event.clientX - active.startX >= active.distance * SLIDE_THRESHOLD
    ) {
      enter();
    } else {
      setProgress(0);
    }
  };

  return (
    <dialog
      ref={dialog}
      className={`entrance ${leaving ? "is-leaving" : ""}`}
      aria-labelledby="entrance-title"
      aria-describedby="entrance-description"
      onCancel={(event) => {
        event.preventDefault();
        enter();
      }}
      onKeyDown={(event) => {
        if (event.key === "Tab") {
          event.preventDefault();
          button.current?.focus();
        }
      }}
    >
      <div className="entrance-layout">
        <header className="entrance-header">
          <span className="entrance-wordmark">
            hellena
            <Star />
          </span>
          <span className="entrance-discipline">
            DESIGN <Close /> PSICOLOGIA
          </span>
        </header>
        <div className="entrance-stage">
          <div className="entrance-copy">
            <p className="entrance-eyebrow">PORTFÓLIO DE HELLENA MENDES</p>
            <h2 id="entrance-title" ref={title} tabIndex={-1}>
              Olhe além.
              <em>Sinta o design.</em>
            </h2>
            <p id="entrance-description">
              Design visual com a escuta de quem estuda psicologia.
            </p>
          </div>
          <div className="entrance-sculpture" aria-hidden="true">
            <div className="entrance-guides" />
            <div className="entrance-art">{open && <Perception />}</div>
            <Star className="entrance-art-mark" />
          </div>
          <button
            ref={button}
            type="button"
            className={`entrance-button${dragging ? " is-dragging" : ""}`}
            style={{ "--slide-progress": progress }}
            onPointerDown={startSlide}
            onPointerMove={moveSlide}
            onPointerUp={endSlide}
            onPointerCancel={endSlide}
            onLostPointerCapture={endSlide}
            onClick={(event) => {
              if (event.detail === 0) enter();
            }}
            disabled={leaving}
          >
            <span className="entrance-button-label">Deslize para entrar</span>
            <span className="entrance-slide-rail" ref={rail} aria-hidden="true">
              <span className="entrance-slide-fill" />
              <span className="entrance-slide-thumb">
                <Arrow direction="right" />
              </span>
            </span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
