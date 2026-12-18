import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FieldController } from '../../../components/molecules/FieldController';
import { Alert } from '../../../components/molecules/Alert';
import {
  zoneCreateSchema,
  zoneUpdateSchema,
  subCentreCreateSchema,
  subCentreUpdateSchema,
  branchCreateSchema,
  branchUpdateSchema,
} from '../../../utils/validationSchemas';
import {
  createZone,
  updateZone,
  createSubCentre,
  updateSubCentre,
  createBranch,
  updateBranch,
  type Zone,
  type ZoneCreate,
  type ZoneUpdate,
  type SubCentre,
  type SubCentreCreate,
  type SubCentreUpdate,
  type Branch,
  type BranchCreate,
  type BranchUpdate,
} from '../../../services/directoryApi';
import type { State } from '../../../services/locationsApi';

function toArray<T>(x: T[] | undefined | null): T[] {
  return Array.isArray(x) ? x : [];
}

// Zone Forms
interface CreateZoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  states: State[];
}

export const CreateZoneModal = ({ isOpen, onClose, onSuccess, states }: CreateZoneModalProps) => {
  const statesList = toArray(states);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<ZoneCreate>({
    resolver: zodResolver(zoneCreateSchema),
    defaultValues: {
      state_id: statesList[0]?.id ?? '',
      name: '',
      code: '',
      status: 'active',
      inchargeName: '',
      inchargeMobile1: '',
      inchargeMobile2: '',
      inchargeEmail: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (isOpen) {
      reset({
        state_id: statesList[0]?.id ?? '',
        name: '',
        code: '',
        status: 'active',
        inchargeName: '',
        inchargeMobile1: '',
        inchargeMobile2: '',
        inchargeEmail: '',
      });
    }
  }, [isOpen, statesList, reset]);

  const onSubmit = async (data: ZoneCreate) => {
    try {
      setLoading(true);
      setError(null);
      await createZone(data);
      reset();
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create zone');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    setError(null);
    onClose();
  };

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Create Zone"
        size="lg"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Create"
            isLoading={loading}
            confirmColor="primary"
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="state_id" type="autocomplete" label="State" options={statesList.map((s) => ({ value: s.id, label: s.name, data: s }))} placeholder="Select State" required />
            <FieldController name="code" type="text" label="Zone Code" placeholder="Optional" />
            <FieldController name="name" type="text" label="Zone Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeName" type="text" label="Zonal Incharge Name" placeholder="Incharge name" />
            <FieldController name="inchargeMobile1" type="text" label="Zonal Incharge Mobile" placeholder="Mobile number" />
            <FieldController name="inchargeEmail" type="text" label="Zonal Incharge Email" placeholder="Email address" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeMobile2" type="text" label="Alternate Mobile" placeholder="Alternate mobile" />
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select Status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditZoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  zone: Zone | null;
  states: State[];
}

export const EditZoneModal = ({ isOpen, onClose, onSuccess, zone, states }: EditZoneModalProps) => {
  const statesList = toArray(states);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<ZoneUpdate>({
    resolver: zodResolver(zoneUpdateSchema),
    defaultValues: {},
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (zone && isOpen) {
      reset({
        state_id: zone.state?.id ?? '',
        code: zone.code || '',
        name: zone.name,
        status: zone.status,
        inchargeName: zone.incharge_name ?? '',
        inchargeMobile1: zone.incharge_mobile1 ?? '',
        inchargeMobile2: zone.incharge_mobile2 ?? '',
        inchargeEmail: zone.incharge_email ?? '',
      });
    }
  }, [zone, isOpen, reset]);

  const onSubmit = async (data: ZoneUpdate) => {
    if (!zone) return;
    try {
      setLoading(true);
      setError(null);
      await updateZone(zone.id, data);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update zone');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset({});
    setError(null);
    onClose();
  };

  if (!zone) return null;

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit Zone"
        size="lg"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Update"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="state_id" type="autocomplete" label="State" options={statesList.map((s) => ({ value: s.id, label: s.name, data: s }))} placeholder="Select State" required />
            <FieldController name="code" type="text" label="Zone Code" placeholder="Optional" />
            <FieldController name="name" type="text" label="Zone Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeName" type="text" label="Zonal Incharge Name" placeholder="Incharge name" />
            <FieldController name="inchargeMobile1" type="text" label="Zonal Incharge Mobile" placeholder="Mobile number" />
            <FieldController name="inchargeEmail" type="text" label="Zonal Incharge Email" placeholder="Email address" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeMobile2" type="text" label="Alternate Mobile" placeholder="Alternate mobile" />
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select Status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};

// Sub-Centre Forms
interface CreateSubCentreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  zones: Zone[];
}

export const CreateSubCentreModal = ({ isOpen, onClose, onSuccess, zones }: CreateSubCentreModalProps) => {
  const zonesList = toArray(zones);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaults: SubCentreCreate = { zone_id: zonesList[0]?.id ?? '', name: '', code: '', username: '', password: '', status: 'active', inchargeName: '', inchargeMobile1: '', inchargeMobile2: '', inchargeEmail: '' };
  const methods = useForm<SubCentreCreate>({ resolver: zodResolver(subCentreCreateSchema), defaultValues: defaults, mode: 'onChange' });
  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => { if (isOpen) reset({ ...defaults, zone_id: zonesList[0]?.id ?? '' }); }, [isOpen, zonesList, reset]);

  const onSubmit = async (data: SubCentreCreate) => {
    try { setLoading(true); setError(null); await createSubCentre(data); reset(); onSuccess(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to create sub-centre'); }
    finally { setLoading(false); }
  };
  const handleClose = () => { reset(); setError(null); onClose(); };

  return (
    <FormProvider {...methods}>
      <Modal isOpen={isOpen} onClose={handleClose} title="Create Sub-Centre" size="lg"
        footer={<ModalFooterButtons onCancel={handleClose} onConfirm={handleSubmit(onSubmit)} confirmLabel="Create" isLoading={loading} disabled={!isValid} />}>
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="zone_id" type="autocomplete" label="Zone" options={zonesList.map((z) => ({ value: z.id, label: z.name, data: z }))} placeholder="Select Zone" required />
            <FieldController name="code" type="text" label="Code" placeholder="Optional" />
            <FieldController name="name" type="text" label="Subcentre Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeName" type="text" label="Incharge Name" />
            <FieldController name="inchargeMobile1" type="text" label="Incharge Mobile" />
            <FieldController name="inchargeEmail" type="text" label="Incharge Email" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeMobile2" type="text" label="Alternate Mobile" />
            <FieldController name="username" type="text" label="Username" />
            <FieldController name="password" type="password" label="Password" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select Status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditSubCentreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  subCentre: SubCentre | null;
  zones: Zone[];
}

export const EditSubCentreModal = ({ isOpen, onClose, onSuccess, subCentre, zones }: EditSubCentreModalProps) => {
  const zonesList = toArray(zones);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<SubCentreUpdate>({ resolver: zodResolver(subCentreUpdateSchema), defaultValues: {}, mode: 'onChange' });
  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (subCentre && isOpen) {
      reset({
        zone_id: subCentre.zone?.id ?? '',
        code: subCentre.code || '',
        name: subCentre.name,
        username: subCentre.username ?? '',
        status: subCentre.status,
        inchargeName: subCentre.incharge_name ?? '',
        inchargeMobile1: subCentre.incharge_mobile1 ?? '',
        inchargeMobile2: subCentre.incharge_mobile2 ?? '',
        inchargeEmail: subCentre.incharge_email ?? '',
      });
    }
  }, [subCentre, isOpen, reset]);

  const onSubmit = async (data: SubCentreUpdate) => {
    if (!subCentre) return;
    try { setLoading(true); setError(null); await updateSubCentre(subCentre.id, data); onSuccess(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to update sub-centre'); }
    finally { setLoading(false); }
  };
  const handleClose = () => { reset({}); setError(null); onClose(); };

  if (!subCentre) return null;

  return (
    <FormProvider {...methods}>
      <Modal isOpen={isOpen} onClose={handleClose} title="Edit Sub-Centre" size="lg"
        footer={<ModalFooterButtons onCancel={handleClose} onConfirm={handleSubmit(onSubmit)} confirmLabel="Update" isLoading={loading} disabled={!isValid} />}>
        {error && <Alert message={error} className="mb-4" />}
        {subCentre.username && <p className="text-sm text-gray-500 mb-3">Username: <strong>{subCentre.username}</strong></p>}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="zone_id" type="autocomplete" label="Zone" options={zonesList.map((z) => ({ value: z.id, label: z.name, data: z }))} placeholder="Select Zone" required />
            <FieldController name="code" type="text" label="Code" placeholder="Optional" />
            <FieldController name="name" type="text" label="Subcentre Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeName" type="text" label="Incharge Name" />
            <FieldController name="inchargeMobile1" type="text" label="Incharge Mobile" />
            <FieldController name="inchargeEmail" type="text" label="Incharge Email" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeMobile2" type="text" label="Alternate Mobile" />
            <FieldController name="password" type="password" label="Password" placeholder="Leave blank to keep current" />
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select Status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};

// Branch Forms
interface CreateBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  subCentres: SubCentre[];
}

export const CreateBranchModal = ({ isOpen, onClose, onSuccess, subCentres }: CreateBranchModalProps) => {
  const subCentresList = toArray(subCentres);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaults: BranchCreate = { sub_centre_id: subCentresList[0]?.id ?? '', name: '', code: '', username: '', password: '', status: 'active', inchargeName: '', inchargeMobile1: '', inchargeMobile2: '', inchargeEmail: '', address: '', inchargeAddress: '', deliveryAddress: '', bhawan: '', approvedByFinance: 'no' };
  const methods = useForm<BranchCreate>({ resolver: zodResolver(branchCreateSchema), defaultValues: defaults, mode: 'onChange' });
  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => { if (isOpen) reset({ ...defaults, sub_centre_id: subCentresList[0]?.id ?? '' }); }, [isOpen, subCentresList, reset]);

  const onSubmit = async (data: BranchCreate) => {
    try { setLoading(true); setError(null); await createBranch(data); reset(); onSuccess(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to create branch'); }
    finally { setLoading(false); }
  };
  const handleClose = () => { reset(); setError(null); onClose(); };

  return (
    <FormProvider {...methods}>
      <Modal isOpen={isOpen} onClose={handleClose} title="Create Branch" size="lg"
        footer={<ModalFooterButtons onCancel={handleClose} onConfirm={handleSubmit(onSubmit)} confirmLabel="Create" isLoading={loading} disabled={!isValid} />}>
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="sub_centre_id" type="autocomplete" label="Sub-Centre" options={subCentresList.map((sc) => ({ value: sc.id, label: sc.name, data: sc }))} placeholder="Select Sub-Centre" required />
            <FieldController name="code" type="text" label="Code" placeholder="Optional" />
            <FieldController name="name" type="text" label="Branch Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeName" type="text" label="Mukhi Name" />
            <FieldController name="inchargeMobile1" type="text" label="Mukhi Mobile" />
            <FieldController name="inchargeEmail" type="text" label="Mukhi Email" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeMobile2" type="text" label="Mukhi Alternate Mobile" />
            <FieldController name="bhawan" type="autocomplete" label="Bhawan" options={[{ value: 'yes', label: 'YES' }, { value: 'no', label: 'NO' }]} placeholder="Select" />
            <FieldController name="approvedByFinance" type="autocomplete" label="Approved By Finance" options={[{ value: 'yes', label: 'YES' }, { value: 'no', label: 'NO' }]} placeholder="Select" />
          </div>
          <FieldController name="address" type="textarea" label="Branch/Bhawan Address" />
          <div className="pl-form-grid pl-form-grid--2col">
            <FieldController name="inchargeAddress" type="textarea" label="Mukhi Address" />
            <FieldController name="deliveryAddress" type="textarea" label="Delivery Address" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="username" type="text" label="Username" />
            <FieldController name="password" type="password" label="Password" />
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select Status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  branch: Branch | null;
  subCentres: SubCentre[];
}

export const EditBranchModal = ({ isOpen, onClose, onSuccess, branch, subCentres }: EditBranchModalProps) => {
  const subCentresList = toArray(subCentres);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<BranchUpdate>({ resolver: zodResolver(branchUpdateSchema), defaultValues: {}, mode: 'onChange' });
  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (branch && isOpen) {
      reset({
        sub_centre_id: branch.sub_centre?.id ?? '',
        code: branch.code || '',
        name: branch.name,
        status: branch.status,
        inchargeName: branch.incharge_name ?? '',
        inchargeMobile1: branch.incharge_mobile1 ?? '',
        inchargeMobile2: branch.incharge_mobile2 ?? '',
        inchargeEmail: branch.incharge_email ?? '',
        address: branch.address ?? '',
        inchargeAddress: branch.incharge_address ?? '',
        deliveryAddress: branch.delivery_address ?? '',
        bhawan: branch.bhawan ?? '',
        approvedByFinance: branch.approved_by_finance ?? 'no',
      });
    }
  }, [branch, isOpen, reset]);

  const onSubmit = async (data: BranchUpdate) => {
    if (!branch) return;
    try { setLoading(true); setError(null); await updateBranch(branch.id, data); onSuccess(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to update branch'); }
    finally { setLoading(false); }
  };
  const handleClose = () => { reset({}); setError(null); onClose(); };

  if (!branch) return null;

  return (
    <FormProvider {...methods}>
      <Modal isOpen={isOpen} onClose={handleClose} title="Edit Branch" size="lg"
        footer={<ModalFooterButtons onCancel={handleClose} onConfirm={handleSubmit(onSubmit)} confirmLabel="Update" isLoading={loading} disabled={!isValid} />}>
        {error && <Alert message={error} className="mb-4" />}
        {branch.username && <p className="text-sm text-gray-500 mb-3">Username: <strong>{branch.username}</strong></p>}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="sub_centre_id" type="autocomplete" label="Sub-Centre" options={subCentresList.map((sc) => ({ value: sc.id, label: sc.name, data: sc }))} placeholder="Select Sub-Centre" required />
            <FieldController name="code" type="text" label="Code" placeholder="Optional" />
            <FieldController name="name" type="text" label="Branch Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeName" type="text" label="Mukhi Name" />
            <FieldController name="inchargeMobile1" type="text" label="Mukhi Mobile" />
            <FieldController name="inchargeEmail" type="text" label="Mukhi Email" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="inchargeMobile2" type="text" label="Mukhi Alternate Mobile" />
            <FieldController name="bhawan" type="autocomplete" label="Bhawan" options={[{ value: 'yes', label: 'YES' }, { value: 'no', label: 'NO' }]} placeholder="Select" />
            <FieldController name="approvedByFinance" type="autocomplete" label="Approved By Finance" options={[{ value: 'yes', label: 'YES' }, { value: 'no', label: 'NO' }]} placeholder="Select" />
          </div>
          <FieldController name="address" type="textarea" label="Branch/Bhawan Address" />
          <div className="pl-form-grid pl-form-grid--2col">
            <FieldController name="inchargeAddress" type="textarea" label="Mukhi Address" />
            <FieldController name="deliveryAddress" type="textarea" label="Delivery Address" />
          </div>
          <div className="pl-form-grid pl-form-grid--3col">
            <FieldController name="password" type="password" label="Password" placeholder="Leave blank to keep current" />
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select Status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};
