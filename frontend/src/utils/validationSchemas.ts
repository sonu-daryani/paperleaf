import { z } from 'zod';

const optStr = z.string().trim().optional().or(z.literal(''));

// Zone validation schemas
export const zoneCreateSchema = z.object({
  state_id: z.string().min(1, 'State is required'),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  code: z.string().trim().max(50, 'Code must be less than 50 characters').optional().or(z.literal('')),
  status: z.string().trim().min(1, 'Status is required').default('active'),
  inchargeName: optStr,
  inchargeMobile1: optStr,
  inchargeMobile2: optStr,
  inchargeEmail: optStr,
});

export const zoneUpdateSchema = z.object({
  state_id: z.string().min(1, 'State is required').optional(),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  code: z.string().trim().max(50, 'Code must be less than 50 characters').optional().or(z.literal('')),
  status: z.string().trim().optional(),
  inchargeName: optStr,
  inchargeMobile1: optStr,
  inchargeMobile2: optStr,
  inchargeEmail: optStr,
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// SubCentre validation schemas
export const subCentreCreateSchema = z.object({
  zone_id: z.string().min(1, 'Zone is required'),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  code: z.string().trim().max(50, 'Code must be less than 50 characters').optional().or(z.literal('')),
  username: optStr,
  password: optStr,
  status: z.string().trim().min(1, 'Status is required').default('active'),
  inchargeName: optStr,
  inchargeMobile1: optStr,
  inchargeMobile2: optStr,
  inchargeEmail: optStr,
});

export const subCentreUpdateSchema = z.object({
  zone_id: z.string().min(1, 'Zone is required').optional(),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  code: z.string().trim().max(50, 'Code must be less than 50 characters').optional().or(z.literal('')),
  username: optStr,
  password: optStr,
  status: z.string().trim().optional(),
  inchargeName: optStr,
  inchargeMobile1: optStr,
  inchargeMobile2: optStr,
  inchargeEmail: optStr,
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// Branch validation schemas
export const branchCreateSchema = z.object({
  sub_centre_id: z.string().min(1, 'Sub-Centre is required'),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  code: z.string().trim().max(50, 'Code must be less than 50 characters').optional().or(z.literal('')),
  username: optStr,
  password: optStr,
  status: z.string().trim().min(1, 'Status is required').default('active'),
  inchargeName: optStr,
  inchargeMobile1: optStr,
  inchargeMobile2: optStr,
  inchargeEmail: optStr,
  address: optStr,
  inchargeAddress: optStr,
  deliveryAddress: optStr,
  bhawan: optStr,
  approvedByFinance: optStr,
});

export const branchUpdateSchema = z.object({
  sub_centre_id: z.string().min(1, 'Sub-Centre is required').optional(),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  code: z.string().trim().max(50, 'Code must be less than 50 characters').optional().or(z.literal('')),
  username: optStr,
  password: optStr,
  status: z.string().trim().optional(),
  inchargeName: optStr,
  inchargeMobile1: optStr,
  inchargeMobile2: optStr,
  inchargeEmail: optStr,
  address: optStr,
  inchargeAddress: optStr,
  deliveryAddress: optStr,
  bhawan: optStr,
  approvedByFinance: optStr,
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// Country validation schemas
export const countryCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  currency: z.string().trim().min(1, 'Currency is required').max(10, 'Currency must be less than 10 characters'),
  status: z.string().trim().min(1, 'Status is required').default('active'),
});

export const countryUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  currency: z.string().trim().min(1, 'Currency is required').max(10, 'Currency must be less than 10 characters').optional(),
  status: z.string().trim().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// State validation schemas
export const stateCreateSchema = z.object({
  country_id: z.string().min(1, 'Country is required'),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  status: z.string().trim().min(1, 'Status is required').default('active'),
});

export const stateUpdateSchema = z.object({
  country_id: z.string().min(1, 'Country is required').optional(),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  status: z.string().trim().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// District validation schemas
export const districtCreateSchema = z.object({
  state_id: z.string().min(1, 'State is required'),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  status: z.string().trim().min(1, 'Status is required').default('active'),
});

export const districtUpdateSchema = z.object({
  state_id: z.string().min(1, 'State is required').optional(),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  status: z.string().trim().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// PostalCode validation schemas
export const postalCodeCreateSchema = z.object({
  district_id: z.string().min(1, 'District is required'),
  code: z.string().trim().min(1, 'Code is required').max(20, 'Code must be less than 20 characters'),
  name: z.string().trim().max(255, 'Name must be less than 255 characters').optional().or(z.literal('')),
  status: z.string().trim().min(1, 'Status is required').default('active'),
});

export const postalCodeUpdateSchema = z.object({
  district_id: z.string().min(1, 'District is required').optional(),
  code: z.string().trim().min(1, 'Code is required').max(20, 'Code must be less than 20 characters').optional(),
  name: z.string().trim().max(255, 'Name must be less than 255 characters').optional().or(z.literal('')),
  status: z.string().trim().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// User validation schemas
export const userCreateSchema = z.object({
  email: z.string().trim().email('Invalid email address').min(1, 'Email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role_names: z.array(z.string()).optional().default([]),
});

// Role validation schemas
export const roleCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().trim().max(500, 'Description must be less than 500 characters').optional().or(z.literal('')),
  permission_names: z.array(z.string()).optional().default([]),
});

export const roleUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be less than 100 characters').optional(),
  description: z.string().trim().max(500, 'Description must be less than 500 characters').optional().or(z.literal('')),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// Permission validation schemas
export const permissionCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().trim().max(500, 'Description must be less than 500 characters').optional().or(z.literal('')),
  resource: z.string().trim().max(100, 'Resource must be less than 100 characters').optional().or(z.literal('')),
  action: z.string().trim().max(100, 'Action must be less than 100 characters').optional().or(z.literal('')),
});

export const permissionUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be less than 100 characters').optional(),
  description: z.string().trim().max(500, 'Description must be less than 500 characters').optional().or(z.literal('')),
  resource: z.string().trim().max(100, 'Resource must be less than 100 characters').optional().or(z.literal('')),
  action: z.string().trim().max(100, 'Action must be less than 100 characters').optional().or(z.literal('')),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// Category validation schemas
export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50, 'Name must be less than 50 characters'),
  code: z.string().trim().min(1, 'Code is required').max(15, 'Code must be less than 15 characters'),
  status: z.string().trim().min(1).default('active'),
  image: z.string().trim().max(255).optional().or(z.literal('')),
});

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  code: z.string().trim().max(15).optional().or(z.literal('')),
  status: z.string().trim().optional(),
  image: z.string().trim().max(255).optional().or(z.literal('')),
}).refine((data) => Object.keys(data).some((k) => data[k as keyof typeof data] !== undefined && data[k as keyof typeof data] !== ''), {
  message: 'At least one field must be provided',
});

const optPrice = z.union([z.number().min(0), z.literal('')]).optional().transform((v) => (v === '' ? undefined : (v as number)));

// Product validation schemas
export const productCreateSchema = z.object({
  category_id: z.string().min(1, 'Category is required'),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  code: z.string().trim().min(1, 'Code is required').max(50, 'Code must be less than 50 characters'),
  inr: optPrice,
  usd: optPrice,
  euro: optPrice,
  cad: optPrice,
  aud: optPrice,
  nzd: optPrice,
  sgd: optPrice,
  aed: optPrice,
  gbp: optPrice,
  status: z.string().trim().min(1).default('active'),
  image: z.string().trim().max(255).optional().or(z.literal('')),
});

export const productUpdateSchema = z.object({
  category_id: z.string().min(1, 'Category is required').optional(),
  name: z.string().trim().min(1, 'Name is required').max(255, 'Name must be less than 255 characters').optional(),
  code: z.string().trim().max(50).optional().or(z.literal('')),
  inr: optPrice,
  usd: optPrice,
  euro: optPrice,
  cad: optPrice,
  aud: optPrice,
  nzd: optPrice,
  sgd: optPrice,
  aed: optPrice,
  gbp: optPrice,
  status: z.string().trim().optional(),
  image: z.string().trim().max(255).optional().or(z.literal('')),
}).refine((data) => Object.keys(data).some((k) => data[k as keyof typeof data] !== undefined && data[k as keyof typeof data] !== ''), {
  message: 'At least one field must be provided',
});

const nonEmptyEntityId = (v: unknown): boolean =>
  v != null && String(v).trim() !== '' && String(v) !== '0';

// Payment ledger entry (new entry) validation
export const paymentLedgerEntrySchema = z
  .object({
    entityType: z.enum(['branch', 'subcentre', 'hq'], { message: 'Entity is required' }),
    entityBranchId: z.union([z.number(), z.string().min(1)]).optional().nullable(),
    entitySubcentreId: z.union([z.number(), z.string().min(1)]).optional().nullable(),
    amount: z.number({ message: 'Amount is required' }),
    paymentType: z.enum(['payment_in', 'payment_out', 'adjustment'], { message: 'Type is required' }),
    ledgerDate: z.string().min(1, 'Date is required'),
    description: z.string().trim().optional().or(z.literal('')),
    category: z.string().optional().nullable(),
    toEntityType: z.string().optional().nullable(),
    toSubcentreId: z.union([z.number(), z.string().min(1)]).optional().nullable(),
    transactionImageUrl: z.string().trim().optional().or(z.literal('')),
    transactionImageUrl2: z.string().trim().optional().or(z.literal('')),
  })
  .refine(
    (data) => {
      if (data.entityType === 'branch') return nonEmptyEntityId(data.entityBranchId);
      return true;
    },
    { message: 'Branch ID is required when entity is Branch', path: ['entityBranchId'] }
  )
  .refine(
    (data) => {
      if (data.entityType === 'subcentre') return nonEmptyEntityId(data.entitySubcentreId);
      return true;
    },
    { message: 'Subcentre ID is required when entity is Subcentre', path: ['entitySubcentreId'] }
  );
