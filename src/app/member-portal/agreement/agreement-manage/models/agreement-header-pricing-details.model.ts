import { BaseModel } from 'src/shared/models/base-model';

export class AgreementHeaderPricingDetails extends BaseModel {
    agreementHeaderId: number;
    priceListPriceHeaderDetailId: number;
    priceListHeaderId: number;
    agreementPaymentMethodId: number;
    noOfStaff: number;
    unitAmount: number;
    weekSummary: any = {};
    duration: number;
    baseRate: number;
    weeklyCost: number;
    annualCost: number;
    comment: string;
    isOneOffPrice: boolean;
    ttpOption: number;
    priceListHeader: any;
    agreementPaymentMethod: any;
    priceListPriceHeaderDetail: any;
    priceListDetail: any;
    isInvalid = false;

    itemDescription: string;
    itemNumber: string;
}