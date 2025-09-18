import { BaseModel } from 'src/shared/models/base-model';
import { User } from '../../../../../shared/models/user-model-general';
import { AgreementHeaderGeneralDetails } from './agreement-header-general-details.model';
import { AgreementHeaderPricingDetails } from './agreement-header-pricing-details.model';
import { AgreementHeaderSummaryTable } from './agreement-header-summary-table';
import { AgreementStatus } from './agreement-status.model';

export class AgreementHeader extends BaseModel {
    userId: number;
    formHeaderAnswersId: number;
    clientTypeId: number;
    agreementLocationId: number;
    statesId: number;
    uniqueId: string;
    ndis: string;
    agreementStatusId: number;
    user: User;
    agreementStatus: AgreementStatus;
    isGeneralConscentRequired: boolean;
    agreementHeaderGeneralDetails: AgreementHeaderGeneralDetails[];
    agreementHeaderPricingDetails: AgreementHeaderPricingDetails[];
    agreementHeaderSummaryTables: AgreementHeaderSummaryTable[];
    formHeaderAnswers: any[];
    formHeaderView: any;
    startDate: Date;
    endDate: Date;
    ndisNumber: string;
    suburbId: string;
}
