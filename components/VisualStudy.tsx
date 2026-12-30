"use client";

import { useEffect, useRef, useState } from "react";
import { renderVisualSlide } from "@/lib/visual-study-render";
import type { VisualStudy as Study } from "@/lib/visual-study-types";

export function VisualStudy({ lessonId }: { lessonId: number }) {
  const [study, setStudy] = useState<Study | null>(null);
  const [landscape, setLandscape] = useState(false);
  const [page, setPage] = useState(0);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (location.hash === "#visual-study-" + lessonId) section.current?.scrollIntoView();
    let active = true;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    fetch(`${base}/infographics/${lessonId}.json`)
      .then(response => { if (!response.ok) throw new Error("Lesson infographic unavailable"); return response.json() as Promise<Study>; })
      .then(data => { if (active) setStudy(data); })
      .catch(() => { if (active) setError("بارگذاری محتوای تصویری ممکن نشد."); });
    return () => { active = false; };
  }, [lessonId, retry]);

  useEffect(() => {
    if (!study) return;
    let active = true;
    let objectUrl = "";
    setUrl("");
    setError("");
    void renderVisualSlide(study, page, landscape).then(blob => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(error => { console.error(error); if (active) setError("ساخت تصویر ممکن نشد. دوباره تلاش کن."); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [study, page, retry, landscape]);

  function navigate(next: number) {
    if (!study || next < 0 || next >= study.slides.length) return;
    setPage(next);
    section.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section ref={section} id={`visual-study-${lessonId}`} className="visual-study mt-9" data-visual-study={lessonId}>
      <header className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="m-0 text-[1.3rem] font-black text-[var(--teal)]">اینفوگرافیک تصویری ویس</h2>
          <p className="subtitle">الگوهای جمله‌سازی، لغت‌ها، ترکیب‌ها و مرور فعال</p>
        </div>
        {url ? <a className="visual-study-button" href={url} download={`eteach-${lessonId}-${landscape ? "poster" : page + 1}.png`}>ذخیره تصویر</a> : null}
      </header>
      {study ? (
        <>
          <div className="flex gap-2 my-3">
            <button type="button" className="visual-study-button" aria-pressed={!landscape} onClick={() => setLandscape(false)}>صفحات موبایل</button>
            <button type="button" className="visual-study-button" aria-pressed={landscape} onClick={() => setLandscape(true)}>پوستر افقی</button>
          </div>
          {!landscape && <div className="visual-study-navigation">
            <button type="button" className="visual-study-button" disabled={page === 0} onClick={() => navigate(page - 1)}>قبلی</button>
            <label className="sr-only" htmlFor={`visual-slide-${lessonId}`}>انتخاب تصویر</label>
            <select id={`visual-slide-${lessonId}`} value={page} onChange={event => navigate(Number(event.target.value))}>
              {study.slides.map((slide, index) => <option key={index} value={index}>{index + 1}/{study.slides.length} · {slide.title}</option>)}
            </select>
            <button type="button" className="visual-study-button" disabled={page === study.slides.length - 1} onClick={() => navigate(page + 1)}>بعدی</button>
          </div>}
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="visual-study-image" src={url} width={landscape ? 3072 : 1080} height={landscape ? 2048 : 1920} alt={landscape ? "پوستر افقی" : `تصویر ${page + 1}: ${study.slides[page].title}`} />
          ) : !error ? <div className="visual-study-loading" aria-live="polite">در حال آماده‌سازی تصویر...</div> : null}
          {!landscape && <div className="visual-study-navigation mt-3">
            <button type="button" className="visual-study-button" disabled={page === 0} onClick={() => navigate(page - 1)}>تصویر قبلی</button>
            <span className="font-bold">{page + 1} از {study.slides.length}</span>
            <button type="button" className="visual-study-button" disabled={page === study.slides.length - 1} onClick={() => navigate(page + 1)}>تصویر بعدی</button>
          </div>}
        </>
      ) : !error ? <p className="subtitle">در حال بارگذاری اینفوگرافیک...</p> : null}
      {error ? <div className="memory-card" role="alert"><p>{error}</p><button className="visual-study-button" type="button" onClick={() => { setError(""); setRetry(value => value + 1); }}>تلاش مجدد</button></div> : null}
    </section>
  );
}
