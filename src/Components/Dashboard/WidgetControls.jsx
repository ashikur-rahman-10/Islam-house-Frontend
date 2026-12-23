import React from "react";
import { FaArrowDown, FaArrowUp, FaTrash } from "react-icons/fa";

// Shown under a widget while the dashboard is being customised. Buttons (not dragging) so it works by touch.
const WidgetControls = ({ label, first, last, onUp, onDown, onRemove }) => (
    <div className="flex justify-end gap-1">
        <button type="button" className="btn btn-sm btn-square" aria-label={`Move ${label} earlier`} disabled={first} onClick={onUp}>
            <FaArrowUp />
        </button>
        <button type="button" className="btn btn-sm btn-square" aria-label={`Move ${label} later`} disabled={last} onClick={onDown}>
            <FaArrowDown />
        </button>
        <button type="button" className="btn btn-sm btn-error btn-outline" aria-label={`Remove ${label}`} onClick={onRemove}>
            <FaTrash /> Remove
        </button>
    </div>
);

export default WidgetControls;
