'use client';

import { Children, useEffect, useRef, useState } from 'react';
import styles from './ImageSlider.module.css';

/**
 * Full-width photos, one at a time, with a dot for each (Property Details wireframe).
 * Swipe or scroll sideways, or use the dots. Without JavaScript it is still a row you can scroll.
 * The slides are rendered on the server and passed in as children.
 */
export function ImageSlider({ children, label, dotLabel }: { children: React.ReactNode; label: string; dotLabel: string }) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setCurrent(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener('scroll', update, { passive: true });
    return () => el.removeEventListener('scroll', update);
  }, []);

  const show = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth });

  return (
    <div className={styles.slider} role="group" aria-roledescription="carousel" aria-label={label}>
      <ul ref={track} className={styles.track}>
        {slides.map((slide, i) => <li key={i} className={styles.slide} aria-hidden={i !== current || undefined}>{slide}</li>)}
      </ul>
      {slides.length > 1 && (
        <div className={styles.dots}>
          {slides.map((_, i) => (
            <button key={i} type="button" className={styles.dot} aria-current={i === current || undefined} onClick={() => show(i)}>
              <span className="visually-hidden">{dotLabel.replace('{n}', String(i + 1)).replace('{count}', String(slides.length))}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
