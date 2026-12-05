import React from "react";

import { DESKTOP_JOBS_TABLE_COLUMNS } from "./desktop-jobs-table.columns.jsx";

export function DesktopJobsTableColGroup() {
  return (
    <colgroup>
      {DESKTOP_JOBS_TABLE_COLUMNS.map((column) => (
        <col
          key={column.key}
          className={column.colClassName}
          data-column={column.key}
          style={{ width: column.width }}
        />
      ))}
    </colgroup>
  );
}

export default function DesktopJobsTableHeader({ toggleSort, getSortLabel, desktopStatusFilter }) {
  return (
    <thead>
      <tr>
        {DESKTOP_JOBS_TABLE_COLUMNS.map((column) => {
          const invoiceView = desktopStatusFilter === "Zakończone" || desktopStatusFilter === "Bez faktury";
          const label = invoiceView && column.key === "date"
            ? (column.completedLabel || column.label)
            : invoiceView && column.invoiceLabel
              ? column.invoiceLabel
              : column.label;

          return (
            <th key={column.key} className={column.headerClassName} data-column={column.key}>
              {column.sortable ? (
                <button
                  type="button"
                  className="sortBtn"
                  onClick={() => toggleSort(column.sortKey)}
                >
                  {getSortLabel(column.sortKey, label)}
                </button>
              ) : (
                label
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}
