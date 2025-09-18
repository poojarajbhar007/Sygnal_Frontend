import { BaseModel } from 'src/shared/models/base-model';

export class AgreementHeaderGeneralDetails extends BaseModel {
    agreementHeaderId: number;
    daysOfWeek: any;
    descrpitopn: string;
    numberOfStaff: number;
    anticipatedStartTime: any;
    legnthOfService: number;
    budgetedCost: number;
    comments: string;
}