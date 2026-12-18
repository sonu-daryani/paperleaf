import type { ReactNode } from 'react';
import { Chip } from '../../../components/atoms/Chip';
import { TableRowActions } from '../../../components/molecules/TableRowActions';
import { cellText } from '../../../utils/tableDisplay';
import type { Column } from '../../../components/molecules/DataTable';
import type { Zone, SubCentre, Branch } from '../../../services/directoryApi';
import { ZONE_PERMISSIONS, SUBCENTRE_PERMISSIONS, BRANCH_PERMISSIONS } from '../../../utils/permissions';

type ActionHandlers<T> = {
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
};

export function zoneDirectoryColumns(
  handlers: ActionHandlers<Zone>,
  nameCell: (zone: Zone) => ReactNode
): Column<Zone>[] {
  return [
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      minWidth: 72,
      render: (zone) => (
        <TableRowActions
          editPermission={ZONE_PERMISSIONS.WRITE}
          deletePermission={ZONE_PERMISSIONS.DELETE}
          onEdit={() => handlers.onEdit(zone)}
          onDelete={() => handlers.onDelete(zone)}
        />
      ),
    },
    { key: 'code', label: 'Code', minWidth: 72, render: (z) => cellText(z.code, 72) },
    { key: 'name', label: 'Name', minWidth: 160, render: nameCell },
    { key: 'stateId', label: 'State', minWidth: 120, render: (z) => cellText(z.state?.name) },
    { key: 'inchargeName', label: 'Zonal Incharge', minWidth: 150, render: (z) => cellText(z.incharge_name) },
    { key: 'inchargeMobile1', label: 'Mobile', minWidth: 130, render: (z) => cellText(z.incharge_mobile1) },
    { key: 'inchargeMobile2', label: 'Alt. Mobile', minWidth: 130, render: (z) => cellText(z.incharge_mobile2) },
    { key: 'inchargeEmail', label: 'Email', minWidth: 180, render: (z) => cellText(z.incharge_email) },
    {
      key: 'status',
      label: 'Status',
      minWidth: 90,
      render: (z) => (
        <Chip size="small" color={z.status === 'active' ? 'success' : 'default'} variant="filled" label={z.status} />
      ),
    },
  ];
}

export function subCentreDirectoryColumns(
  handlers: ActionHandlers<SubCentre>,
  nameCell: (sc: SubCentre) => ReactNode,
  zoneLabel: (sc: SubCentre) => string
): Column<SubCentre>[] {
  return [
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      minWidth: 72,
      render: (sc) => (
        <TableRowActions
          editPermission={SUBCENTRE_PERMISSIONS.WRITE}
          deletePermission={SUBCENTRE_PERMISSIONS.DELETE}
          onEdit={() => handlers.onEdit(sc)}
          onDelete={() => handlers.onDelete(sc)}
        />
      ),
    },
    { key: 'code', label: 'Code', minWidth: 72, render: (sc) => cellText(sc.code, 72) },
    { key: 'name', label: 'Name', minWidth: 160, render: nameCell },
    { key: 'zoneId', label: 'Zone', minWidth: 120, render: (sc) => cellText(zoneLabel(sc)) },
    { key: 'username', label: 'Username', minWidth: 120, render: (sc) => cellText(sc.username) },
    { key: 'inchargeName', label: 'Incharge', minWidth: 140, render: (sc) => cellText(sc.incharge_name) },
    { key: 'inchargeMobile1', label: 'Mobile', minWidth: 130, render: (sc) => cellText(sc.incharge_mobile1) },
    { key: 'inchargeMobile2', label: 'Alt. Mobile', minWidth: 130, render: (sc) => cellText(sc.incharge_mobile2) },
    { key: 'inchargeEmail', label: 'Email', minWidth: 180, render: (sc) => cellText(sc.incharge_email) },
    {
      key: 'status',
      label: 'Status',
      minWidth: 90,
      render: (sc) => (
        <Chip size="small" color={sc.status === 'active' ? 'success' : 'default'} variant="filled" label={sc.status} />
      ),
    },
  ];
}

export function branchDirectoryColumns(
  handlers: ActionHandlers<Branch>,
  subCentreLabel: (b: Branch) => string
): Column<Branch>[] {
  return [
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      minWidth: 72,
      render: (branch) => (
        <TableRowActions
          editPermission={BRANCH_PERMISSIONS.WRITE}
          deletePermission={BRANCH_PERMISSIONS.DELETE}
          onEdit={() => handlers.onEdit(branch)}
          onDelete={() => handlers.onDelete(branch)}
        />
      ),
    },
    { key: 'code', label: 'Code', minWidth: 72, render: (b) => cellText(b.code, 72) },
    { key: 'name', label: 'Branch Name', minWidth: 160, render: (b) => cellText(b.name) },
    { key: 'subCentreId', label: 'Sub-Centre', minWidth: 140, render: (b) => cellText(subCentreLabel(b)) },
    { key: 'username', label: 'Username', minWidth: 120, render: (b) => cellText(b.username) },
    { key: 'inchargeName', label: 'Mukhi Name', minWidth: 140, render: (b) => cellText(b.incharge_name) },
    { key: 'inchargeMobile1', label: 'Mukhi Mobile', minWidth: 130, render: (b) => cellText(b.incharge_mobile1) },
    { key: 'inchargeMobile2', label: 'Mukhi Alt. Mobile', minWidth: 130, render: (b) => cellText(b.incharge_mobile2) },
    { key: 'inchargeEmail', label: 'Mukhi Email', minWidth: 180, render: (b) => cellText(b.incharge_email) },
    { key: 'bhawan', label: 'Bhawan', minWidth: 72, render: (b) => cellText(b.bhawan?.toUpperCase()) },
    {
      key: 'approvedByFinance',
      label: 'Fin. Approved',
      minWidth: 100,
      render: (b) => cellText(b.approved_by_finance?.toUpperCase()),
    },
    { key: 'address', label: 'Branch Address', minWidth: 200, render: (b) => cellText(b.address, 200) },
    { key: 'inchargeAddress', label: 'Mukhi Address', minWidth: 200, render: (b) => cellText(b.incharge_address, 200) },
    { key: 'deliveryAddress', label: 'Delivery Address', minWidth: 200, render: (b) => cellText(b.delivery_address, 200) },
    {
      key: 'status',
      label: 'Status',
      minWidth: 90,
      render: (b) => (
        <Chip size="small" color={b.status === 'active' ? 'success' : 'default'} variant="filled" label={b.status} />
      ),
    },
  ];
}
