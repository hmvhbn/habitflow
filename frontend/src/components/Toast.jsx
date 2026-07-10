import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import Icon from "./Icon.jsx";

/* Global toast feedback. useToast() returns a push(message, opts) function.
   Without a ToastProvider ancestor it no-ops, so components stay renderable
   in isolation (tests) without wiring the provider. */
const ToastContext = createContext(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  return ctx ? ctx.push : NOOP;
}
const NOOP = () => {};

const TONE_ICON = { success: "check", error: "alert", info: "sparkles" };
let seq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((cur) => cur.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) { clearTimeout(timer); timers.current.delete(id); }
  }, []);

  const push = useCallback((message, opts = {}) => {
    if (!message) return;
    const id = ++seq;
    const tone = opts.tone || "success";
    // Keep the newest 4; older toasts drop off the top of the stack.
    setToasts((cur) => [...cur, { id, message, tone, icon: opts.icon || TONE_ICON[tone] }].slice(-4));
    const timer = setTimeout(() => dismiss(id), opts.duration ?? 3400);
    timers.current.set(id, timer);
    return id;
  }, [dismiss]);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone} rise`} role="status">
            <span className="toast-icon"><Icon name={t.icon} size={15} sw={2.4} /></span>
            <span className="toast-msg">{t.message}</span>
            <button className="toast-close" type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <Icon name="x" size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
