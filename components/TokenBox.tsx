"use client";

import { useEffect, useState } from "react";
import { getToken, setToken } from "@/lib/progress-store";

export function TokenBox({ onSaved }: { onSaved: () => void }) {
  const [value, setValue] = useState("");
  const [configured, setConfigured] = useState(false);
  useEffect(() => { setConfigured(!!getToken()); }, []);

  function save() {
    setToken(value);
    setConfigured(!!value.trim());
    setValue("");
    onSaved();
  }

  return (
    <section className="card p-3.5">
      <h2 className="m-0 text-[1.05rem] font-black">ذخیره روی گیت‌هاب</h2>
      <p className="subtitle">{configured ? "توکن روی این دستگاه تنظیم شده است." : "برای همگام‌سازی گوشی و کامپیوتر، یک توکن Fine-grained با دسترسی Contents: Read and write به مخزن zaban وارد کن."}</p>
      <input type="password" value={value} onChange={(event) => setValue(event.target.value)}
        placeholder="GitHub token" className="mt-3 w-full rounded-xl bg-[var(--paper)] border border-[var(--line)] px-3 py-3 text-[15px]" />
      <button className="mt-3 rounded-xl bg-[var(--teal)] text-[#fff8ec] font-black px-4 py-3" onClick={save}>
        {value.trim() ? "ذخیره توکن روی این دستگاه" : "حذف توکن از این دستگاه"}
      </button>
      <p className="subtitle">{configured ? "پیشرفت از طریق GitHub همگام می‌شود." : "پیشرفت روی این دستگاه ذخیره می‌شود."}</p>
    </section>
  );
}