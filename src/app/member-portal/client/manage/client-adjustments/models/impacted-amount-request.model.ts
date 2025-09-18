export interface ImpactedAmountRequest {
    clientId: number;
    managementFeePercentage: number | null;
    effectiveDate: Date | null;
    supplementGroupCode: number | null;
    supplementItemCode: number | null;
    value: string;
    adjustmentSubType: number;
}