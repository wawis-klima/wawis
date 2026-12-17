import React from "react";
import { getPushOffBanner } from "../utils/pushOffBanner.js";

// WAWIS 15.32: pasek nad listą montaży, gdy ten telefon nie dostaje powiadomień PUSH (opis w utils/pushOffBanner.js).
// „Włącz” wywołuje to samo co przełącznik „PUSH” w pasku narzędzi (gest użytkownika — wymagany przez iPhone'a).
export default function PushOffBanner({ pushState, busy = false, onEnable }) {
  const banner = getPushOffBanner(pushState);
  if (!banner) return null;
  const canEnable = banner.canEnable && typeof onEnable === "function";
  return (
    <div
      className={`wawisPushOffBanner wawisPushOffBanner-${banner.kind}`}
      role="status"
      aria-live="polite"
      data-testid="push-off-banner"
      data-kind={banner.kind}
    >
      <div className="wawisPushOffBannerText">
        <strong>{banner.title}</strong>
        <span>{banner.text}</span>
      </div>
      {canEnable ? (
        <button
          type="button"
          className="wawisPushOffBannerButton"
          onClick={onEnable}
          disabled={busy}
          data-testid="push-off-banner-enable"
        >
          {busy ? "…" : "Włącz"}
        </button>
      ) : null}
    </div>
  );
}
