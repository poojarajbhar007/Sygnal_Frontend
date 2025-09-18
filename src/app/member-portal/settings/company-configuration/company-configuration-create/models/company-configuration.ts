
export class ComapanyConfiguration {
    id: number;
    logo: any[];
    sideMenuColor: string;
    fileType: string;
    fileName: string;
    logUrl: string;
    debtorInvoiceStartNumber: number;
    ndisInvoicePrefix: string;
    ageCareInvoicePrefix: string;
    icareInvoicePrefix: string;
    privateInvoicePrefix: string;
    publishedShiftAheadDays: number;
    creditNdisInvoicePrefix: string;
    creditAgeCareInvoicePrefix: string;
    creditIcareInvoicePrefix: string;
    isKmTravelExtended: boolean;
    is2FaEnabled: boolean;
    clockedInBefore: number;
    clockedInAfter: number;
    kmExternalId: number;
    sleepoverWorkTypeExternalId: string;
    geoRadius?: number;
    companyName: string;
    abnNumber: string;
    companyAddress: string;
    phoneNumber: string;
    statementLogo: any[];
    statementFileName: string;
    statementFileType: string;
    statementLogoUrl: string;
    isAutoAcceptanceEnabled: boolean;
    isShiftPeriodEnable: boolean;
    isRequestKmAutoCopyEnabled: boolean;
    isClientDocumentAlertPeriod:boolean;
    clientDocumentNotifyPeriodBefore:number;
    clientDocumentNotifyPeriodAfter:number;
}