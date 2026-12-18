# DataTable

**Standard table component for the app.** Use this component for all data tables so styling stays consistent (Tailwind standard colors: `gray-50`, `gray-200`, `gray-500`, `gray-900`, `white`).

## Usage

- **Generic (recommended):** `<DataTable<T> data={items} columns={columns} keyExtractor={(x) => x.id} ... />` for list/directory pages.
- **Headers + rows:** `<DataTable headers={[]} rows={[][]} ... />` when you need full control over cell content.

Import from `@/components/molecules/DataTable` or `../components/molecules/DataTable`.

## Viewport scroll (default)

`DataTable` scrolls vertically with a viewport-based max height (`--pl-table-scroll-height`) and a sticky header. Override with `maxHeight` or disable with `viewportScroll={false}`.

For raw HTML tables use `TableScrollWrapper` (same scroll behaviour). In modals use `modal` prop or `PL_TABLE_SCROLL_HEIGHT_MODAL`.
