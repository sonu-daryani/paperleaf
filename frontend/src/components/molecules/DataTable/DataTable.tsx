'use client'

import React from 'react'
import { cn } from '../../../utils/cn'
import { TablePagination, DEFAULT_PAGE_SIZE_OPTIONS } from '../TablePagination'
import { resolveTableMaxHeight } from './tableLayout'
import { BackdropLoader } from '../../atoms/BackdropLoader'
import {
  backdropHost,
  datatableHost,
  datatableScroll,
  datatableShell,
} from '../../../lib/uiClasses'

type TableCell =
  | React.ReactNode
  | {
      primary: React.ReactNode
      secondary?: React.ReactNode
    }

type PaginationConfig = {
  page: number
  pageSize: number
  total: number
  rowsPerPageOptions?: number[]
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export type ColumnAlignment = 'left' | 'center' | 'right'

export type StickyColumnSpec = {
  /** Column index in the rendered table (includes # when shown). */
  index: number
  left: number
  width: number
}

export interface DataTableProps {
  headers: string[]
  rows: TableCell[][]
  className?: string
  showPagination?: boolean
  pagination?: PaginationConfig
  fullHeight?: boolean
  /** Max height (px or CSS value). Omit with viewportScroll for shell default. */
  maxHeight?: number | string
  /** Use viewport-based scroll height when maxHeight is omitted. Default true. */
  viewportScroll?: boolean
  /** Show row index (#) column. Default true for data tables, set false for form tables. */
  showIndexColumn?: boolean
  /** Per-column text alignment. Length should match headers. */
  columnAlignments?: ColumnAlignment[]
  /** Width (px) for the # column when showIndexColumn is true. Default 48. */
  indexColumnWidth?: number
  /** Optional per-column widths (px or CSS widths). Length should match headers. */
  columnWidths?: (number | string)[]
  /** Optional minimum table width (px). Defaults to 900. */
  minTableWidth?: number
  /** Left-pinned columns (# and/or actions) — positions computed by caller. */
  stickyColumns?: StickyColumnSpec[]
}

/** Column definition for generic DataTable<T> */
export interface Column<T> {
  key: string
  label: string
  align?: ColumnAlignment
  minWidth?: number | string
  render?: (item: T) => React.ReactNode
}

/** Pagination props for generic DataTable<T> (1-based currentPage) */
export interface PaginationProps {
  currentPage: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  pageSizeOptions?: number[]
}

interface GenericDataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  keyExtractor: (item: T) => string | number
  isLoading?: boolean
  emptyMessage?: string
  maxHeight?: number | string
  /** Use viewport-based scroll height when maxHeight is omitted. Default true. */
  viewportScroll?: boolean
  /** Fill parent flex height; table body scrolls, pagination stays visible below. */
  fullHeight?: boolean
  minTableWidth?: number
  pagination?: PaginationProps
  /** Pin # and actions/manage columns on the left while scrolling horizontally. */
  pinActionsLeft?: boolean
}

const renderCellContent = (cell: TableCell, align: ColumnAlignment = 'left') => {
  const alignClass =
    align === 'center' ? 'items-center' : align === 'right' ? 'items-end' : 'items-start'
  const textAlignClass =
    align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'

  if (cell && typeof cell === 'object' && 'primary' in cell) {
    return (
      <div className={`flex flex-col gap-[2px] ${alignClass}`}>
        <span className={`text-[14px] font-medium leading-[1.5] text-gray-900 ${textAlignClass}`}>
          {cell.primary}
        </span>
        {cell.secondary ? (
          <span className={`text-[12px] leading-[1.5] text-gray-500 ${textAlignClass}`}>
            {cell.secondary}
          </span>
        ) : null}
      </div>
    )
  }

  return (
    <span className={`text-[14px] leading-[1.5] text-gray-900 ${textAlignClass}`}>
      {cell}
    </span>
  )
}

const stickyCellStyle = (
  spec: StickyColumnSpec | undefined,
  isHeader: boolean
): React.CSSProperties | undefined => {
  if (!spec) return undefined
  return {
    position: 'sticky',
    left: spec.left,
    zIndex: isHeader ? 5 : 3,
    background: '#fff',
    width: spec.width,
    minWidth: spec.width,
    maxWidth: spec.width,
    boxShadow: '2px 0 4px -2px rgba(15, 23, 42, 0.12)',
  }
}

