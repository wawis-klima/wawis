import React, { useState } from 'react';
import { normalizeSmsPhone } from '../../modules/sms-missing-phone.js';

// WAWIS 15.15 — klienci ze zgodą na SMS bez prawidłowego numeru: wpisanie numeru wprost z listy.
function PhoneForm({ row, busy, disabled, onSave }) {
  const [value, setValue] = useState('');
  const valid = Boolean(normalizeSmsPhone(value));
  return (
    <form
      className="smsMissingPhoneFormV1515"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && !disabled) onSave?.(row, value);
      }}
    >
      <input
        type="tel"
        inputMode="tel"
        className="input"
        placeholder="np. 600 100 200"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={`Numer telefonu: ${row.client}`}
        disabled={disabled}
      />
      <button type="submit" className="smsDesktopPrimaryBtn" disabled={disabled || !valid}>{busy ? 'Zapisywanie…' : 'Zapisz'}</button>
    </form>
  );
}

export default function SmsMissingPhoneCard({ pageRows, currentPage, totalPages, totalRows, busyKey = '', onSave, onPageChange, onSelectClient, onSelectDevice }) {
  return (
    <section className="smsDesktopTableCard">
      <div className="tableWrap smsDesktopTableWrap">
        <table className="smsDesktopTable smsDesktopTableCompact smsMissingPhoneTableV1515">
          <colgroup>
            <col className="smsDesktopColClientWide" />
            <col className="smsDesktopColModel" />
            <col className="smsDesktopColDate" />
            <col className="smsDesktopColDate" />
            <col className="smsMissingPhoneColEditV1515" />
          </colgroup>
          <thead>
            <tr>
              <th>KLIENT</th>
              <th>URZĄDZENIE</th>
              <th>PRZYPOMNIENIE</th>
              <th>OBECNY NUMER</th>
              <th>NUMER DO SMS</th>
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
                    <strong>{row.formattedNextDueDate}</strong>
                    <span>{row.statusLabel}</span>
                  </div>
                </td>
                <td>
                  <div className="smsDesktopDateCell">
                    <strong>{row.currentPhone || 'brak'}</strong>
                    <span>{row.currentPhone ? 'nieprawidłowy' : 'nie wpisano'}</span>
                  </div>
                </td>
                <td>
                  <PhoneForm row={row} busy={busyKey === row.key} disabled={Boolean(busyKey)} onSave={onSave} />
                </td>
              </tr>
            ))}
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="smsDesktopEmptyState">Wszyscy klienci ze zgodą na SMS mają prawidłowy numer.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="smsDesktopTableFooter">
        <div>{totalRows > 0 ? `${(currentPage - 1) * 10 + 1}–${Math.min(totalRows, currentPage * 10)} z ${totalRows}` : '0 z 0'}</div>
        {totalPages > 1 ? (
          <div className="smsDesktopPagination" aria-label="Paginacja klientów bez numeru telefonu">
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
