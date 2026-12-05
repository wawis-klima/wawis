import React from "react";
import { APP_VERSION } from "../../version";
import { IconFilter, IconPlus } from "../ui";
import DesktopJobsTableHeader, { DesktopJobsTableColGroup } from "../DesktopJobsTableHeader.jsx";
import DesktopJobsTableRow from "../DesktopJobsTableRow.jsx";
import JobsPagination from "./JobsPagination.jsx";
import { DESKTOP_JOBS_TABLE_INVOICE_VIEW_WIDTHS, DESKTOP_JOBS_TABLE_LAYOUT_VARS, isInvoiceStatusView } from "../desktop-jobs-table.columns.jsx";
import { isJobMissingVatInvoice, MISSING_VAT_INVOICE_FILTER } from "../../modules/jobs-selectors.js";
// 14.94: większe ikony statusów i filtr w jednym wierszu z nimi.
import "./desktop-jobs-header-v1494.css";

export default function DesktopJobsLayout({
  statuses,
  jobs,
  normalizeStatusFn,
  statusButtonConfig,
  desktopStatusFilter,
  setDesktopStatusFilter,
  isAdmin,
  openAddJob,
  query,
  setQuery,
  visibleJobs,
  pagedVisibleJobs,
  jobsPageSize,
  jobsCurrentPage,
  jobsTotalPages,
  setJobsPage,
  selectedJob,
  setSelectedJob,
  formatDate,
  toggleSort,
  getSortLabel,
  profiles,
}) {
  // 14.95: DesktopJobsLayout działa tylko na komputerze, a tam administrator ma nagłówek „Montaże”
  // z wersją i „+” (JobsPanel) — wtedy nie powtarzamy ich w wierszu ikon.
  const actionsInPageHeader = Boolean(isAdmin);
  const jobsPageRows = pagedVisibleJobs || visibleJobs;
  // 15.04: w „Zakończone” i „FV” szersza kolumna FV z napisem stanu faktury (suma szerokości bez zmian).
  const invoiceView = isInvoiceStatusView(desktopStatusFilter);
  const tableLayoutVars = invoiceView
    ? {
      ...DESKTOP_JOBS_TABLE_LAYOUT_VARS,
      ...Object.fromEntries(Object.entries(DESKTOP_JOBS_TABLE_INVOICE_VIEW_WIDTHS).map(([key, px]) => [`--desktop-jobs-col-${key}-width`, `${px}px`])),
    }
    : DESKTOP_JOBS_TABLE_LAYOUT_VARS;

  return (
    <>
      <div className="desktopHeaderV2">
        <div className={`desktopHeaderTopRow desktopHeaderTopRowV1494${isAdmin ? " desktopHeaderTopRowV1503" : ""}`}>
          <div className="desktopStatusInlineWrap">
            <div className="desktopStatusInlineInner">
              {statuses.map((status) => {
                const statusCount = jobs.filter((job) => normalizeStatusFn(job.status) === status).length;
                const config = statusButtonConfig[status];
                return (
                  <button
                    key={status}
                    type="button"
                    className={`statusActionButton desktopInlineStatusButton ${config.buttonClass} ${desktopStatusFilter === status ? "activeStatusActionButton" : ""}`}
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
              {/* 15.03 (decyzja właściciela 05.12.2026): piąta ikona „FV” — zakończone montaże bez faktury VAT. */}
              {isAdmin && statusButtonConfig[MISSING_VAT_INVOICE_FILTER] ? (() => {
                const missingCount = jobs.filter((job) => isJobMissingVatInvoice(job, normalizeStatusFn)).length;
                const config = statusButtonConfig[MISSING_VAT_INVOICE_FILTER];
                return (
                  <button
                    key={MISSING_VAT_INVOICE_FILTER}
                    type="button"
                    className={`statusActionButton desktopInlineStatusButton desktopMissingInvoiceButtonV1503 ${config.buttonClass} ${desktopStatusFilter === MISSING_VAT_INVOICE_FILTER ? "activeStatusActionButton" : ""}`}
                    onClick={() => setDesktopStatusFilter(MISSING_VAT_INVOICE_FILTER)}
                    aria-label={`Bez faktury VAT: ${missingCount}`}
                    title="Zakończone bez faktury VAT"
                  >
                    <span className="statusActionShape">
                      <img className="statusActionImage" src={config.imageSrc} alt="" aria-hidden="true" />
                      <span className="statusActionBadge statusActionBadgeBezfaktury" aria-hidden="true">
                        {missingCount}
                      </span>
                    </span>
                  </button>
                );
              })() : null}
            </div>
          </div>

          {/* 14.94 (decyzja właściciela 24.11.2026): filtr w jednym wierszu z ikonami statusów. */}
          <div className="desktopFilterBox desktopFilterBoxV1494">
            <IconFilter />
            <input className="desktopFilterInput" placeholder="Filtruj klienta, telefon..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>

          {/* 14.95: u administratora wersja i „+” są w nagłówku „Montaże” (JobsPanel). */}
          {actionsInPageHeader ? null : (
            <div className="desktopHeaderActionsBox">
              <div className="desktopVersionTag">WERSJA {APP_VERSION}</div>
              {isAdmin ? (
                <button className="desktopActionBtn primary" onClick={openAddJob} title="Dodaj">
                  <IconPlus />
                </button>
              ) : null}
            </div>
          )}
        </div>

      </div>

      <div className="tableWrap">
        <table className={`jobTable desktopJobsTable${invoiceView ? " desktopJobsTableInvoiceViewV1504" : ""}`} style={tableLayoutVars}>
          <DesktopJobsTableColGroup />
          <DesktopJobsTableHeader toggleSort={toggleSort} getSortLabel={getSortLabel} desktopStatusFilter={desktopStatusFilter} />
          <tbody>
            {jobsPageRows.map((job) => (
              <DesktopJobsTableRow
                key={job.id}
                job={job}
                selected={selectedJob?.id === job.id}
                onSelect={setSelectedJob}
                profiles={profiles}
                formatDate={formatDate}
                desktopStatusFilter={desktopStatusFilter}
              />
            ))}
          </tbody>
        </table>
      </div>

      <JobsPagination
        currentPage={jobsCurrentPage}
        totalPages={jobsTotalPages}
        totalRows={visibleJobs.length}
        pageSize={jobsPageSize}
        onPageChange={setJobsPage}
      />
    </>
  );
}
