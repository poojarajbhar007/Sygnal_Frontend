export class ClientShiftAdjustmentSaveParams {

    public clientId: number;

    public eventScheduleId: number;

    public shiftAdjustmentType: string;

    public description: string;

    public amount: number;

    public isCredit: boolean;

    public isActive: boolean;    

    public reason: string;

    public clientShiftAdjustmentDetails: ClientShiftAdjustmentDetailSaveParams[];
}

export class ClientShiftAdjustmentDetailSaveParams {
    public shiftTypeId: number;
    public agreementHeaderPricingDetailId?: number;
    public priceListPriceHeaderDetailId?: number;
    public itemNumber: string;
    public rosterStart: Date;
    public rosterFinish: Date;
    public quantity: number;
    public unitAmount: number;
    public isActive: boolean;   
}