
export enum UserType {
    Clients = 1,
    Resources = 2,
    BusinessPartners = 3,
    ShiftManager = 4,
    DocumentType = 5
}

export const ItemActionType = {
    edit: 'edit',
    add: 'add'
}

export const DocumentTypeActionType = {
    edit: 'edit',
    add: 'add'
}

export const FiltrationCategory = {
    all: 'All',
    unallocated: 'Unallocated'
}

export const ItemSelectionStatus = {
    toBeselected: 'Select This',
    selected: 'Entry Selected'
}

export const EventScheduleStatus = {
    shiftResourceAllocationReview: 4,
    shiftResourceAllocationAccept: 5,
    shiftResourceAllocationReject: 6,
    shiftResourceAllocationClockIn: 7,
    shiftResourceAllocationClockOut: 8,
    shiftResourceAllocationApprove: 9,
    draft: 10,
    published: 11,
    unpublished: 12,
    approved: 13,
    deleted: 25,
    cancelled: 49,
    cancelledWithoutPayroll: 50,
    cancelledWithPayroll: 51,
    cancelledWithOutBilling: 52,
    cancelledWithBilling: 53
}

export const EventScheduleFilterStatus ={
    invoiced: -2,
    rejected: 6
}

export const EventScheduleAmendmentStatus = {
    clientAmendmentPending: 18,
    clientAmendmentApprove: 19,
    resourceAmendmentPending: 14,
    resourceAmendmentApprove: 15
}

export const EventScheduleStatusLabels = {
    published: "Publish",
    unpublished: "Unpublish"
}

export const DefaultClientBillingTemplates = {
    1: 1,
    4: 4,
    5: 7,
    2: 10
}

export const DefaultClientBillingSleepoverTemplates = {
    1: "3",
    4: "5",
    5: "7",
    2: "11"
}

export enum ClientTypes {
    NDIS = 1,
    Private = 2,
    AgedCare = 4,
    ICare = 5,
    NotBillable = 6
}

export enum BillableShiftTypeCodes {
    KM = 1,
    Service_KM = 2,
    Service = 3,
    Accommodation = 4
}

export enum UnitTypes {
    Each = 1,
    Hour = 2
}

export enum RosterViewTypes {
    RosterByClients = 1,
    RosterByResources = 2,
    RosterByBusinessPartner = 3,
    RosterBySubsidiaries = 4
}

export const ResourceOverallStatusCodes = {
    rejected: 2,
    accepted: 4,
    partiallyAccepted: 5
}

export const ResourceStatusCodes = {
    rejected: 2,
    accepted: 4
}

export const ShiftTypes = {
    sleepover: 4,
    travel: 14,
    publicHoliday: 7
    

}
