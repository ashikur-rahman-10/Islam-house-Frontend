import React, { useEffect, useRef, useState } from "react";

// A drop-down made for the keyboard. It opens by itself the moment the cursor lands on it, with the current choice highlighted.
//   ↑ ↓  move (the choice is applied straight away)     Enter  choose + go to the next box     Tab  choose + go to the next box
//   Esc  close the list                                    mouse  works as usual
const KeySelect = ({ value, onChange, options, onNext, onPick, className = "", id, ariaLabel, ...rest }) => {
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const btn = useRef(null);
    const mouse = useRef(false);
    const index = Math.max(0, options.findIndex((o) => o.value === value));
    const current = options[index];

    useEffect(() => {
        if (open) setHi(index);
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    const move = (step) => {
        const n = (hi + step + options.length) % options.length;
        setHi(n);
        onChange(options[n].value); // applied live, so leaving with Tab keeps what is shown
    };

    const onKeyDown = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            move(1);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            move(-1);
        } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            onChange(options[hi]?.value ?? value);
            setOpen(false);
            onNext?.(btn.current);
        } else if (e.key === "Escape") {
            if (open) {
                e.preventDefault();
                e.stopPropagation();
                setOpen(false);
            }
        } else if (e.key === " ") {
            e.preventDefault();
            setOpen((o) => !o);
        }
    };

    return (
        <div className="relative">
            <button
                ref={btn}
                id={id}
                {...rest}
                type="button"
                role="combobox"
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-haspopup="listbox"
                className={`select select-bordered select-sm text-left w-full ${className}`}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onMouseDown={() => {
                    mouse.current = document.activeElement === btn.current;
                }}
                onClick={() => {
                    if (mouse.current) setOpen((o) => !o);
                    else setOpen(true);
                }}
                onKeyDown={onKeyDown}
            >
                {current?.label}
            </button>
            {open && (
                <ul role="listbox" className="absolute z-30 left-0 mt-1 min-w-full bg-white border border-base-300 shadow-lg rounded-box p-1">
                    {options.map((o, n) => (
                        <li
                            key={o.value}
                            role="option"
                            aria-selected={n === hi}
                            onMouseEnter={() => setHi(n)}
                            onMouseDown={(e) => {
                                e.preventDefault(); // keep the focus on the box
                                onChange(o.value);
                                onPick?.(o.value); // chosen with the mouse
                                setHi(n);
                                setOpen(false);
                            }}
                            className={`px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${n === hi ? "bg-primary text-primary-content" : ""}`}
                        >
                            {o.label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default KeySelect;
