import { BaseModel } from 'src/shared/models/base-model';

export class AgreementHeaderSummaryTable extends BaseModel{
    agreementHeaderId: number;
    supportCategoryId: number;
    goal: string;
    supportDescription: string;
    total: number;

    supportCategory: any;
}