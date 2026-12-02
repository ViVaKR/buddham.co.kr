import { IUserRoleRequest } from "@app/core/interfaces/api/request/i-user-role.request";
import { IReply } from "@app/core/interfaces/ui/i-reply";

export interface IUserInfoBase {
  userName?: string;
  email: string; // 4
  fullName: string; // 2
  pseudonym: string; // 3
  avatar?: string; // 8
  provider: string; // 9
  introduction?: string;
  rowVersion?: string; // 17
  roles?: IUserRoleRequest[]; // 18
}

export interface IUserInfoView extends IUserInfoBase {
  id: string; // 1
  emailConfirmed?: boolean; // 5
  accessFailedCount: number; // 6
  twoFactorEnabled?: boolean; // 7
  createdAt: string; // 10
  updatedAt?: string; // 11
  isDeleted: boolean;
  lastLoginAt?: string; // 15
  lastLoginIP?: string; // 16
  timeZone?: string; // 12
  locale?: string; // 13
  isActive: boolean; // 14
}

export interface IUserInfoPayload extends IUserInfoBase {
  id?: string;
  timeZone?: string;
  locale?: string;
}

export interface IUserInfoUpdateRole {
  id: string;
  roles: string[];
}

export interface IUserInfoComment extends IReply {
  targetId?: number;
}
