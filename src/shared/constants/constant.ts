import { DeletedShiftsDetailsHistoryComponent } from "src/app/member-portal/report/deleted-shifts/deleted-shifts-details-history/deleted-shifts-details-history.component"

export class Constant {

    constructor() {

    }

}

export enum UserType {
    Client = 1,
    InternalAdmin = 2,
    Employee = 3
}


export enum EmployeeStatusType {
    PossibleCandidate = 1
}

export enum FormCategoryType {
    AgreementForms = 1,
    NDISAgreement = 2,
    ClientDetails = 3,
    IncidentPrimary = 4,
    IncidentSecondary = 5,
    TeamMemberDetails = 6,
    RFIForms = 7,
    PlacementForm = 8, 
    HRDocument = 9,
    ClientDocument = 10
}

export enum AgreementStatusType {
    AgreementComplete = 6
}

export enum AgreementStatusNameType {
    DraftAgreementStatus = "Draft",
    CompletedAgreementStatus = "Submitted",
    InActiveAgreementStatus = "Inactive",
    ArchiveAgreementStatus = "Archived"
}

export enum FormComponentType {
    Text = 1,
    TextArea = 2,
    DatePicker = 3,
    SingleChoice = 5,
    MultiChoice = 6
}

export enum StatusType {
    EmployeeStatus = 1,
    Placement = 2
}

export enum EventTypes {
    Public = 1
}

export const PriceListType = {
    locationBased: 1,
    stateBased: 2,
    na: 3
}

export const PriceListTypeDetail = {
    national: 1,
    remote: 2,
    veryRemote: 3,
    stateRemote: 11,
    stateVeryRemote: 12,
}

export const ClientTypes = {
    ndis: 1,
    private: 2,
    groupHome: 3,
    cdc: 4,
    icare: 5,
    nonBillable: 6
}

export const Unit = {
    each: 1,
    hour: 2,
    day: 3,
    week: 4,
    month: 5,
    year: 6
}

export const PlacementResourceStatus = {

}

export const FormHeaderStatus = {
    Draft: 1,
    Submit: 2,
    Cancel: 3,
    SendForApprove: 4,
    Review: 5
}

export enum StatusCategory {
    EmployeementStatus = 1,
    PlacementStatus = 2,
    ClientExpenseStatus = 12
}

export const WeekType = {
    weekdays: "Weekdays",
    saturday: "Saturday",
    sunday: "Sunday",
    publicHoliday: "Public Holiday"
}

export const MessageCategory = {
    EmployeeDownload: 1,
    EmployeeUpload: 2,
    DebtorBillingDownload: 3,
    PayrollTimeSheet: 4,
    BillingTotalHours: 6,
    ShiftScheduledReport: 8,
    RosterReport: 9,
    ShiftReport: 10,
    ClientExpenseExport: 11,
    AgeCareFinanceUpload: 13,
    DeletedShiftsReport: 16
}

export const ImageUploadRestrictions: string = ".jpg, .jpeg, .png";
export const ImagePdfUploadRestrictions: string = ".jpg, .jpeg, .png, .pdf";

export enum AgreementPaymentMethod {
    Agency = 1,
    PlanManaged = 2,
    SelfManaged = 3
}

export const DateFormat: string = 'en-GB';

export enum ClientAmendmentStatus {
    Approved = 21,
    Pending = 20
}

