/**
 * Vendors management (HQ only) – 3rd party vendors for requisitions.
 */
import { useState, useEffect, useCallback } from 'react';
import { Button } from '../components/atoms/Button';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { TableRowActions } from '../components/molecules/TableRowActions';
import { Alert } from '../components/molecules/Alert';
import { Chip } from '../components/atoms/Chip';
import { Modal, ModalFooterButtons } from '../components/molecules/Modal';
import { FieldController } from '../components/molecules/FieldController';
import { PermissionGuard } from '../components/PermissionGuard';
import { PageHeader } from '../components/page-layout';
import { VENDOR_PERMISSIONS } from '../utils/permissions';
import {
  getVendors,
  createVendor,
  updateVendor,
  deleteVendor,
  type Vendor,
  type VendorCreate,
} from '../services/vendorsApi';

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString();
  } catch {
    return s;
  }
}

type FormState = {
  code: string;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  remarks: string;
  status: string;
};

const emptyForm: FormState = {
  code: '',
  name: '',
  contact_person: '',
  phone: '',
  email: '',
  address: '',
  remarks: '',
  status: 'active',
};

export const VendorsPage = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showFormModal, setShowFormModal] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getVendors({ page, limit: pageSize });
      setVendors(res.items ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(res.total_pages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load vendors');
      setVendors([]);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setFormMode('create');
    setEditingVendor(null);
    setForm(emptyForm);
    setShowFormModal(true);
  };

  const openEdit = (v: Vendor) => {
    setFormMode('edit');
    setEditingVendor(v);
    setForm({
      code: v.code ?? '',
      name: v.name ?? '',
      contact_person: v.contact_person ?? '',
      phone: v.phone ?? '',
      email: v.email ?? '',
      address: v.address ?? '',
      remarks: v.remarks ?? '',
      status: v.status ?? 'active',
    });
    setShowFormModal(true);
  };

  const handleFormSubmit = async () => {
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    setFormSubmitting(true);
    try {
      if (formMode === 'create') {
        const payload: VendorCreate = {
          code: form.code.trim() || undefined,
          name: form.name.trim(),
          contact_person: form.contact_person.trim() || undefined,
          phone: form.phone.trim() || undefined,
          email: form.email.trim() || undefined,
          address: form.address.trim() || undefined,
          remarks: form.remarks.trim() || undefined,
          status: form.status || 'active',
        };
        await createVendor(payload);
      } else if (editingVendor) {
        await updateVendor(editingVendor.id, {
          code: form.code.trim() || undefined,
          name: form.name.trim(),
          contact_person: form.contact_person.trim() || undefined,
          phone: form.phone.trim() || undefined,
          email: form.email.trim() || undefined,
          address: form.address.trim() || undefined,
          remarks: form.remarks.trim() || undefined,
          status: form.status || 'active',
        });
      }
      setShowFormModal(false);
      setEditingVendor(null);
      setForm(emptyForm);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save vendor');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (deleteId == null) return;
    setDeleteLoading(true);
    try {
      await deleteVendor(deleteId);
      setDeleteId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete vendor');
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: Column<Vendor>[] = [
    { key: 'code', label: 'Code', render: (v) => v.code || '—' },
    { key: 'name', label: 'Name' },
    { key: 'contact_person', label: 'Contact Person', render: (v) => v.contact_person || '—' },
    { key: 'phone', label: 'Phone', render: (v) => v.phone || '—' },
    { key: 'email', label: 'Email', render: (v) => v.email || '—' },
    {
      key: 'status',
      label: 'Status',
      render: (v) => (
        <Chip
          size="small"
          color={v.status === 'active' ? 'success' : 'default'}
          variant="filled"
          label={v.status}
        />
      ),
    },
    { key: 'created_at', label: 'Created', render: (v) => formatDate(v.created_at) },
    {
      key: 'actions',
      label: 'Actions',
      render: (v) => (
        <TableRowActions
          editPermission={VENDOR_PERMISSIONS.WRITE}
          deletePermission={VENDOR_PERMISSIONS.DELETE}
          onEdit={() => openEdit(v)}
          onDelete={() => setDeleteId(v.id)}
        />
      ),
    },
  ];

  return (
    <PermissionGuard permission={VENDOR_PERMISSIONS.READ} redirectToAccessDenied>
      <div className="container mx-auto py-6 px-4">
        <PageHeader
          className="mb-6"
          title="Vendors (3rd Party)"
          subtitle="Manage vendors for HQ requisitions from external parties. HQ only."
          actions={
            <PermissionGuard permission={VENDOR_PERMISSIONS.WRITE}>
              <Button color="primary" onClick={openCreate}>
                <i className="ti ti-plus mr-2" />
                Add Vendor
              </Button>
            </PermissionGuard>
          }
        />

        {error && <Alert message={error} className="mb-4" />}

        <DataTable
          data={vendors}
          columns={columns}
          isLoading={loading}
          emptyMessage="No vendors found"
          keyExtractor={(v) => String(v.id)}
          pagination={{
            currentPage: page,
            totalPages: totalPages,
            totalItems: total,
            pageSize,
            onPageChange: setPage,
            onPageSizeChange: (newSize) => {
              setPageSize(newSize);
              setPage(1);
            },
            pageSizeOptions: PAGE_SIZE_OPTIONS,
          }}
        />

        <Modal
          isOpen={showFormModal}
          onClose={() => {
            setShowFormModal(false);
            setEditingVendor(null);
            setForm(emptyForm);
          }}
          title={formMode === 'create' ? 'Add Vendor' : 'Edit Vendor'}
          footer={
            <ModalFooterButtons
              onCancel={() => {
                setShowFormModal(false);
                setEditingVendor(null);
                setForm(emptyForm);
              }}
              onConfirm={handleFormSubmit}
              confirmLabel={formMode === 'create' ? 'Create' : 'Save'}
              disabled={!form.name.trim() || formSubmitting}
            />
          }
        >
          <div className="space-y-3">
            <FieldController
              name="code"
              label="Code"
              type="text"
              placeholder="Optional"
              value={form.code}
              onChange={(v) => setForm((f) => ({ ...f, code: String(v ?? '') }))}
            />
            <FieldController
              name="name"
              label="Name"
              type="text"
              placeholder="Vendor name"
              required
              value={form.name}
              onChange={(v) => setForm((f) => ({ ...f, name: String(v ?? '') }))}
            />
            <FieldController
              name="contact_person"
              label="Contact Person"
              type="text"
              placeholder="Optional"
              value={form.contact_person}
              onChange={(v) => setForm((f) => ({ ...f, contact_person: String(v ?? '') }))}
            />
            <FieldController
              name="phone"
              label="Phone"
              type="text"
              placeholder="Optional"
              value={form.phone}
              onChange={(v) => setForm((f) => ({ ...f, phone: String(v ?? '') }))}
            />
            <FieldController
              name="email"
              label="Email"
              type="email"
              placeholder="Optional"
              value={form.email}
              onChange={(v) => setForm((f) => ({ ...f, email: String(v ?? '') }))}
            />
            <FieldController
              name="address"
              label="Address"
              type="textarea"
              placeholder="Optional"
              value={form.address}
              onChange={(v) => setForm((f) => ({ ...f, address: String(v ?? '') }))}
            />
            <FieldController
              name="remarks"
              label="Remarks"
              type="textarea"
              placeholder="Optional"
              value={form.remarks}
              onChange={(v) => setForm((f) => ({ ...f, remarks: String(v ?? '') }))}
            />
            <FieldController
              name="status"
              label="Status"
              type="select"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              value={form.status}
              onChange={(v) => setForm((f) => ({ ...f, status: String(v ?? 'active') }))}
            />
          </div>
        </Modal>

        <Modal
          isOpen={deleteId != null}
          onClose={() => setDeleteId(null)}
          title="Delete Vendor"
          size="sm"
          footer={
            <ModalFooterButtons
              onCancel={() => setDeleteId(null)}
              onConfirm={handleDelete}
              confirmLabel="Delete"
              confirmColor="error"
              isLoading={deleteLoading}
            />
          }
        >
          <p className="mb-0">
            {deleteId
              ? `Are you sure you want to delete vendor "${vendors.find((v) => v.id === deleteId)?.name ?? deleteId}"? This action cannot be undone.`
              : ''}
          </p>
        </Modal>
      </div>
    </PermissionGuard>
  );
};
