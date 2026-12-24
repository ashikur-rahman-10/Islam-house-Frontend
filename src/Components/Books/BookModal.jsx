import React, { useEffect, useRef } from "react";
import { FaTimes } from "react-icons/fa";
import { confirm } from "../Ui";

// Window for adding / editing an item. Full screen on phones. A click outside does not close it,
// so a half filled form is never lost by accident; closing with unsaved changes asks first.
const BookModal = ({ title, dirtyRef, onClose, children }) => {
    const box = useRef(null);

    useEffect(() => {
        const before = document.activeElement;
        const overflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden"; // the list behind stays where it was
        box.current?.focus();
        return () => {
            document.documentElement.style.overflow = overflow;
            before?.focus?.();
        };
    }, []);

    const close = async () => {
        if (dirtyRef.current && !(await confirm("Close without saving?", "Your changes will be lost.", "Yes, close"))) return;
        onClose();
    };

    return (
        <div className="modal modal-open modal-bottom sm:modal-middle" role="dialog" aria-modal="true" aria-label={title}>
            <div
                ref={box} tabIndex={-1}
                className="modal-box w-full max-w-5xl h-dvh max-h-dvh sm:h-auto sm:max-h-[92dvh] rounded-none sm:rounded-box p-0 flex flex-col outline-none"
                onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented) close(); }}
            >
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-base-300">
                    <h2 className="text-lg min-w-0 truncate">{title}</h2>
                    <button type="button" className="btn btn-sm btn-ghost btn-square" aria-label="Close" onClick={close}>
                        <FaTimes />
                    </button>
                </div>
                <div className="overflow-y-auto overflow-x-hidden min-h-0 flex-1">{children}</div>
            </div>
        </div>
    );
};

export default BookModal;