export enum ShiftExpensesStatus {
    Pending = 22,
    Approve = 23,
    Reject = 24,
}
export class Constants {
    static readonly DATE_FMT = 'dd/MM/yyyy';
    static readonly DATE_FILTER_FMT = 'DD/MM/yyyy';
    static readonly DATE_FMT_SERVER = 'yyyy-MM-dd';
    static readonly DATE_FMT_BIRTH_DATE_PLICKER = 'yyyy-MM-dd';
    static readonly DATE_FMT_DATE_PLICKER_COMPONENT = 'yyyy-MM-dd';
    static readonly DATE_FMT_DYNAMIC_FILTERING_COMPONENT = 'yyyy-MM-dd';
    static readonly DATE_FMT_DEBTOR_BILLING_COMPONENT = 'yyyy-MM-dd';
    static readonly DATE_FMT_SHIFT_RECURRENCE_COMPONENT = 'DD/MM/yyyy';
    static readonly DATE_FMT_YEAR_MONTH = 'yyyy-MM';
    static readonly TIME_FMT = 'hh:mm a';
    static readonly TIME_FMT_AM_PM = 'hh:mm A';
    static readonly TIME_FMT_HOURS_MINUTES_SECONDS = 'HH:mm:ss';
    static readonly DATE_TIME_FMT = `${Constants.DATE_FMT} ${Constants.TIME_FMT}`;
    static readonly DATE_TIME_FILTER_FMT = `${Constants.DATE_FILTER_FMT} ${Constants.TIME_FMT}`;
    static readonly DATE_TIME_FMT_SHIFT_SPLIT = 'YYYY-MM-DD HH:mm:ss';
    static readonly DATE_TIME_FMT_ROSTER_UTILITY = 'YYYY-MM-DD HH:mm:ss';
    static readonly DATE_TIME_FMT_ROSTER_UTILITY_ZONE = 'YYYY-MM-DDTHH:mm:ss';
    static readonly DATE_FMT_MONTH_DAY_YEAR = 'MMM DD YYYY';
    static readonly DATE_TIME_FMT_OVERRIDE = 'YYYY-MM-DD HH:mm';
    static readonly DATE_TIME_FMT_SUBSIDY = 'dd MMM yyyy hh:mm a';
    static readonly DATE_TIME_WITH_AM_PM = 'DD/MM/YYYY hh:mm A';
    static readonly DATE_COMPARISON = 'DD/MM/YYYY hh:mm A';
    static readonly DATE_FMT_SUBSIDY = 'dd MMM yyyy';
    static readonly DATE_YEAR_MONTH_DAY = 'YYYY/MM/DD';
    static readonly DATE_FMT_AUDIT_REPORT = 'YYYY-MM-DD';
}

export enum EventScheduleShiftTypes {
    Sleepover = 4,
    WeekDayDayTime = 1
}

export enum RosterBillablesTemplate {
    StandardResourceTemplate = 1,
    RosterWithBillablesResourceTemplate_ICare = 2,
    RosterWithBillablesResourceTemplate_NDIS = 3,
    RosterWithBillablesClientTemplate_ICare = 4,
    RosterWithBillablesClientTemplate_NDIS = 5,
    StandardClientTemplate = 6,
    PayrollWithoutSleepover = 8,
    PayrollWithSleepover = 9
}
export const RosterClientDownloadAllowedDays: number = 14;

export enum UserProfilePictureStatus {
    Pending = 29,
    Approved = 30,
    Rejected = 31,
}

export enum SubsidySupplement {
    HomeCareSubsidyRatesLevel = 1,
    DementiaCognitionAndVeteransSupplement = 2,
    EACHDTopUpSupplement = 3,
    OxygenAndEnternalFeedingSupplements = 4,
    HomeCareViabilitySupplement = 5,
    ARIARates = 6
}

export enum DcvSupplementLevel {
    Level1 = 5,
    Level2 = 6,
    Level3 = 7,
    Level4 = 8,
}

export enum OxygenAndEnternalFeedingSupplementIds {
    Oxygen = 10,
    EnternalFeedingBolusSupplement = 11,
    EnternalFeedingNonBolusSupplement = 12,
}

export enum AdjustmentSubType {
    ManagementFee = 3,
    HomeCareSubsidyLevel = 4,
    DementiaAndCognition = 5,
    EACHD = 6,
    OxygenAndEnteral = 7,
    HomeCareViability = 8,
    Aria = 9,
    ITFDeductions = 10,
    GovtFund = 11,
    ProviderFund = 12,
    SubsidyReduction = 13,
    ITFReduction = 14
}

export enum AdjustmentType {
    Shift = 1,
    Billing = 2,
}

export enum TeamMemberTabIndex {
    WorkInfo = 1,
    Other = 2
}

export enum ClientNoteCategory {
    ShiftNotes = 1,
    Feedback = 2,
    Inquiry = 3,
    CaseManagement = 4,
    ProgressNotes = 5,
    AwakeShiftNotes = 6,
    ShiftCancellation = 7,
    ParticipantExitNotes = 8
}

export enum FormComponentTypes {
    TextField = 1,
    TextAreaField = 2,
    DateField = 3,
    SignaturePad = 4,
    ChoiceSingle = 5,
    ChoiceMultiple = 6,
    NDISPriceList = 7,
    NDISGeneralList = 8,
    Statement = 9,
    Grid = 10,
    Address = 11,
    Attachments = 12,
    Items = 13,
    NDISSummaryTable = 14,
    Image = 15,
    NDISOneOffPriceList = 16,
    BirthDate = 17
}

