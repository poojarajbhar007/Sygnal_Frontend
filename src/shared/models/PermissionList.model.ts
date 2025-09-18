export class PermissionList {

    //Settings module
    public static readonly LineItemView = "LineItemView";
    public static readonly LineItemCreate = "LineItemCreate";
    public static readonly LineItemRetirement = "LineItemRetirement";
    public static readonly ItemView = "ItemView";
    public static readonly ItemCreate = "ItemCreate";
    public static readonly ItemTypeView = "ItemTypeView";
    public static readonly ItemTypeCreate = "ItemTypeCreate";
    public static readonly ItemRetirement = "ItemRetirement";
    public static readonly ClientTypeView = "ClientTypeView";
    public static readonly ClientTypeCreate = "ClientTypeCreate";
    public static readonly RlView = "RlView";
    public static readonly RLAdd = "RLAdd";
    public static readonly RlEdit = "RlEdit";
    public static readonly SupportRequestView = "SupportRequestView";
    public static readonly SupportRequestEdit = "SupportRequestEdit";
    public static readonly SupportRequestCreate = "SupportRequestCreate";
    public static readonly SubsidiaryCreate = "SubsidiaryCreate";
    public static readonly SubsidiaryEdit = "SubsidiaryEdit";
    public static readonly SubsidiaryView = "SubsidiaryView";
    public static readonly IncidentHeaderStatusChange = "IncidentHeaderStatusChange";
    public static readonly DynamicStatusView = "DynamicStatusView";
    public static readonly DynamicStatusCreate = "DynamicStatusCreate";
    public static readonly DynamicStatusEdit = "DynamicStatusEdit";
    public static readonly DynamicStatusDelete = "DynamicStatusDelete";
    public static readonly UserGroupView = "UserGroupView";
    public static readonly UserGroupCreate = "UserGroupCreate";
    public static readonly UserGroupEdit = "UserGroupEdit";
    public static readonly UserEdit = "UserEdit";
    public static readonly ServicePriceList = "ServicePriceList";
    public static readonly HCPPriceList = "HCPPriceList";
    public static readonly SupplierCreate = "SupplierCreate";
    public static readonly SupplierEdit = "SupplierEdit";
    public static readonly FormListView = "FormListView";
    public static readonly FormAddEdit = "FormAddEdit";
    public static readonly FormCopy = "FormCopy";
    public static readonly FormRetire = "FormRetire";
    public static readonly FormTemplate = "FormTemplate";
    public static readonly CompanyConfiguration = "CompanyConfiguration";
    public static readonly RegistrationGroupView = "RegistrationGroupView";
    public static readonly RegistrationGroupCreate = "RegistrationGroupCreate";
    public static readonly RegistrationGroupEdit = "RegistrationGroupEdit";
    public static readonly CalendarEventView = "CalendarEventView";
    public static readonly CalendarEventManage = "CalendarEventManage";
    public static readonly ViewCustomLevels = "ViewCustomLevels";
    public static readonly CreateCustomLevels = "CreateCustomLevels";
    public static readonly ViewSupplier = "ViewSupplier";
    public static readonly ManageSupplier = "ManageSupplier";
    public static readonly ConfigureCompanySettings="ConfigureCompanySettings";
    public static readonly ManageConfigureCompanySettings="ManageConfigureCompanySettings";

    //Incident module
    public static readonly IncidentList = "IncidentList";
    public static readonly IncidentAdd = "IncidentAdd";

    //Employee module
    public static readonly EmployeeStatusChange = "EmployeeStatusChange";
    public static readonly EmployeeItemApproval = "EmployeeItemApproval";
    public static readonly EmployeeRfiFormIssue = "EmployeeRfiFormIssue";
    public static readonly EmployeeItemHRFormIssue = "EmployeeItemHRFormIssue";
    public static readonly ManageProfileImageApproval = 'ManageProfileImageApproval';
    public static readonly EmployeeAvailability = "EmployeeAvailability";
    public static readonly EditMemberLoggingEmail = "EditMemberLoggingEmail";
    public static readonly ManageTeamMember = "ManageTeamMember";
    public static readonly ViewEmployeeAllRecords = "ViewEmployeeAllRecords";

    //Placement module
    public static readonly PlacementView = "PlacementView";
    public static readonly PlacementCreate = "PlacementCreate";
    public static readonly PlacementCopy = "PlacementCopy";

    //Business Partner module
    public static readonly BusinessPartnerView = "BusinessPartnerView";
    public static readonly BusinessPartnerManage = "BusinessPartnerManage";

    //Dashboard Module
    public static readonly ItemApprovalWidget = "ItemApprovalWidget";
    public static readonly DashboardView = "DashboardView";
    public static readonly FranchiseeDashboard = "FranchiseeDashboard";
    public static readonly ExecutiveDashboard = "ExecutiveDashboard";

    //Roster Module
    public static readonly RosterViewByResourceView = "RosterViewByResourceView";
    public static readonly RosterViewByClientView = "RosterViewByClientView";
    public static readonly RosterViewByBusinessPartnerView = "RosterViewByBusinessPartnerView";
    public static readonly ViewAllShifts = "ViewAllShifts";
    public static readonly ViewShiftsAsShiftManager = "ViewShiftsAsShiftManager";
    public static readonly ViewShiftsAsMemberOfSubsidiaries = "ViewShiftsAsMemberOfSubsidiaries";
    public static readonly BillingExport = "BillingExport";
    public static readonly PayrollTimeSheetExport = "PayrollTimeSheetExport";
    public static readonly ShiftCreateEdit = "ShiftCreate&Edit";
    public static readonly ShiftPublishUnpublish = "ShiftPublish&Unpublish";
    public static readonly ShiftApproval = "ShiftApproval";
    public static readonly ManageAllPriceList = "ManageAllPriceList";
    public static readonly CreateAdjustments = "CreateAdjustments";
    public static readonly OverrideShiftApproval = "OverrideShiftApproval";
    public static readonly ViewShiftsAsCaseManager = "ViewShiftsAsCaseManager";
    public static readonly AccessTeamMemberRecord = "AccessTeamMemberRecord";
    public static readonly AccessClientRecord = "AccessClientRecord";
    public static readonly BillableShiftManage = "BillableShiftManage";
    //Client 
    public static readonly ClientView = "ClientView";
    public static readonly ManageClient = "ManageClient";
    public static readonly ViewClientAgreement = "ViewClientAgreement";
    public static readonly ViewAllClient = "ViewAllClient";
    public static readonly ViewAllInSubsidiaries = "ViewAllInSubsidiaries";
    public static readonly ViewSpecificClients = "ViewSpecificClients";
    public static readonly ViewShiftNotes = "ViewShiftNotes";
    public static readonly ManageShiftNotes = "ManageShiftNotes";
    public static readonly ManageSelfDebtor = "ManageSelfDebtor";
    public static readonly EditClientNote = "EditClientNote";
    public static readonly ManipulateClientLocation = "ManipulateClientLocation";
    public static readonly RetireClientLocation = "RetireClientLocation";
    public static readonly ViewPrivate = "ViewPrivate";
    public static readonly ViewClientFile = "ViewClientFile";
    public static readonly EditClientFile = "EditClientFile";
    public static readonly AddClientFile = "AddClientFile";
    public static readonly ViewExpenses = "ViewExpenses";
    public static readonly ManageExpenses = "ManageExpenses";
    public static readonly ManageClientAgreement = "ManageClientAgreement";
    public static readonly ViewFavoriteServices = "ViewFavoriteServices";
    public static readonly ViewRestrictedStaff = "ViewRestrictedStaff";
    public static readonly CreateAdjustment = "CreateAdjustment";
    public static readonly ViewAdjustments = "ViewAdjustments";
    public static readonly DeleteClientNote = "DeleteClientNote";
    public static readonly ManageClientAlerts ='ManageClientAlerts'
    public static readonly ViewClientAlert = 'ViewClientAlert'
    public static readonly ViewAsCaseManager = 'ViewAsCaseManager'
    public static readonly ClientStatusChange = "ClientStatusChange";
    public static readonly ViewStaffAssignedClients = "ViewStaffAssignedClients";
    public static readonly ManageDocument = "ManageDocument";
    public static readonly AddDocument = "AddDocument";
    public static readonly ViewClientDocument = "ViewClientDocument";
    public static readonly ViewClientLocation = "ViewClientLocation";
    public static readonly ViewCDCStatement = "ViewCDCStatement";

    //Debtor module
    public static readonly DebtorList = "DebtorList";
    public static readonly DebtorView = "DebtorView";
    public static readonly ManageDebtor = "ManageDebtor";

    //Price lis module
    public static readonly ViewAgedCarePriceList = "ViewAgedCarePriceList";
    public static readonly ManageAgedCarePriceList = "ManageAgedCarePriceList";
    public static readonly RetireAgedCarePriceList = "RetireAgedCarePriceList";

    //Icare list module
    public static readonly ViewIcarePriceList = "ViewIcarePriceList";
    public static readonly ManageIcarePriceList = "ManageIcarePriceList";
    public static readonly RetireIcarePriceList = "RetireIcarePriceList";

    //Private list module
    public static readonly ViewPrivatePriceList = "ViewPrivatePriceList";
    public static readonly ManagePrivatePriceList = "ManagePrivatePriceList";
    public static readonly RetirePrivatePriceList = "RetirePrivatePriceList";

    //User Module
    public static readonly UserProfile = "UserProfile";
    public static readonly EditlLoggingEmail = "EditlLoggingEmail";
    public static readonly ViewAllSubsidiaryAssignedUsers = "ViewAllSubsidiaryAssignedUsers";

    //Custom Flags list module
    public static readonly ViewCustomFlags = "ViewCustomFlags";
    public static readonly EditCustomFlags = "EditCustomFlags";
    public static readonly CreateCustomFlags = "CreateCustomFlags";

    //Report Module
    public static readonly AuditLog = "AuditLog";
    public static readonly ViewAllClientExpenseReportExports = "ViewAllClientExpenseReportExports";
    public static readonly Roster = "Roster";
    public static readonly ViewRoster = "ViewRoster";
    public static readonly DebtorAgency = "DebtorAgency";
    public static readonly Billing = "Billing";
    public static readonly ViewBilling = "ViewBilling";
    public static readonly Payroll = "Payroll";
    public static readonly ViewPayroll = "ViewPayroll";
    public static readonly ShiftScheduled = "ShiftScheduled";
    public static readonly ViewShiftScheduled = "ViewShiftScheduled";
    public static readonly Shift = "Shift";
    public static readonly ViewShift = "ViewShift";
    public static readonly ClientExpenses = "ClientExpenses";
    public static readonly ViewAgedCareClaim = "ViewAgedCareClaim";
    public static readonly ManageAgedCareClaim = "ManageAgedCareClaim";
    public static readonly ClientShiftNotesReport = "ViewClientShiftNotesReport";
    public static readonly GenerateDeletedShiftReport = "GenerateDeletedShiftReport";
    public static readonly ViewDeletedShiftsReport = "ViewDeletedShiftsReport";

    //Approval Module
    public static readonly ViewExpensesApprovals = "ViewExpensesApprovals";
    public static readonly ManageExpensesApprovals = "ManageExpensesApprovals";

    //Subsidy Management Module
    public static readonly ViewSubsidyManagement = "ViewSubsidyManagement";
    public static readonly ManageSubsidyManagement = "ManageSubsidyManagement";

    //Vendor Module
    public static readonly VendorList = "VendorList";
    public static readonly VendorView = "VendorView";
    public static readonly ManageVendor = "ManageVendor";
}