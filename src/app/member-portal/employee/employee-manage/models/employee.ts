import { BaseModel } from 'src/shared/models/base-model';
import { LookupDetails } from '../../../../../shared/models/lookup-model-general';

export class Employee extends BaseModel {
    uniqueId: string;
    firstName: string;
    lastName: string;
    preferedName: string;
    email: string;
    externalId: string;
    phoneNumber: string;
    locationAddress: string;
    dateOfBirth: Date;
    fullName: string;
    postCodeId: number;
    suburbId: number;
    employeeStatusId: number;
    postCode: LookupDetails;
    suburb: LookupDetails;
    userId: number;
    user: any;
    imageUrl: string;
    fileDetail: any;
    isAussieCitizen: boolean;
    employeeRecruitmentStatusId?: number;
    formHeaderAnswersId: number;
    formHeaderAnswer: any;
    employeeFormHeaderId: number;
    formHeaderView: any;
    employeeItemStatus: string;
    employeeRfiFormStatus: string;
    authorizedStatus: any[];
    statusHeader: any;
    uniqueUserId: any;
    doNotRoster: boolean;
    maxWorkHour: number;
}