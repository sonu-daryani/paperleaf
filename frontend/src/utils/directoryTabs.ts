export const DIRECTORY_TABS = [
  { id: 'countries', label: 'Countries', icon: 'ti-world' },
  { id: 'states', label: 'States', icon: 'ti-map-pin' },
  { id: 'zones', label: 'Zones', icon: 'ti-map-2' },
  { id: 'subcentres', label: 'Sub-Centres', icon: 'ti-building' },
  { id: 'branches', label: 'Branches', icon: 'ti-git-branch' },
  { id: 'districts', label: 'Districts', icon: 'ti-map' },
  { id: 'postalcodes', label: 'Postal Codes', icon: 'ti-mail' },
] as const;

export type DirectoryTabId = (typeof DIRECTORY_TABS)[number]['id'];

/** Location master data (Countries, States, Districts, Postal Codes). */
export const LOCATION_TAB_IDS = ['countries', 'states', 'districts', 'postalcodes'] as const satisfies readonly DirectoryTabId[];

/** Directory org structure (Zones, Sub Centre, Branches). */
export const DIRECTORY_ENTITY_TAB_IDS = ['zones', 'subcentres', 'branches'] as const satisfies readonly DirectoryTabId[];

export const LOCATION_TABS = DIRECTORY_TABS.filter((t) =>
  (LOCATION_TAB_IDS as readonly string[]).includes(t.id)
);

export const DIRECTORY_ENTITY_TABS = DIRECTORY_TABS.filter((t) =>
  (DIRECTORY_ENTITY_TAB_IDS as readonly string[]).includes(t.id)
);
