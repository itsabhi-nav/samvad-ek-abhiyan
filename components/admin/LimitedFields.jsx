"use client";

import { useLayoutEffect, useRef, useState } from "react";

function Counter({ value, max }) {
  const n = String(value ?? "").length;
  const over = n > max;
  return (
    <span className={`admin-count${over ? " is-over" : ""}`}>
      {n.toLocaleString("en-IN")} / {max.toLocaleString("en-IN")}
    </span>
  );
}

function autoGrow(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 2}px`;
}

export function LimitedInput({
  name,
  defaultValue = "",
  max = 300,
  type = "text",
  placeholder,
  required = false,
  autoComplete,
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <span className="admin-limited">
      <input
        type={type}
        name={name}
        value={value}
        maxLength={max}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => setValue(e.target.value)}
      />
      <Counter value={value} max={max} />
    </span>
  );
}

export function LimitedTextarea({
  name,
  defaultValue = "",
  max = 20000,
  placeholder,
  required = false,
  rows = 3,
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const ref = useRef(null);

  useLayoutEffect(() => {
    autoGrow(ref.current);
  }, [value]);

  return (
    <span className="admin-limited">
      <textarea
        ref={ref}
        name={name}
        value={value}
        maxLength={max}
        required={required}
        placeholder={placeholder}
        rows={rows}
        onChange={(e) => setValue(e.target.value)}
      />
      <Counter value={value} max={max} />
    </span>
  );
}

// One label with Hindi and English inputs side by side.
export function LimitedBilingual({
  name,
  values,
  max = 300,
  multiline = false,
  placeholderHi,
  placeholderEn,
}) {
  const hi = values?.hi ?? "";
  const en = values?.en ?? "";
  return (
    <div className="admin-row">
      <label>
        Hindi
        {multiline ? (
          <LimitedTextarea
            name={`${name}.hi`}
            defaultValue={hi}
            max={max}
            placeholder={placeholderHi}
          />
        ) : (
          <LimitedInput
            name={`${name}.hi`}
            defaultValue={hi}
            max={max}
            placeholder={placeholderHi}
          />
        )}
      </label>
      <label>
        English
        {multiline ? (
          <LimitedTextarea
            name={`${name}.en`}
            defaultValue={en}
            max={max}
            placeholder={placeholderEn}
          />
        ) : (
          <LimitedInput
            name={`${name}.en`}
            defaultValue={en}
            max={max}
            placeholder={placeholderEn}
          />
        )}
      </label>
    </div>
  );
}

export { Counter };
