import React from 'react';

// WAWIS 15.12 — klienci po okresie przypomnień SMS: przedłużenie o kolejne 5 lat (rocznice montażu).
// 15.13: drugi przycisk „Przedłuż i wyślij SMS teraz”. 15.14: „Usuń” — bez przedłużenia i bez SMS.
export default function SmsEndedCard({
  pageRows,
  currentPage,
  totalPages,
  totalRows,
  busyKey = '',
  onExtend,
  onDismiss,
  onPageChange,
  onSelectClient,
  onSelectDevice,
}) {
  return (
    <section className="smsDesktopTableCard">
      <div className="tableWrap smsDesktopTableWrap">
        <table className="smsDesktopTable smsDesktopTableCompact smsEndedTableV1513">
          <colgroup>
            <col className="smsDesktopColClientWide" />
            <col className="smsDesktopColModel" />
            <col className="smsDesktopColDate" />
            <col className="smsDesktopColDate" />
            <col className="smsEndedColActionV1513" />
          </colgroup>
          <thead>
            <tr>
              <th>KLIENT</th>
              <th>URZĄDZENIE</th>
              <th>MONTAŻ</th>
              <th>OSTATNIE PRZYPOMNIENIE</th>
              <th>AKCJA</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row.key}>
                <td>
                  <button type="button" className="smsDesktopClientButton smsClientLink" onClick={() => onSelectClient?.(row)}>
                    <strong>{row.client}</strong>
                    {row.addressLine ? <span>{row.addressLine}</span> : null}
                  </button>
                </td>
                <td>
                  <button type="button" className="smsDesktopSerialButton smsDesktopSerialCell" onClick={() => onSelectDevice?.(row)}>
                    <strong>{row.model}</strong>
                    <span>{row.serial_number || '—'}</span>
                  </button>
                </td>
                <td>
                  <div className="smsDesktopDateCell">
                    <strong>{row.formattedInstallationDate}</strong>
                  </div>
                </td>
                <td>
                  <div className="smsDesktopDateCell">
                    <strong>{row.formattedLastDueDate}</strong>
                    <span>{row.statusLabel}</span>
                  </div>
                </td>
                <td>
                  <div className="smsDesktopRowActions smsEndedActionsV1513">
                    {row.canExtend ? (
                      <>
                        <button type="button" className="smsDesktopGhostBtn" disabled={Boolean(busyKey)} onClick={() => onExtend?.(row, { sendNow: false })}>
                          {busyKey === `${row.key}:plain` ? 'Przedłużanie…' : 'Przedłuż o 5 lat'}
                        </button>
                        <button type="button" className="smsDesktopPrimaryBtn" disabled={Boolean(busyKey)} onClick={() => onExtend?.(row, { sendNow: true })}>
                          {busyKey === `${row.key}:now` ? 'Wysyłanie…' : 'Przedłuż i wyślij SMS teraz'}
                        </button>
                      </>
                    ) : (
                      <div className="smsDesktopModelCell">
                        <strong>Nie można przedłużyć</strong>
                        <span>{row.blockReason}</span>
                      </div>
                    )}
                    <button type="button" className="smsDesktopGhostBtn" disabled={Boolean(busyKey)} onClick={() => onDismiss?.(row)}>
                      {busyKey === `${row.key}:dismiss` ? 'Usuwanie…' : 'Usuń'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="smsDesktopEmptyState">Brak klientów po okresie przypomnień.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="smsDesktopTableFooter">
        <div>{totalRows > 0 ? `${(currentPage - 1) * 10 + 1}–${Math.min(totalRows, currentPage * 10)} z ${totalRows}` : '0 z 0'}</div>
        {totalPages > 1 ? (
          <div className="smsDesktopPagination" aria-label="Paginacja klientów po okresie przypomnień">
            <button type="button" className="smsDesktopPaginationBtn" onClick={() => onPageChange(Math.max(1, currentPage - 1))} disabled={currentPage === 1}>‹</button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <button key={page} type="button" className={`smsDesktopPaginationBtn ${page === currentPage ? 'active' : ''}`} onClick={() => onPageChange(page)}>{page}</button>
            ))}
            <button type="button" className="smsDesktopPaginationBtn" onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}>›</button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
