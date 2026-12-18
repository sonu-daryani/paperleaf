export interface AuthUser {
  id: number;
  uuid: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  branchId: number | null;
  subCentreId: number | null;
  branchIds: number[];
  subcentreIds: number[];
  permissionNames: Set<string>;
  roleNames: string[];
  raw: any;
}
