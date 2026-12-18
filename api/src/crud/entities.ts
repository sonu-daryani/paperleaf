import { crudController, CrudConfig } from './crud.factory';

const country = { state: { include: { country: true } } };
const zoneTree = { zone: { include: country } };
const subCentreTree = { subCentre: { include: zoneTree } };

const contact = ['incharge_name', 'incharge_mobile1', 'incharge_mobile2', 'incharge_email'];

export const crudConfigs: CrudConfig[] = [
  {
    prefix: 'locations', route: 'countries', model: 'country', label: 'Country', permission: 'country',
    fields: ['name', 'currency', 'slug', 'status'], required: ['name', 'currency'], search: ['name'],
    duplicate: (d) => (d.name ? { where: { name: d.name }, message: 'Country with this name already exists' } : null),
  },
  {
    prefix: 'locations', route: 'states', model: 'state', label: 'State', permission: 'state',
    fields: ['name', 'slug', 'status'], fks: { country_id: 'country' }, required: ['name', 'country_id'], search: ['name'],
    include: { country: true },
    duplicate: (d) => (d.countryId && d.name ? { where: { countryId: d.countryId, name: d.name }, message: 'State with this name already exists in this country' } : null),
  },
  {
    prefix: 'locations', route: 'districts', model: 'district', label: 'District', permission: 'district',
    fields: ['name', 'slug', 'status'], fks: { state_id: 'state' }, required: ['name', 'state_id'], search: ['name'],
    include: { state: { include: { country: true } } },
    duplicate: (d) => (d.stateId && d.name ? { where: { stateId: d.stateId, name: d.name }, message: 'District with this name already exists in this state' } : null),
  },
  {
    prefix: 'locations', route: 'postal-codes', model: 'postalCode', label: 'Postal code', permission: 'postalcode',
    fields: ['code', 'name', 'slug', 'status'], fks: { district_id: 'district' }, required: ['code', 'district_id'], search: ['code', 'name'],
    include: { district: { include: { state: { include: { country: true } } } } },
    duplicate: (d) => (d.districtId && d.code ? { where: { districtId: d.districtId, code: d.code }, message: 'Postal code already exists in this district' } : null),
  },
  {
    prefix: 'directory', route: 'zones', model: 'zone', label: 'Zone', permission: 'zone',
    fields: ['code', 'name', 'status', ...contact], fks: { state_id: 'state' }, required: ['name', 'state_id'], search: ['name', 'code'],
    include: { state: { include: { country: true } } },
    duplicate: (d) => (d.stateId && d.code ? { where: { stateId: d.stateId, code: d.code }, message: 'Zone with this code already exists in this state' } : null),
  },
  {
    prefix: 'directory', route: 'sub-centres', model: 'subCentre', label: 'Sub-centre', permission: 'subcentre', softDelete: false,
    fields: ['code', 'name', 'username', 'status', ...contact, 'contact_name', 'contact_mobile', 'contact_email', 'address', 'delivery_address', 'dispatch_type', 'remarks', 'pass_status', 'approved_by_finance'],
    fks: { zone_id: 'zone' }, required: ['name', 'zone_id'], search: ['name', 'code'],
    include: zoneTree,
    duplicate: (d) => (d.zoneId && d.code ? { where: { zoneId: d.zoneId, code: d.code }, message: 'Sub-centre with this code already exists in this zone' } : null),
  },
  {
    prefix: 'directory', route: 'branches', model: 'branch', label: 'Branch', permission: 'branch',
    fields: ['code', 'name', 'username', 'status', ...contact, 'contact_name', 'contact_mobile', 'contact_email', 'contact_name2', 'contact_mobile2', 'contact_email2', 'address', 'incharge_address', 'delivery_address', 'dispatch_type', 'sector_status', 'bhawan', 'remarks', 'pass_status', 'approved_by_finance'],
    fks: { sub_centre_id: 'subCentre' }, required: ['name', 'sub_centre_id'], search: ['name', 'code'],
    include: subCentreTree,
    duplicate: (d) => (d.subCentreId && d.code ? { where: { subCentreId: d.subCentreId, code: d.code }, message: 'Branch with this code already exists in this sub-centre' } : null),
  },
];

export const crudControllers = crudConfigs.map(crudController);