const DataTableBase: React.FC<DataTableProps> = ({
  headers,
  rows,
  className = '',
  showPagination = false,
  pagination,
  fullHeight = false,
  maxHeight,
  viewportScroll = true,
  showIndexColumn = true,
  columnAlignments,
  indexColumnWidth = 48,
  columnWidths,
  minTableWidth = 900,
  stickyColumns,
}) => {
  const headersWithIndex = showIndexColumn ? ['#', ...headers] : headers

  const total = pagination?.total ?? rows.length
  const page = pagination?.page ?? 0
  const pageSize = pagination?.pageSize ?? (rows.length || 1)
  const rowsPerPageOptions = pagination?.rowsPerPageOptions ?? [...DEFAULT_PAGE_SIZE_OPTIONS]

  const getCellAlignment = (cellIdx: number): ColumnAlignment =>
    columnAlignments?.[cellIdx] ?? 'left'

  const getColumnWidth = (logicalIdx: number): string | number | undefined =>
    columnWidths?.[logicalIdx]

  const stickyByIndex = new Map(
    (stickyColumns ?? []).map((s) => [s.index, s] as const)
  )

  const resolvedMaxHeight = resolveTableMaxHeight(maxHeight, viewportScroll)
  const scrollContainerStyle = resolvedMaxHeight
    ? {
        maxHeight:
          typeof resolvedMaxHeight === 'number' ? `${resolvedMaxHeight}px` : resolvedMaxHeight,
        overflow: 'auto' as const,
      }
    : undefined

  return (
    <div
      className={cn(
        datatableShell,
        fullHeight && 'h-full flex-1',
        className
      )}
    >
      <div
        className={cn(
          datatableScroll,
          fullHeight && 'flex-1 min-h-0'
        )}
        style={scrollContainerStyle}
      >
        <table
          className="table table-bottom-border align-middle mb-0 w-full"
          style={{ minWidth: `${minTableWidth}px` }}
        >
          <thead>
            <tr>
              {headersWithIndex.map((header, idx) => {
                const isIndexCol = showIndexColumn && idx === 0
                const logicalIdx = showIndexColumn ? idx - 1 : idx
                const colWidth = !isIndexCol && logicalIdx >= 0 ? getColumnWidth(logicalIdx) : undefined
                const align = isIndexCol ? 'center' : (columnAlignments?.[logicalIdx] ?? 'left')
                const sticky = stickyByIndex.get(idx)
                return (
                  <th
                    key={`${header}-${idx}`}
                    className={cn(
                      'pl-datatable-th',
                      align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : '',
                      sticky && 'pl-datatable-cell--sticky-left'
                    )}
                    style={{
                      ...(isIndexCol && !sticky && {
                        width: indexColumnWidth,
                        minWidth: indexColumnWidth,
                        maxWidth: indexColumnWidth,
                      }),
                      ...(!isIndexCol && colWidth != null && !sticky
                        ? {
                            width: typeof colWidth === 'number' ? `${colWidth}px` : colWidth,
                            minWidth: typeof colWidth === 'number' ? `${colWidth}px` : colWidth,
                          }
                        : {}),
                      ...stickyCellStyle(sticky, true),
                    }}
                  >
                    {header}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {showIndexColumn && (() => {
                  const sticky = stickyByIndex.get(0)
                  return (
                    <td
                      className={cn(
                        'align-middle text-center',
                        sticky && 'pl-datatable-cell--sticky-left'
                      )}
                      style={{
                        ...(!sticky && {
                          width: indexColumnWidth,
                          minWidth: indexColumnWidth,
                          maxWidth: indexColumnWidth,
                        }),
                        ...stickyCellStyle(sticky, false),
                      }}
                    >
                      {pagination ? rowIdx + 1 + page * pageSize : rowIdx + 1}
                    </td>
                  )
                })()}
                {row.map((cell, cellIdx) => {
                  const tableColIdx = showIndexColumn ? cellIdx + 1 : cellIdx
                  const colWidth = getColumnWidth(cellIdx)
                  const align = getCellAlignment(cellIdx)
                  const sticky = stickyByIndex.get(tableColIdx)
                  return (
                    <td
                      key={cellIdx}
                      className={cn(
                        'align-middle',
                        align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : '',
                        sticky && 'pl-datatable-cell--sticky-left'
                      )}
                      style={{
                        ...(colWidth != null && !sticky
                          ? {
                              width:
                                typeof colWidth === 'number'
                                  ? `${colWidth}px`
                                  : colWidth,
                              minWidth:
                                typeof colWidth === 'number'
                                  ? `${colWidth}px`
                                  : colWidth,
                            }
                          : {}),
                        ...stickyCellStyle(sticky, false),
                      }}
                    >
                      {renderCellContent(cell, getCellAlignment(cellIdx))}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPagination && pagination && total > 0 && (
        <TablePagination
          className="pagination--table mt-2"
          page={page + 1}
          pageSize={pageSize}
          total={total}
          onPageChange={(p) => pagination.onPageChange(p - 1)}
          onPageSizeChange={pagination.onPageSizeChange}
          pageSizeOptions={rowsPerPageOptions}
        />
      )}
    </div>
  )
}

/** Generic DataTable: single table component used app-wide with standard Tailwind colors */
const LEADING_PINNED_KEYS = ['actions', 'manage']

function buildStickyColumns<T>(
  orderedColumns: Column<T>[],
  showIndexColumn: boolean,
  indexColumnWidth: number
): StickyColumnSpec[] {
  const specs: StickyColumnSpec[] = []
  let left = 0
  if (showIndexColumn) {
    specs.push({ index: 0, left: 0, width: indexColumnWidth })
    left += indexColumnWidth
  }
  orderedColumns.forEach((col, i) => {
    if (!LEADING_PINNED_KEYS.includes(col.key)) return
    const w =
      typeof col.minWidth === 'number'
        ? col.minWidth
        : typeof col.minWidth === 'string'
          ? parseInt(col.minWidth, 10) || 110
          : 110
    const tableIdx = showIndexColumn ? i + 1 : i
    specs.push({ index: tableIdx, left, width: w })
    left += w
  })
  return specs
}

function GenericDataTable<T>({
  data,
  columns,
  keyExtractor: _keyExtractor,
  isLoading = false,
  emptyMessage = 'No data',
  maxHeight,
  viewportScroll = true,
  fullHeight = false,
  minTableWidth = 900,
  pagination,
  pinActionsLeft = false,
}: GenericDataTableProps<T>) {
  const orderedColumns = pinActionsLeft
    ? [
        ...LEADING_PINNED_KEYS.map((k) => columns.find((c) => c.key === k)).filter(
          (c): c is Column<T> => c != null
        ),
        ...columns.filter((c) => !LEADING_PINNED_KEYS.includes(c.key)),
      ]
    : columns

  const headers = orderedColumns.map((c) => c.label)
  const columnAlignments = orderedColumns.map((c) => c.align ?? 'left') as ColumnAlignment[]
  const columnWidths = orderedColumns
    .map((c) => c.minWidth)
    .filter((w): w is number | string => w != null)

  const indexColumnWidth = 48
  const stickyColumns = pinActionsLeft
    ? buildStickyColumns(orderedColumns, true, indexColumnWidth)
    : undefined

  const rows: TableCell[][] = data.map((item) =>
    orderedColumns.map((col) =>
      col.render ? col.render(item) : (item as Record<string, unknown>)[col.key] as React.ReactNode
    )
  )

  const paginationConfig: PaginationConfig | undefined = pagination
    ? {
        page: pagination.currentPage - 1,
        pageSize: pagination.pageSize,
        total: pagination.totalItems,
        rowsPerPageOptions: pagination.pageSizeOptions,
        onPageChange: (zeroBasedPage) => pagination.onPageChange(zeroBasedPage + 1),
        onPageSizeChange: pagination.onPageSizeChange,
      }
    : undefined

  if (isLoading && data.length === 0) {
    return (
      <div className={cn(backdropHost, datatableHost)}>
        <BackdropLoader open message="Loading…" minHeight="12rem" />
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="flex items-center justify-center py-12 text-gray-500 text-sm">
          {emptyMessage}
        </div>
      </div>
    )
  }

  return (
    <div className={cn(backdropHost, 'position-relative')}>
      <DataTableBase
        headers={headers}
        rows={rows}
        showPagination={!!pagination}
        pagination={paginationConfig}
        maxHeight={maxHeight}
        viewportScroll={viewportScroll}
        fullHeight={fullHeight}
        showIndexColumn={true}
        columnAlignments={columnAlignments}
        columnWidths={columnWidths.length > 0 ? columnWidths : undefined}
        minTableWidth={minTableWidth}
        indexColumnWidth={indexColumnWidth}
        stickyColumns={stickyColumns}
      />
      <BackdropLoader open={isLoading} message="Loading…" />
    </div>
  )
}

export const DataTable = GenericDataTable
