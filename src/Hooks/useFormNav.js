import { useCallback } from "react";

// Keyboard moves through a form: put data-nav on every box in order.
//   Enter  = next box (the last box saves)      Ctrl+Enter = save from anywhere (use onFormKeyDown on the <form>)
const useFormNav = (formRef) => {
    const list = useCallback(() => [...(formRef.current?.querySelectorAll("[data-nav]") || [])], [formRef]);
    const goNext = useCallback(
        (el) => {
            const all = list();
            const next = all[all.indexOf(el) + 1];
            if (next) {
                next.focus();
                next.select?.();
            } else formRef.current?.requestSubmit();
        },
        [list, formRef]
    );
    const onEnter = useCallback(
        (e) => {
            if (e.key !== "Enter" || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            goNext(e.currentTarget);
        },
        [goNext]
    );
    const onFormKeyDown = useCallback(
        (e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                formRef.current?.requestSubmit();
            }
        },
        [formRef]
    );
    return { list, goNext, onEnter, onFormKeyDown };
};

export default useFormNav;
