import { Link } from 'react-router-dom';

export interface BreadcrumbSegment {
  /** Short label, e.g. "Country (India)" */
  label: string;
  /** If set, segment is a link to this path (usually directory URL with tab + filters). */
  to?: string;
}

type Props = {
  segments: BreadcrumbSegment[];
  className?: string;
};

/**
 * Horizontal breadcrumb for Directory drill-down: Country → State → … → current section.
 *
 * Note: Use a <div role="navigation">, not <nav>. Legacy theme CSS targets `nav` globally
 * (fixed sidebar), which would break layout for any real <nav> in page content.
 */
export const DirectoryBreadcrumb = ({ segments, className = '' }: Props) => {
  if (segments.length === 0) return null;
  return (
    <div
      role="navigation"
      aria-label="Directory path"
      className={`text-sm text-gray-600 mb-4 flex flex-wrap items-center gap-x-1 gap-y-1 w-full ${className}`}
    >
      {segments.map((seg, i) => (
        <span key={`${seg.label}-${i}`} className="inline-flex items-center gap-1">
          {i > 0 && <span className="text-gray-400 mx-0.5" aria-hidden>/</span>}
          {seg.to ? (
            <Link to={seg.to} className="text-blue-600 hover:text-blue-800 hover:underline font-medium">
              {seg.label}
            </Link>
          ) : (
            <span className="text-gray-800 font-semibold">{seg.label}</span>
          )}
        </span>
      ))}
    </div>
  );
};
