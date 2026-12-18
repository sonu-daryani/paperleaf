import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FieldController } from '../../../components/molecules/FieldController';
import { Alert } from '../../../components/molecules/Alert';
import {
  countryCreateSchema,
  countryUpdateSchema,
  stateCreateSchema,
  stateUpdateSchema,
  districtCreateSchema,
  districtUpdateSchema,
  postalCodeCreateSchema,
  postalCodeUpdateSchema,
} from '../../../utils/validationSchemas';
import {
  createCountry,
  updateCountry,
  createState,
  updateState,
  createDistrict,
  updateDistrict,
  createPostalCode,
  updatePostalCode,
  type Country,
  type CountryCreate,
  type CountryUpdate,
  type State,
  type StateCreate,
  type StateUpdate,
  type District,
  type DistrictCreate,
  type DistrictUpdate,
  type PostalCode,
  type PostalCodeCreate,
  type PostalCodeUpdate,
} from '../../../services/locationsApi';
import { useApiErrorHandler } from '../../../hooks/useApiErrorHandler';

function toArray<T>(x: T[] | undefined | null): T[] {
  return Array.isArray(x) ? x : [];
}

// Country Forms
interface CreateCountryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateCountryModal = ({ isOpen, onClose, onSuccess }: CreateCountryModalProps) => {
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<CountryCreate>({
    resolver: zodResolver(countryCreateSchema),
    defaultValues: {
      name: '',
      currency: '',
      status: 'active',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (isOpen) {
      reset({
        name: '',
        currency: '',
        status: 'active',
      });
    }
  }, [isOpen, reset]);

  const onSubmit = async (data: CountryCreate) => {
    try {
      setLoading(true);
      setError(null);
      await createCountry(data);
      reset();
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to create country');
      }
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
        title="Create Country"
        size="md"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Create"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="currency"
            type="text"
            label="Currency"
            required
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditCountryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  country: Country | null;
}

export const EditCountryModal = ({ isOpen, onClose, onSuccess, country }: EditCountryModalProps) => {
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<CountryUpdate>({
    resolver: zodResolver(countryUpdateSchema),
    defaultValues: {},
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (country && isOpen) {
      reset({
        name: country.name,
        currency: country.currency,
        status: country.status,
      });
    }
  }, [country, isOpen, reset]);

  const onSubmit = async (data: CountryUpdate) => {
    if (!country) return;
    try {
      setLoading(true);
      setError(null);
      await updateCountry(country.id, data);
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to update country');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset({});
    setError(null);
    onClose();
  };

  if (!country) return null;

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit Country"
        size="md"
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
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="currency"
            type="text"
            label="Currency"
            required
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

// State Forms
interface CreateStateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  countries: Country[];
}

export const CreateStateModal = ({ isOpen, onClose, onSuccess, countries }: CreateStateModalProps) => {
  const countriesList = toArray(countries);
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<StateCreate>({
    resolver: zodResolver(stateCreateSchema),
    defaultValues: {
      country_id: countriesList[0]?.id ?? '',
      name: '',
      status: 'active',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (isOpen) {
      reset({
        country_id: countriesList[0]?.id ?? '',
        name: '',
        status: 'active',
      });
    }
  }, [isOpen, countriesList, reset]);

  const onSubmit = async (data: StateCreate) => {
    try {
      setLoading(true);
      setError(null);
      await createState(data);
      reset();
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to create state');
      }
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
        title="Create State"
        size="md"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Create"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldController
            name="country_id"
            type="autocomplete"
            label="Country"
            options={countriesList.map((country) => ({
              value: country.id,
              label: country.name,
              data: country,
            }))}
            placeholder="Select Country"
            required
          />
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditStateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  state: State | null;
  countries: Country[];
}

export const EditStateModal = ({ isOpen, onClose, onSuccess, state, countries }: EditStateModalProps) => {
  const countriesList = toArray(countries);
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<StateUpdate>({
    resolver: zodResolver(stateUpdateSchema),
    defaultValues: {},
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (state && isOpen) {
      reset({
        country_id: state.country?.id ?? '',
        name: state.name,
        status: state.status,
      });
    }
  }, [state, isOpen, reset]);

  const onSubmit = async (data: StateUpdate) => {
    if (!state) return;
    try {
      setLoading(true);
      setError(null);
      await updateState(state.id, data);
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to update state');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset({});
    setError(null);
    onClose();
  };

  if (!state) return null;

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit State"
        size="md"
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
          <FieldController
            name="country_id"
            type="autocomplete"
            label="Country"
            options={countriesList.map((country) => ({
              value: country.id,
              label: country.name,
              data: country,
            }))}
            placeholder="Select Country"
            required
          />
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

// District Forms
interface CreateDistrictModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  states: State[];
}

export const CreateDistrictModal = ({ isOpen, onClose, onSuccess, states }: CreateDistrictModalProps) => {
  const statesList = toArray(states);
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<DistrictCreate>({
    resolver: zodResolver(districtCreateSchema),
    defaultValues: {
      state_id: statesList[0]?.id ?? '',
      name: '',
      status: 'active',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (isOpen) {
      reset({
        state_id: statesList[0]?.id ?? '',
        name: '',
        status: 'active',
      });
    }
  }, [isOpen, statesList, reset]);

  const onSubmit = async (data: DistrictCreate) => {
    try {
      setLoading(true);
      setError(null);
      await createDistrict(data);
      reset();
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to create district');
      }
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
        title="Create District"
        size="md"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Create"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldController
            name="state_id"
            type="autocomplete"
            label="State"
            options={statesList.map((state) => ({
              value: state.id,
              label: state.name,
              data: state,
            }))}
            placeholder="Select State"
            required
          />
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditDistrictModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  district: District | null;
  states: State[];
}

export const EditDistrictModal = ({ isOpen, onClose, onSuccess, district, states }: EditDistrictModalProps) => {
  const statesList = toArray(states);
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<DistrictUpdate>({
    resolver: zodResolver(districtUpdateSchema),
    defaultValues: {},
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (district && isOpen) {
      reset({
        state_id: district.state?.id ?? '',
        name: district.name,
        status: district.status,
      });
    }
  }, [district, isOpen, reset]);

  const onSubmit = async (data: DistrictUpdate) => {
    if (!district) return;
    try {
      setLoading(true);
      setError(null);
      await updateDistrict(district.id, data);
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to update district');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset({});
    setError(null);
    onClose();
  };

  if (!district) return null;

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit District"
        size="md"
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
          <FieldController
            name="state_id"
            type="autocomplete"
            label="State"
            options={statesList.map((state) => ({
              value: state.id,
              label: state.name,
              data: state,
            }))}
            placeholder="Select State"
            required
          />
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

// Postal Code Forms
interface CreatePostalCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  districts: District[];
}

export const CreatePostalCodeModal = ({ isOpen, onClose, onSuccess, districts }: CreatePostalCodeModalProps) => {
  const districtsList = toArray(districts);
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<PostalCodeCreate>({
    resolver: zodResolver(postalCodeCreateSchema),
    defaultValues: {
      district_id: districtsList[0]?.id ?? '',
      code: '',
      name: '',
      status: 'active',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (isOpen) {
      reset({
        district_id: districtsList[0]?.id ?? '',
        code: '',
        name: '',
        status: 'active',
      });
    }
  }, [isOpen, districtsList, reset]);

  const onSubmit = async (data: PostalCodeCreate) => {
    try {
      setLoading(true);
      setError(null);
      await createPostalCode(data);
      reset();
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to create postal code');
      }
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
        title="Create Postal Code"
        size="md"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Create"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldController
            name="district_id"
            type="autocomplete"
            label="District"
            options={districtsList.map((district) => ({
              value: district.id,
              label: district.name,
              data: district,
            }))}
            placeholder="Select District"
            required
          />
          <FieldController
            name="code"
            type="text"
            label="Code"
            required
            autoFocus
          />
          <FieldController
            name="name"
            type="text"
            label="Name"
            placeholder="Optional"
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditPostalCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  postalCode: PostalCode | null;
  districts: District[];
}

export const EditPostalCodeModal = ({ isOpen, onClose, onSuccess, postalCode, districts }: EditPostalCodeModalProps) => {
  const districtsList = toArray(districts);
  const { handleError } = useApiErrorHandler();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<PostalCodeUpdate>({
    resolver: zodResolver(postalCodeUpdateSchema),
    defaultValues: {},
    mode: 'onChange',
  });

  const { handleSubmit, reset, formState: { isValid } } = methods;

  useEffect(() => {
    if (postalCode && isOpen) {
      reset({
        district_id: postalCode.district?.id ?? '',
        code: postalCode.code,
        name: postalCode.name || '',
        status: postalCode.status,
      });
    }
  }, [postalCode, isOpen, reset]);

  const onSubmit = async (data: PostalCodeUpdate) => {
    if (!postalCode) return;
    try {
      setLoading(true);
      setError(null);
      await updatePostalCode(postalCode.id, data);
      onSuccess();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to update postal code');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset({});
    setError(null);
    onClose();
  };

  if (!postalCode) return null;

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit Postal Code"
        size="md"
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
          <FieldController
            name="district_id"
            type="autocomplete"
            label="District"
            options={districtsList.map((district) => ({
              value: district.id,
              label: district.name,
              data: district,
            }))}
            placeholder="Select District"
            required
          />
          <FieldController
            name="code"
            type="text"
            label="Code"
            required
            autoFocus
          />
          <FieldController
            name="name"
            type="text"
            label="Name"
            placeholder="Optional"
          />
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select Status"
            required
          />
        </form>
      </Modal>
    </FormProvider>
  );
};
