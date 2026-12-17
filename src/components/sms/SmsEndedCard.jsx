import React from 'react';

// WAWIS 15.12 — klienci po okresie przypomnień SMS: przedłużenie o kolejne 5 lat (rocznice montażu).
// 15.13: drugi przycisk „Przedłuż i wyślij SMS teraz”. 15.14: „Usuń” — bez przedłużenia i bez SMS.
// 15.15: zaznaczanie wielu i akcje dla zaznaczonych.
// 15.23: wiersz = klient (wszystkie urządzenia pod jednym numerem); przyciski obejmują wszystkie urządzenia.
export default function SmsEndedCard({
  rows = [],
  selectedKeys = [],
  onToggleOne,
  onToggleAll,
  onBulk,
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
  const allChecked = pageRows.length > 0 && pageRows.every((row) => selectedKeys.includes(row.key));
  const selectedRows = rows.filter((row) => selectedKeys.includes(row.key));
  const extendableCount = selectedRows.filter((row) => row.canExtend).length;
  const bulkBusy = Boolean(busyKey);

  return (
    <section className="smsDesktopTableCard">
      {selectedKeys.length > 0 ? (
        <div className="smsDesktopSelectionBar">
          <span>Zaznaczono {selectedKeys.length}{extendableCount < selectedKeys.length ? ` (do przedłużenia: ${extendableCount})` : ''}.</span>
          <div>
            <button type="button" className="smsDesktopGhostBtn" disabled={bulkBusy} onClick={() => onBulk?.('dismiss')}>
              {busyKey === 'bulk:dismiss' ? 'Usuwanie…' : 'Usuń zaznaczone'}
            </button>
            <button type="button" className="smsDesktopGhostBtn" disabled={bulkBusy || extendableCount === 0} onClick={() => onBulk?.('plain')}>
              {busyKey === 'bulk:plain' ? 'Przedłużanie…' : 'Przedłuż zaznaczone'}
            </button>
            <button type="button" className="smsDesktopPrimaryBtn" disabled={bulkBusy || extendableCount === 0} onClick={() => onBulk?.('now')}>
              {busyKey === 'bulk:now' ? 'Wysyłanie…' : 'Przedłuż i wyślij zaznaczone'}
            </button>
          </div>
        </div>
      ) : null}
      <div className="tableWrap smsDesktopTableWrap">
        <table className="smsDesktopTable smsDesktopTableCompact smsEndedTableV1513">
          <colgroup>
            <col className="smsDesktopColCheckbox" />
            <col className="smsDesktopColClientWide" />
            <col className="smsDesktopColModel" />
            <col className="smsDesktopColDate" />
            <col className="smsDesktopColDate" />
            <col className="smsEndedColActionV1513" />
          </colgroup>
          <thead>
            <tr>
              <th className="smsDesktopCheckboxCol">
                <input type="checkbox" checked={allChecked} onChange={(event) => onToggleAll?.(event.target.checked)} aria-label="Zaznacz wszystkich klientów na tej stronie" />
              </th>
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
                <td className="smsDesktopCheckboxCol">
                  <input type="checkbox" checked={selectedKeys.includes(row.key)} onChange={() => onToggleOne?.(row.key)} aria-label={`Zaznacz ${row.client}`} />
                </td>
                <td>
                  <button type="button" className="smsDesktopClientButton smsClientLink" onClick={() => onSelectClient?.(row)}>
                    <strong>{row.client}</strong>
                    {row.addressLine ? <span>{row.addressLine}</span> : null}
                  </button>
                </td>
                <td>
                  <div className="smsEndedDevicesV1523" data-testid="sms-ended-devices">
                    {(row.devices || [row]).map((device) => (
                      <button key={device.key} type="button" className="smsDesktopSerialButton smsDesktopSerialCell" onClick={() => onSelectDevice?.(device)}>
                        <strong>{device.model}</strong>
                        <span>{device.serial_number || '—'}</span>
                      </button>
                    ))}
                  </div>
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
                    {row.blockedDevices?.length ? (
                      <div className="smsEndedBlockedV1523">
                        {row.blockedDevices.map((item) => (
                          <span key={item.key}>Bez przedłużenia: {item.label} — {item.reason}</span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="smsDesktopEmptyState">Brak klientów po okresie przypomnień.</td>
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
