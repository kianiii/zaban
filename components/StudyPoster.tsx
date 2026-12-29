"use client";

import { useEffect, useRef, useState } from "react";
import type { LessonText } from "@/lib/content";
import type { Lesson } from "@/lib/types";
import { createStudyPoster } from "@/lib/study-poster";
import { studyGuide } from "@/lib/study-guides";

export const POSTER_RELEASE_LIMIT = 116;

type PosterImage = { url: string; width: number; height: number };

export function StudyPoster({ lesson, content }: { lesson: Lesson; content: LessonText }) {
  const section = useRef<HTMLElement>(null);
  const [poster, setPoster] = useState<PosterImage | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const guide = studyGuide(lesson);

  useEffect(() => {
    let active = true;
    let started = false;
    let objectUrl: string | undefined;
    const render = async () => {
      if (started) return;
      started = true;
      setError(false);
      try {
        const image = await createStudyPoster(lesson, content);
        if (!active) return;
        objectUrl = URL.createObjectURL(image.blob);
        setPoster({ url: objectUrl, width: image.width, height: image.height });
      } catch {
        if (active) setError(true);
      }
    };

    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer?.disconnect();
        void render();
      }
    }, { rootMargin: "950px" });
    if (section.current && observer) observer.observe(section.current);
    else void render();

    return () => {
      active = false;
      observer?.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [lesson, content, retry]);

  return (
    <section ref={section} id={`study-poster-${lesson.id}`} className="study-poster mt-9" data-study-poster={lesson.id}>
      <header className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="m-0 text-[1.3rem] font-black text-[var(--teal)]">مرور تصویری این ویس</h2>
          <p className="subtitle">{guide.topic} · الگو، مثال‌ها و مرور لغت‌ها</p>
        </div>
        {poster ? (
          <a className="study-poster-action" href={poster.url} download={`eteach-voice-${lesson.id}.png`}>ذخیره تصویر</a>
        ) : null}
      </header>
      {poster ? (
        <a href={poster.url} target="_blank" rel="noopener" aria-label="نمایش تصویر کامل در اندازه اصلی">
          {/* This image is a local PNG generated from the current lesson in the browser. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="study-poster-image" src={poster.url} width={poster.width} height={poster.height} alt={`پوستر مرور ویس ${lesson.title}: ${guide.topic}، الگو، مثال با معنی فارسی و لغت‌های ویس`} />
        </a>
      ) : error ? (
        <div className="memory-card">
          <p className="subtitle" role="alert">ساخت تصویر ممکن نشد. الگو و مثال‌ها همچنان قابل مطالعه‌اند.</p>
          <button type="button" className="study-poster-action mt-2" onClick={() => setRetry(value => value + 1)}>تلاش مجدد</button>
        </div>
      ) : (
        <div className="study-poster-loading" aria-live="polite">در حال آماده‌سازی تصویر مرور...</div>
      )}
      <details className="memory-card mt-3">
        <summary className="font-bold cursor-pointer">متن قابل کپی الگو و مثال‌ها</summary>
        <p dir="ltr" className="en-line font-bold">{guide.pattern}</p>
        <p className="fa-line">{guide.explanation}</p>
        {guide.examples.map(example => (
          <div className="mt-3" key={example.en}>
            <p className="en-line m-0">{example.en}</p>
            <p className="fa-line m-0">{example.fa}</p>
          </div>
        ))}
      </details>
    </section>
  );
}
