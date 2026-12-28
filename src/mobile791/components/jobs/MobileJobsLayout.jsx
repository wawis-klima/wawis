import { getCustomerCardDisplayName } from "../../../utils/customerCardDisplayName.js";
import { lazy } from "../../../modules/lazy-safe.jsx";
import "../../styles/mobile-job-card-name-v1292.css";
import React, { useEffect, useRef, useState } from "react";
import { APP_VERSION } from "../../version";
import { IconFilter, IconMoon, IconPlus, IconSun } from "../ui";
import { currentTheme, toggleTheme } from "../../../modules/theme.js";
import { getBadgeColorClass, getJobDisplayAddress, getJobTypeClass, getJobTypeLabel, getViewerNames, renderInitialBadges } from "../../utils/jobHelpers.jsx";
import JobsPagination from "./JobsPagination.jsx";
import SwipeableJobCard from "./SwipeableJobCard.jsx";
import "./swipeable-job-card.css";
import "./mobile-interactions-v1307.css";
import InlineJobDetailsMotion from "./InlineJobDetailsMotion.jsx";
import PendingDeviceDraftsBar from "../devices/PendingDeviceDraftsBar.jsx";
import AdminUserMenu from "./AdminUserMenu.jsx";
import WorkTimeClockButton from "./WorkTimeClockButton.jsx";
import PhotoSyncStatus from "../PhotoSyncStatus.jsx";
import OfflineBanner from "../OfflineBanner.jsx";

const MobileDiagnosticsPanel = lazy(() => import("../diagnostics/MobileDiagnosticsPanel.jsx"));

function getProfileInitials(profile) {
  const fullName = String(profile?.full_name || "").trim();
  if (fullName) {
    const parts = fullName.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
  }
  const email = String(profile?.email || "").trim();
  return email ? email.slice(0, 2).toUpperCase() : "U";
}

function getJobListDate(job) {
  return String(job?.status || "") === "Zakończone" ? job?.completed_at : job?.installation_date;
}

