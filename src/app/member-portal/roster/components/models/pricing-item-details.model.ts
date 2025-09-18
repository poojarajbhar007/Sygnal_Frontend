
export interface NDISPricingData {
    itemNumber: string;
    lineItemId: string;
    itemDescription: string;
    baseRate: number;
    priceListType: number;
    agreementHeaderPricingDetailId: number;
    priceListPriceHeaderDetailId: number;
    isAddTravel: boolean;
    debtorId: number;
    agreementPaymentMethodId: number;
}

export interface AgedCarePricingData {
    lineItemName: string;
    baseRate: number;
    unitId: number;
    priceListType: number;
    agedCarePriceDetailId: number;
    isAddTravel: boolean;
    debtorId: number;
    agreementPaymentMethodId: number;
}

export interface ICarePricingData {
    lineItemName: string;
    baseRate: number;
    unitId: number;
    priceListType: number;
    iCarePriceDetailId: number;
    isAddTravel: boolean;
    debtorId: number;
    agreementPaymentMethodId: number;
}

export interface PrivatePricingData {
    lineItemName: string;
    baseRate: number;
    unitId: number;
    priceListType: number;
    privatePriceDetailId: number;
    isAddTravel: boolean;
    debtorId: number;
    agreementPaymentMethodId: number;
}

export interface TravelPricingData {
    lineItemName: string;
    baseRate: number;
    unitId: number;
    shiftTypeId: number;
    priceListType: number;
    priceDetailId: number;
    isAddTravel: boolean;
    debtorId: number;
    agreementPaymentMethodId: number;
}
