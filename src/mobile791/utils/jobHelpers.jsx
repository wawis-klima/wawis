import React from "react";
import { STATUSES, normalizeStatus } from "./jobPermissions.js";

export { STATUSES, normalizeStatus } from "./jobPermissions.js";

export function isOlderThan30Days(dateStr) {
  if (!dateStr) return false;
  const createdAt = new Date(dateStr);
  if (Number.isNaN(createdAt.getTime())) return false;
  return Date.now() - createdAt.getTime() >= 30 * 24 * 60 * 60 * 1000;
}

export function getInitials(name) {
  if (!name) return "-";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

// 15.43: repozytorium jest publiczne, więc stałe kolory osób nie trzymają jawnych imion i nazwisk pracowników.
// Kluczem jest skrót personNameHash() (imię i nazwisko małymi literami, pojedyncze spacje). Pozostałe osoby — kolor wyliczany.
export function personNameHash(personKey) {
  const key = String(personKey || "").trim().toLowerCase().replace(/\s+/g, " ");
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

// 14.59: administrator i pierwszy pracownik mieli obaj zielony.
// 14.93 (decyzja właściciela 23.11.2026): administrator (Piotr Wasik) czerwony (jak kółko w górnym pasku),
// drugi pracownik niebieski zamiast różowego — różowy był za bliski czerwonemu.
// 15.72: piąty pracownik szary — wyliczony żółty miał już trzeci pracownik.
const BADGE_COLOR_OVERRIDES_BY_HASH = {
  "7dbe493f": "badgeRed",
  "ce3de7f4": "badgeBlue",
  "16665c9e": "badgeSlate",
};

const BADGE_COLOR_CLASSES = ["badgeBlue", "badgeGreen", "badgeAmber", "badgePurple", "badgePink", "badgeSlate"];

// Kolor dla skrótu osoby: stały (decyzja właściciela) albo wyliczony z tego samego skrótu co przed 15.43.
export function getBadgeColorClassForHash(nameHash) {
  if (!nameHash) return BADGE_COLOR_CLASSES[0];
  return BADGE_COLOR_OVERRIDES_BY_HASH[nameHash] || BADGE_COLOR_CLASSES[parseInt(nameHash, 16) % BADGE_COLOR_CLASSES.length];
}

export function getBadgeColorClass(personKey) {
  if (!String(personKey || "").trim()) return BADGE_COLOR_CLASSES[0];
  return getBadgeColorClassForHash(personNameHash(personKey));
}

export function renderInitialBadges(names) {
  if (!names || names.length === 0) return "-";
  return (
    <div className="initialsRow">
      {names.map((name, index) => (
        <span key={`${name}-${index}`} className={`initialBadge ${getBadgeColorClass(name)}`} title={name}>
          {getInitials(name)}
        </span>
      ))}
    </div>
  );
}

export function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = String(d.getFullYear()).slice(-2);
  return `${day}.${month}.${year}`;
}

export function getJobCity(job) {
  return job.city || job.location?.split(",")[0]?.trim() || "-";
}

export function getJobStreet(job) {
  return job.street || job.location?.split(",").slice(1).join(",").trim() || "-";
}

export function getJobAddress(job) {
  const city = getJobCity(job);
  const street = getJobStreet(job);
  const addressParts = [city, street].filter((part) => part && part !== "-");
  return addressParts.length ? addressParts.join(", ") : "";
}

// Format skrócony wyłącznie dla ekranów mobilnych: pełny adres pozostaje
// bez zmian dla Map Google, protokołu, faktury i zapisu klienta.
export function getJobDisplayAddress(job) {
  const city = String(getJobCity(job) || "").replace(/^\s*\d{2}[-– ]?\d{3}\s*/u, "").trim();
  const street = getJobStreet(job);
  const addressParts = [city, street].filter((part) => part && part !== "-");
  return addressParts.join(", ");
}

export function getGoogleMapsUrl(jobOrAddress) {
  const address = typeof jobOrAddress === "string" ? jobOrAddress.trim() : getJobAddress(jobOrAddress);
  if (!address) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function getJobTypeLabel(job) {
  const normalizedStatus = normalizeStatus(job?.status);

  if (normalizedStatus === "Zakończone") return "Zakończone";
  if (normalizedStatus === "W trakcie") return "W trakcie";
  if (normalizedStatus === "Niezrealizowane") return "Niezrealizowane";
  return "Nowe";
}

export function getJobTypeClass(job) {
  const normalizedStatus = normalizeStatus(job?.status);

  if (normalizedStatus === "Zakończone") return "jobTypeArchive";
  if (normalizedStatus === "W trakcie") return "jobTypeProgress";
  if (normalizedStatus === "Niezrealizowane") return "jobTypeFailed";
  return "jobTypeNew";
}

export function getViewerNames(job = {}, profiles = []) {
  const installerIds = [...new Set(
    (Array.isArray(job.installer_ids)
      ? job.installer_ids
      : [job.main_technician_id, ...(Array.isArray(job.viewers) ? job.viewers.map((viewer) => viewer?.user_id) : [])])
      .map((value) => String(value || '').trim())
      .filter(Boolean),
  )];
  return (profiles || [])
    .filter((profile) => installerIds.includes(String(profile?.id || '')))
    .map((profile) => profile.full_name || profile.email)
    .filter(Boolean);
}