export const Integration = {
    KPMGBC: 'KPMGBC'
}

export enum ClientSettingType {
    FavoritePriceSetting = 1,
    StaffRestriction = 2,
}

export enum DocumentStatus {
    UnderReview = 54,
    Reviewed = 55,
    Retired = 56
}

export const GlobalFilters = {
    Search: "Search ",
    StaffReallocation: ["Shift Id", "Shift Type", "Requested Client", "Current Resource"],
    Clients: ["Client ID", "Client Name", "Client Type", "Reference Number", "Subsidiaries", "Case Manager"],
    ClientOverview: ["Transaction Type", "Transaction ID"],
    DebtorLanding: ["Code", "Name", "Type", "Email"],
    ClientExpense: ["Expense ID", "Invoice Number", "Expense Type", "Supplier/Payee", "Created By"],
    ClientNotes: ["Comment", "Shift Id"],
    EmployeeNotes: ["Comment"],
    SubsidiaryUserSearch: ["Name", "Email", "Role"],
    ClientFiles: ["File Name", "Added By"],
    ClientStatementLanding: ["Statement Id", "Created By"],
    ClientAdjustments: ["Adjustment Description", "Id", "Shift Id", "Resource Name", "Item Adjusted", "Created By"],
    ClientAgreements: ["Client Name", "Client Type", "Document Type", "Created By"],
    NdisPricelist: ["Item No.", "Item Name and Notes", "Support Category", "Pricing Type", "Unit", "Shift Type"],
    AgedCarePricelist: ["Service Name", "Unit", "Shift Type","Item No.","Service Type"],
    NdisUploadHistory: ["File Name", "Upload Status"],
    ExpenseApprovalLanding: ["Expense ID", "Client Name", "Subsidiary", "Invoice Number", "Expense Type", "Created By", "Status"],
    EmployeeLanding: ["Code", "Name", "Email", "Vendors", "Subsidiary", "Work Location"],
    EmployeeOverView: ["Shift Id"],
    ReviewApprovalLanding: ["Client", "Staff", "Subsidiary"],
    IncidentsLanding: ["Incident Code", "Incident Status", "Associated Entity", "Raised By"],
    FormsBuilderLanding: ["Name", "Form Category", "Status", "Version", "Published", "Published By"],
    RosterDownloadHistoryLanding: ["Template Name", "Resource/Client", "Created By"],
    DebtorAgencyLanding: ["Client Type", "Billing Type", "Report Type", "Created By"],
    BillingLanding: ["Client Type"],
    PayrollExportLanding: ["Client Type", "Created By"],
    ShiftScheduleHistoryLanding: ["Client Type"],
    ClientExpenseExportLanding: ["Created By"],
    AuditLanding: ["Action User", "Module", "Channel", "Action", "Action Data"],
    AgedCareClaimLanding: ["Client Type", "Created By"],
    ShiftNoteLanding: ["Subsidiary", "Created By"],
    UserLanding: ["Name", "Email", "User Type", "Assigned Roles", "Assigned Subsidiaries"],
    RoleLanding: ["Name", "Description"],
    SubsidiaryLanding: ["Subsidiary Name", "Subsidiary Code", "Registration Number", "GST Code"],
    ProfileImageApproval: ["Code", "Name"],
    SupplierLanding: ["Supplier Name", "Contact Person", "Phone Number", "Subsidiary", "Created By", "Last Modify User"],
    VendorLanding: ["Vendor Name", "Contact Person", "Phone Number"],
    RegistrationGroup: ["Name", "Support Category"],
    ItemBuilderLanding: ["Item Name", "Item Type"],
    ItemTypesLanding: ["Item Name"],
    ClientTypes: ["Client Types"],
    DynamicStatusLanding: ["Status Types Name"],
    CustomLevelLanding: ["Name", "Created By"],
    CustomFlagLanding: ["Custom Flag Name", "Created By"],
    AddLineItemsDialog: ["Item Name", "Shift Type"],
    AddStaffDialog: ["Staff Name"],
    LineItemsAddDialog: ["Ratio", "Item Name And Notes", "Item Description", "Shift Type", "Rate"],
    ClientDocument: ["Form Name","Created User","Status"]
}

export enum Module {
    Role = 1,
    User = 2,
    Dashboard = 3,
    Client = 5,
    Settings = 6,
    Employee = 7,
    Incident = 8,
    Form = 9,
    Placement = 10,
    BusinessPartner = 11,
    Roster = 12,
    PriceList = 13,
    Report = 15
}