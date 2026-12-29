// src/components/SearchSelect.jsx
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";

const MAX_SHOWN = 100;

/**
 * Pick one option by typing. onChange receives the value ("" when cleared).
 * allowCustom also accepts text that is not in the list.
 */
export default function SearchSelect({ label, options = [], value = "", onChange, placeholder = "Select…", required, disabled, allowCustom = false, hint }) {
  const id = useId();
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [active, setActive] = useState(0);

  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const matches = items.filter((o) => o.label.toLowerCase().includes(term.trim().toLowerCase()));
  const shown = matches.slice(0, MAX_SHOWN);
  const selected = items.find((o) => o.value === value)?.label ?? value;

  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  const close = () => { setOpen(false); setTerm(""); setActive(0); };
  const pick = (next) => {
    onChange(next);
    close();
    // Picking an option is an edit too, so a surrounding popup can guard against losing it.
    box.current.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const start = () => { if (!disabled) setOpen(true); };

  const leave = () => {
    if (open && allowCustom && term.trim()) onChange(term.trim());
    close();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return start();
      setActive((i) => Math.max(0, Math.min(shown.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (shown[active]) pick(shown[active].value);
      else if (allowCustom && term.trim()) pick(term.trim());
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  };

  return (
    <div ref={box} onBlur={(e) => !box.current.contains(e.relatedTarget) && leave()}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}{required && <span className="text-danger" aria-hidden> *</span>}
      </label>
      <div className="relative">
        <input
          id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${id}-${active}` : undefined}
          autoComplete="off" disabled={disabled} required={required}
          className="control truncate pr-16" placeholder={open && selected ? selected : placeholder}
          value={open ? term : selected}
          onClick={start} onKeyDown={onKeyDown}
          onChange={(e) => { setOpen(true); setTerm(e.target.value); setActive(0); }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1 text-muted">
          {value && !disabled && (
            <button type="button" onClick={() => pick("")} aria-label={`Clear ${label}`} className="pointer-events-auto rounded p-1 hover:text-ink">
              <X size={14} />
            </button>
          )}
          <ChevronDown size={16} aria-hidden />
        </div>
        {open && (
          <ul id={`${id}-list`} role="listbox" aria-label={label} className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-line bg-surface p-1 text-sm shadow-pop">
            {shown.map((o, i) => (
              <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={o.value === value}
                onMouseDown={(e) => { e.preventDefault(); pick(o.value); }} onMouseMove={() => setActive(i)}
                className={`cursor-pointer rounded-md px-3 py-2 ${i === active ? "bg-sunken" : ""} ${o.value === value ? "font-medium text-brand" : ""}`}>
                {o.label}
              </li>
            ))}
            {!shown.length && (
              <li className="px-3 py-3 text-muted">
                {allowCustom && term.trim() ? `Press Enter to use “${term.trim()}”` : "No matches"}
              </li>
            )}
            {matches.length > MAX_SHOWN && <li className="px-3 py-2 text-xs text-muted">Showing the first {MAX_SHOWN}. Keep typing to narrow it down.</li>}
          </ul>
        )}
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
