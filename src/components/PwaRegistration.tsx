"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePreferences } from "../lib/use-preferences";
import Modal from "./Modal";

const UPDATE_TIMEOUT_MS = 10000;

export default function PwaRegistration({ hasEditableForm, dialogKey }: { hasEditableForm: boolean; dialogKey: string | null }) {
  const { t } = usePreferences();
  const [updateReady, setUpdateReady] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [dialogTarget, setDialogTarget] = useState<HTMLDialogElement | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const pending = useRef(false);
  const reloading = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let disposed = false;
    let registration: ServiceWorkerRegistration | undefined;
    let watched: ServiceWorker | null = null;
    const inspect = () => {
      if (!disposed) setUpdateReady(Boolean(registration?.waiting && navigator.serviceWorker.controller));
    };
    const watch = () => {
      const worker = registration?.installing ?? registration?.waiting ?? null;
      if (worker !== watched) {
        watched?.removeEventListener("statechange", inspect);
        watched = worker;
        watched?.addEventListener("statechange", inspect);
      }
      inspect();
    };
    const check = () => { if (navigator.onLine) void registration?.update().then(watch).catch(() => {}); };
    const visible = () => { if (document.visibilityState === "visible") check(); };
    const changed = () => {
      if (pending.current && !reloading.current) {
        reloading.current = true;
        if (timer.current) clearTimeout(timer.current);
        window.location.reload();
      } else inspect();
    };
    navigator.serviceWorker.addEventListener("controllerchange", changed);
    void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(result => {
      if (disposed) return;
      registration = result;
      registrationRef.current = result;
      registration.addEventListener("updatefound", watch);
      watch();
      check();
    }).catch(() => { /* Unsupported storage/network must not interrupt the local-first app. */ });
    const interval = window.setInterval(check, 60 * 60 * 1000);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", visible);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      if (timer.current) clearTimeout(timer.current);
      pending.current = false;
      registrationRef.current = null;
      navigator.serviceWorker.removeEventListener("controllerchange", changed);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", visible);
      registration?.removeEventListener("updatefound", watch);
      watched?.removeEventListener("statechange", inspect);
    };
  }, []);

  useEffect(() => {
    if (!dialogKey) return;
    const frame = requestAnimationFrame(() => setDialogTarget(document.querySelector<HTMLDialogElement>("dialog[open]")));
    return () => cancelAnimationFrame(frame);
  }, [dialogKey]);

  function applyUpdate() {
    const worker = registrationRef.current?.waiting;
    setConfirming(false);
    if (!worker) { setFailed(true); return; }
    pending.current = true;
    setFailed(false);
    setUpdating(true);
    timer.current = setTimeout(() => {
      pending.current = false;
      setUpdating(false);
      setFailed(true);
    }, UPDATE_TIMEOUT_MS);
    try { worker.postMessage({ type: "SKIP_WAITING" }); }
    catch {
      clearTimeout(timer.current);
      pending.current = false;
      setUpdating(false);
      setFailed(true);
    }
  }

  const notice = updateReady || failed || updating ? <div className="pwa-update" role="status" aria-live="polite" aria-atomic="true">
    <p>{t(updating ? "Оновлюємо Hundred…" : "Доступна нова версія Hundred")}</p>
    <button type="button" disabled={updating} onClick={() => hasEditableForm ? setConfirming(true) : applyUpdate()}>{t("Оновити зараз")}</button>
    {failed && <p className="pwa-update-error">{t("Не вдалося застосувати оновлення. Спробуй ще раз або перезапусти Hundred.")}</p>}
  </div> : null;
  return <>
    {dialogKey && dialogTarget?.isConnected ? createPortal(notice, dialogTarget) : notice}
    {confirming && <Modal title={t("Оновити Hundred?")} onClose={() => setConfirming(false)}>
      <p className="text-sm leading-relaxed text-neutral-300">{t("Застосунок буде перезавантажено. Незбережені зміни у відкритій формі буде втрачено.")}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" data-dialog-initial-focus onClick={() => setConfirming(false)} className="rounded-2xl border border-white/15 px-4 py-3 text-sm">{t("Залишитися")}</button>
        <button type="button" className="primary-button" onClick={applyUpdate}>{t("Оновити")}</button>
      </div>
    </Modal>}
  </>;
}