export default function MobileJobsLayout({
  isAdmin,
  diagnosticsOpen = false,
  setDiagnosticsOpen = () => {},
  openAddJob,
  refreshAll,
  sessionUser,
  logout,
  onOpenWorkTime = null,
  supabase = null,
  query,
  setQuery,
  profile,
  showAssignedJobsOnly,
  toggleAssignedJobsOnly,
  pushControl,
  pushBanner = null,
  photoSyncStatus,
  retryPhotoUpload,
  retryAllPhotoUploads,
  retryOfflineOperation,
  discardOfflineOperation,
  discardQueuedPhoto,
  statuses,
  jobs,
  normalizeStatusFn,
  statusButtonConfig,
  desktopStatusFilter,
  setDesktopStatusFilter,
  visibleJobs,
  pagedVisibleJobs,
  jobsPageSize,
  jobsCurrentPage,
  jobsTotalPages,
  setJobsPage,
  selectedJob,
  setSelectedJob,
  inlineDetailsPanel = null,
  formatDate,
  profiles,
  onQuickNameplates = () => {},
  onQuickProtocol = () => {},
  onSaveDeviceDraft = null,
  onSaveProtocolDraft = null,
}) {
  const jobsPageRows = pagedVisibleJobs || visibleJobs;
  const [filterOpen, setFilterOpen] = useState(Boolean(query));
  const [swipedJob, setSwipedJob] = useState({ id: "", side: "" });
  const filterInputRef = useRef(null);
  const jobCardRefs = useRef(new Map());
  const pendingScrollJobIdRef = useRef("");
  // Remember the previous inline details tree while the exit animation runs.
  // Without this, setSelectedJob(null) unmounts the panel immediately.
  const lastInlineDetailsRef = useRef(null);
  const [, forceExitCleanup] = useState(0);
  const selectedJobId = String(selectedJob?.id || "");
  if (selectedJobId && inlineDetailsPanel) {
    lastInlineDetailsRef.current = { id: selectedJobId, panel: inlineDetailsPanel };
  }

  useEffect(() => {
    if (selectedJobId || !lastInlineDetailsRef.current) return undefined;
    const closingId = lastInlineDetailsRef.current.id;
    const timer = window.setTimeout(() => {
      if (lastInlineDetailsRef.current?.id === closingId) {
        lastInlineDetailsRef.current = null;
        forceExitCleanup((value) => value + 1);
      }
    }, 590);
    return () => window.clearTimeout(timer);
  }, [selectedJobId]);

  useEffect(() => {
    if (query) setFilterOpen(true);
  }, [query]);

  useEffect(() => { setSwipedJob({ id: "", side: "" }); }, [desktopStatusFilter, query, jobsCurrentPage]);

  useEffect(() => {
    if (!filterOpen) return;
    const timer = window.setTimeout(() => filterInputRef.current?.focus?.(), 40);
    return () => window.clearTimeout(timer);
  }, [filterOpen]);

  useEffect(() => {
    const selectedJobId = String(selectedJob?.id || "");
    if (!selectedJobId || pendingScrollJobIdRef.current !== selectedJobId) return undefined;

    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const selectedCard = jobCardRefs.current.get(selectedJobId);
        pendingScrollJobIdRef.current = "";
        if (!selectedCard?.scrollIntoView) return;

        const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        selectedCard.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      });
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame) window.cancelAnimationFrame(secondFrame);
    };
  }, [selectedJob?.id]);

  // 14.84 (decyzja właściciela 22.11.2026): w nagłówku przełącznik motywu ciemnego zamiast przycisku
  // „Synchronizuj dane”. Dane odświeżają się same (realtime, powrót do aplikacji, powrót internetu),
  // a ręcznie: Diagnostyka → „Odśwież dane” / „Synchronizuj teraz”.
  const [theme, setTheme] = useState(() => currentTheme());
  function handleToggleTheme() {
    let storage = null;
    try { storage = window.localStorage; } catch { storage = null; }
    setTheme(toggleTheme(storage));
  }

  function toggleFilter() {
    if (filterOpen && !query) {
      setFilterOpen(false);
      return;
    }
    setFilterOpen(true);
  }

  function toggleJobDetails(job) {
    setSwipedJob({ id: "", side: "" });
    const clickedJobId = String(job?.id || "");
    const renderedSelectedJobId = String(selectedJob?.id || "");

    // Decyzję o zwinięciu/otwarciu podejmujemy na podstawie karty widocznej
    // w chwili kliknięcia. Nie używamy funkcjonalnego updatera, bo równoległy
    // refresh listy mógł wcześniej podmienić selectedJob i zamknąć nową kartę.
    if (renderedSelectedJobId === clickedJobId) {
      pendingScrollJobIdRef.current = "";
      setSelectedJob(null);
      return;
    }

    pendingScrollJobIdRef.current = clickedJobId;
    setSelectedJob(job);
  }

  return (
    <>
      {/* 14.97: tylko gdy telefon nie ma internetu. */}
      <OfflineBanner userId={profile?.id} />
      <div className={`mobileHeaderV2 wawisCompactHeader ${isAdmin ? "wawisCompactHeaderAdmin mobileHeaderAdmin" : "wawisCompactHeaderWorker mobileHeaderWorker"}`}>
        <div className={`wawisOneLineToolbar ${isAdmin ? "isAdmin" : "isWorker"}`}>
          <button
            type="button"
            className="mobileVersionTag wawisOneLineVersion wawisVersionDiagnosticsButton"
            title="Otwórz diagnostykę aplikacji"
            aria-label={"Wersja aplikacji " + APP_VERSION + " — otwórz diagnostykę"}
            aria-expanded={diagnosticsOpen}
            onClick={() => setDiagnosticsOpen((open) => !open)}
          >v{APP_VERSION}</button>

          <button
            className="mobileActionBtn primary wawisOneLineAction"
            onClick={openAddJob}
            title={isAdmin ? "Dodaj zlecenie" : "Dodaj nowego klienta"}
            aria-label={isAdmin ? "Dodaj zlecenie" : "Dodaj nowego klienta"}
          >
            <IconPlus />
          </button>

          {/* 15.62 (decyzja właściciela 28.12.2026): administrator ma w tym miejscu zegar z „Godzinami”, a tryb ciemny
              i wylogowanie w menu pod inicjałami. U pracownika wszystko zostaje po staremu. */}
          {isAdmin ? (
            <WorkTimeClockButton supabase={supabase} onOpen={onOpenWorkTime} />
          ) : (
            <button
              type="button"
              className="mobileActionBtn wawisOneLineAction wawisThemeToggle"
              onClick={handleToggleTheme}
              title={theme === "dark" ? "Włącz tryb jasny" : "Włącz tryb ciemny"}
              aria-label={theme === "dark" ? "Włącz tryb jasny" : "Włącz tryb ciemny"}
              aria-pressed={theme === "dark"}
              data-testid="theme-toggle"
            >
              {theme === "dark" ? <IconSun /> : <IconMoon />}
            </button>
          )}

          <div className="wawisOneLinePushSlot" aria-label="Powiadomienia push">{pushControl}</div>

          <button
            type="button"
            className={`wawisOneLineFilterButton ${filterOpen || query ? "active" : ""}`}
            title="Filtruj zlecenia"
            aria-label="Filtruj zlecenia"
            aria-expanded={filterOpen}
            onClick={toggleFilter}
          >
            <IconFilter />
          </button>

          {isAdmin ? (
            <AdminUserMenu profile={profile} initials={getProfileInitials(profile)} theme={theme} onToggleTheme={handleToggleTheme} onLogout={logout} />
          ) : (
            <button
              type="button"
              className={`wawisUserInitialsBadge ${getBadgeColorClass(profile.full_name)}`}
              title={`Wyloguj: ${profile.full_name}`}
              aria-label={`Wyloguj użytkownika ${profile.full_name}`}
              onClick={logout}
            >
              {getProfileInitials(profile)}
            </button>
          )}
        </div>

        {/* 15.32: pasek, gdy ten telefon nie dostaje powiadomień PUSH (tylko przy wyłączonym PUSH). */}
        {pushBanner}

        {filterOpen ? (
          <div className="wawisCompactFilterExpanded">
            <IconFilter />
            <input
              ref={filterInputRef}
              className="mobileFilterInput"
              placeholder="Klient, telefon lub adres..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Filtruj klienta, telefon lub adres"
            />
            <button
              type="button"
              className="wawisCompactFilterClose"
              onClick={() => {
                setQuery("");
                setFilterOpen(false);
              }}
              aria-label="Zamknij filtr"
              title="Zamknij filtr"
            >
              ×
            </button>
          </div>
        ) : null}

        {/* 13.72: po powrocie internetu — „Zapisz teraz” dla urządzeń wpisanych bez internetu. */}
        {onSaveDeviceDraft ? <PendingDeviceDraftsBar jobs={jobs} onSaveNow={onSaveDeviceDraft} onSaveProtocolNow={onSaveProtocolDraft} /> : null}

        {/* 13.65: Centrum synchronizacji („Synchronizuj teraz”) także dla administratora.
            13.67: na liście montaży tylko przy problemie; w Diagnostyce zawsze. */}
        <PhotoSyncStatus
          hideWhenHealthy={!diagnosticsOpen}
          status={photoSyncStatus}
          jobs={jobs}
          onRetryPhoto={retryPhotoUpload}
          onRetryAll={retryAllPhotoUploads}
          onRetryOperation={retryOfflineOperation}
          onDiscardOperation={discardOfflineOperation}
          onDiscardPhoto={discardQueuedPhoto}
          onOpenJob={(jobId) => {
            const targetJob = jobs.find((job) => String(job?.id || "") === String(jobId || ""));
            if (targetJob) setSelectedJob(targetJob);
          }}
        />
      </div>

      {diagnosticsOpen ? (
        <React.Suspense fallback={<div className="muted" role="status">Ładowanie diagnostyki…</div>}>
          <MobileDiagnosticsPanel profile={profile} sessionUser={sessionUser} refreshAll={refreshAll} onSyncNow={retryAllPhotoUploads} selectedJobId={selectedJob?.id || ""} onBack={() => setDiagnosticsOpen(false)} />
        </React.Suspense>
      ) : (
        <>
      <div className="statusButtonsBar" aria-label="Statusy zleceń">
        {statuses.map((status) => {
          const statusCount = jobs.filter((job) => normalizeStatusFn(job.status) === status).length;
          const config = statusButtonConfig[status];
          return (
            <button
              key={status}
              type="button"
              className={`statusActionButton ${config.buttonClass} ${desktopStatusFilter === status ? "activeStatusActionButton" : ""}`}
              onClick={() => setDesktopStatusFilter(status)}
              aria-label={`${status}: ${statusCount}`}
              title={status}
            >
              <span className="statusActionShape">
                <img className="statusActionImage" src={config.imageSrc} alt="" aria-hidden="true" />
                <span className={`statusActionBadge statusActionBadge${status.replace(/[^A-Za-z0-9]/g, "")}`} aria-hidden="true">
                  {statusCount}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mobileJobList">
        {jobsPageRows.map((job) => {
          const isSelected = String(selectedJob?.id || "") === String(job?.id || "");
          return (
            <React.Fragment key={job.id}>
              <SwipeableJobCard job={job} protocolJob={isSelected ? selectedJob : job} isAdmin={isAdmin}
                openSide={swipedJob.id === String(job.id) ? swipedJob.side : ""}
                onOpenLeft={() => setSwipedJob({ id: String(job.id), side: "left" })}
                onOpenRight={() => setSwipedJob({ id: String(job.id), side: "right" })}
                onClose={() => setSwipedJob({ id: "", side: "" })}
                onNameplates={onQuickNameplates}
                onProtocol={onQuickProtocol}
              >
              <div
                ref={(node) => {
                  const jobId = String(job?.id || "");
                  if (node) jobCardRefs.current.set(jobId, node);
                  else jobCardRefs.current.delete(jobId);
                }}
                className={`mobileJobCard ${isSelected ? "activeMobileJobCard" : ""}`}
              >
                <button type="button" className="mobileJobCardButton" onClick={() => toggleJobDetails(job)} aria-expanded={isSelected}>
                  <div className="mobileJobTop">
                    <strong className="mobileJobClient" title={String(job.client || job.title || "Bez klienta")} aria-label={String(job.client || job.title || "Bez klienta")}>{getCustomerCardDisplayName(job.client || job.title || "Bez klienta")}</strong>
                    <span className="mobileJobDate">{getJobListDate(job) ? formatDate(getJobListDate(job)) : (String(job?.status || "") === "Zakończone" ? "Brak daty" : "-")}</span>
                  </div>
                  <div className="mobileJobGrid mobileJobGridSingleField">
                    <div className="mobileJobAddressBlock">
                      <span className="mobileJobLabel">Adres</span>
                      <div className="mobileJobValue mobileJobAddressValue">{getJobDisplayAddress(job) || "Brak adresu"}</div>
                    </div>
                  </div>
                  <div className="mobileJobFooter">
                    <div className="mobileJobBadges">{renderInitialBadges(getViewerNames(job, profiles))}</div>
                    <div className={`jobTypeTag jobTypeTagFooter ${getJobTypeClass(job)}`}>{getJobTypeLabel(job)}</div>
                  </div>
                </button>
              </div>
              </SwipeableJobCard>

              {(isSelected && inlineDetailsPanel) || (!selectedJobId && lastInlineDetailsRef.current?.id === String(job.id)) ? (
                <InlineJobDetailsMotion open={isSelected && Boolean(inlineDetailsPanel)} jobId={String(job.id)}>
                  <div className="mobileInlineJobDetails" data-inline-job-details={job.id}>
                    {isSelected ? inlineDetailsPanel : lastInlineDetailsRef.current?.panel}
                  </div>
                </InlineJobDetailsMotion>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>

      <JobsPagination
        currentPage={jobsCurrentPage}
        totalPages={jobsTotalPages}
        totalRows={visibleJobs.length}
        pageSize={jobsPageSize}
        onPageChange={setJobsPage}
      />
        </>
      )}
    </>
  );
}
