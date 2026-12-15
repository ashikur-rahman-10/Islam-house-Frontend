import React from "react";

// Button with its own spinner. While `loading` it is disabled, so it cannot be clicked twice.
const LoadingButton = ({ loading = false, loadingText, children, className = "btn btn-primary", disabled, ...rest }) => {
    return (
        <button className={`${className} allow-while-saving`} disabled={loading || disabled} aria-busy={loading} {...rest}>
            {loading && <span className="loading loading-spinner loading-sm" />}
            {loading && loadingText ? loadingText : children}
        </button>
    );
};

export default LoadingButton;
