import { STEPPER_GLOBAL_OPTIONS } from "@angular/cdk/stepper";
import {
    ChangeDetectorRef,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    Renderer2,
    SimpleChanges,
    ViewChild,
} from "@angular/core";
import {
    UntypedFormBuilder,
    UntypedFormControl,
    UntypedFormGroup,
    UntypedFormArray,
    Validators,
} from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatStepper } from "@angular/material/stepper";
import {
    CancelEvent as CancelEventGrid,
    DataStateChangeEvent,
    GridDataResult,
    PageChangeEvent,
    PagerSettings,
    SaveEvent as GridSaveEvent,
    GridComponent,
} from "@progress/kendo-angular-grid";
import {
    CancelEvent,
    CrudOperation,
    EditableSettings,
    EditMode,
    EventClickEvent,
    EventStyleArgs,
    RemoveEvent,
    SaveEvent,
    SchedulerComponent,
    SlotClickEvent,
} from "@progress/kendo-angular-scheduler";
import { process, State } from "@progress/kendo-data-query";
import { Day } from "@progress/kendo-date-math";
import * as _lodash from "lodash";
import { NgxPermissionsService } from "ngx-permissions";
import { filter, finalize, debounceTime, distinctUntilChanged } from "rxjs/operators";
import * as _ from "underscore";
import { Constants } from "../../../../../../shared/constants/constant";
import { PermissionList } from "../../../../../../shared/models/PermissionList.model";
import {
    IReferenceData,
    ReferenceDataTypes,
} from "../../../../../../shared/models/reference-data.model";
import { DataService } from "../../../../../../shared/services/global/data.service";
import { FormHandlerService } from "../../../../../../shared/services/global/form-handler.service";
import { NotificationHandlerService } from "../../../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../../../shared/services/global/pagination-config.service";
import { StorageHandlerService } from "../../../../../../shared/services/global/storagehandler.service";
import { StorageUserDetailsHandlerService } from "../../../../../../shared/services/global/storageuserdetailshandler";
import { UILoaderService } from "../../../../../../shared/services/global/ui-loader.service";
import { CustomValidators } from "../../../../../../shared/services/validators/custom-validators";
import { Configuration } from "../../../../../../shared/utilities/configuration";
import { AddressSearchDialogComponent } from "../../../../components/11-address/address-search-dialog/address-search-dialog.component";
import { AddItemsDialogComponent } from "../../../../placement/add-items-dialog/add-items-dialog.component";
import { AddDocumentTypeDialogComponent } from "../../../../placement/add-documenttype-dialog/add-documenttype-dialog.component";
import { Item } from "../../../../placement/model/item";
import { DebtorAddDialogComponent } from "../../../components/debtor-add-dialog/debtor-add-dialog.component";
import { LineItemAddDialogComponent } from "../../../components/line-item-add-dialog/line-item-add-dialog.component";
import {
    AgedCarePricingData,
    ICarePricingData,
    NDISPricingData,
    PrivatePricingData,
    TravelPricingData
} from "../../../components/models/pricing-item-details.model";
import { RosterUtilityExtension } from "../../roster-utility-extension";
import { RosterDragEventDialogComponent } from "./roster-drag-event-dialog/roster-drag-event-dialog.component";
import { RosterUserAssignmentDialogComponent } from "./roster-user-assignment-dialog/roster-user-assignment-dialog.component";
import { EditRosterviewClientService } from "./roster-view-edit.service";
import {
    ClientTypes,
    DefaultClientBillingTemplates,
    EventScheduleStatus,
    EventScheduleStatusLabels,
    EventScheduleFilterStatus,
    ItemActionType,
    ResourceOverallStatusCodes,
    ResourceStatusCodes,
    RosterViewTypes,
    UserType,
    DocumentTypeActionType,
    UnitTypes,
    DefaultClientBillingSleepoverTemplates,
    BillableShiftTypeCodes,
    ShiftTypes
} from "./constants";
import moment from "moment";
import { ConfirmationDialogComponent } from "../../../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import { ShiftPublishConfirmationDialogComponent } from "./shift-publish-confirmation-dialog/shift-publish-confirmation-dialog.component";
import { ShiftRecurrenceDialogComponent } from "./shift-recurrence-dialog/shift-recurrence-dialog.component";
import { ShiftRecurrenceEditConfirmationDialogComponent } from "./shift-recurrence-edit-confirmation-dailog/shift-recurrence-edit-confirmation-dailog.component";
import { ShiftRecurrenceRemoveConfirmationDialogComponent } from "./shift-recurrence-remove-confirmation-dialog/shift-recurrence-remove-confirmation-dialog.component";
import { ShiftSplitDialogComponent } from "./shift-split-dialog/shift-split-dialog.component";
import { RosterViewDownloadDialogComponent } from '../../../../report/roster/roster-view-download-dialog/roster-view-download-dialog.component';
import { ShiftClientLocationDialogComponent } from './shift-client-location-dialog/shift-client-location-dialog.component';
import { ShifHtmlFormDialogComponent } from './shift-htmlform-dialog/shift-htmlform-dialog.component';
import { ShiftDuplicationConfirmationDialogComponent } from '../../../components/shift-duplication-confirmation-dialog/shift-duplication-confirmation-dialog.component';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { take } from 'rxjs/operators';
import { GlobalSharedService } from "src/shared/services/global/global-shared.service";
import { EmployeeAddressPopupComponent } from "src/app/member-portal/employee/create-employee/employee-address-popup/employee-address-popup.component";
import { MatAccordion } from '@angular/material/expansion';
import { FiltrationCategory } from "./constants";
import { DropDownListComponent } from "@progress/kendo-angular-dropdowns";
import { CancelShiftDialogComponent } from '../../../review-approval/review-approval-detail/cancel-shift-dialog/cancel-shift-dialog.component';
import { ThemeService } from "@progress/kendo-angular-charts";
import { start } from "repl";

@Component({
    selector: "scheduler-base-view",
    templateUrl: "./scheduler-base.component.html",
    styleUrls: ["./scheduler-base.component.scss"],
    providers: [
        {
            provide: STEPPER_GLOBAL_OPTIONS,
            useValue: { displayDefaultIndicatorType: false },
        },
    ],
})
export class SchedulerBaseComponent extends RosterUtilityExtension implements OnInit, OnDestroy, OnChanges {

    public formGroup: UntypedFormGroup;
    public selectedDate: Date = new Date("2021-05-10T00:00:00");
    public weekStartDay: Day;
    public weekStart: Day = Day.Monday;
    public rosterViewFormGroup: UntypedFormGroup;
    public slotDuration = 86400;
    public slotFill = 1;
    public eventHeight = 50;
    public editableSettings: EditableSettings = {
        remove: false,
        drag: true,
        resize: true,
        add: true,
        edit: true,
    };
    public isActiveChecked: any = 1;
    public selectedClients: any[] = [];
    public selectedResources: any[] = [];
    public selectedResourcePercentUtilized: any[] = [];
    public selectedBusinessPartners: any[] = [];
    public selectedItems: any[] = [];
    public selectedDocumentType: any[] = [];
    public selectedAddress: any;
    public itemTypes: any[] = [];
    public selectedClientDocumentTypes: any[] = [];
    public clientGridData: GridDataResult;
    public clientGridDocumentTypesData: GridDataResult;
    public isBillableShift: boolean = false;
    public isBillableClientChanged: boolean = false;
    public resourceGridData: GridDataResult;
    public businessPartnerGridData: GridDataResult;
    public itemsGridData: GridDataResult;
    public state: State;
    public lineItemGridState: State;
    public paginationConfig: PagerSettings;
    public subsidiaryList: any[];
    public allSubsidiaryList: any[];
    public shiftPeriodList: any[];
    public clientTypeListDetails: any[];
    public shiftTypeListDetails: any[];
    public billableShiftTypes: any[];
    public travelLineItems: any[] = [];
    public clientBillingTemplates: any[];
    public filteredClientBillingTemplates: any[];
    public billingTemplates: any[];
    public shiftNotes: any[];
    public filtrationCriterion: any;
    public groupingValue: any;
    public clientFilteredValue = 0;
    public subsidiaryFilteredValue = 0;
    private clientTypeFilteredValue = 0;
    private resourceFilteredValue = 0;
    private caseManagerFilteredValue = 0;
    private shiftStatusFilteredValue = 0;
    public errorEventFilteredValue = 0;
    public isUnallocatedShifts = false;
    public isUnallocatedToggle = true;
    public isBillableShiftsOnlyToggle = false;
    public isRejectedShifts = false;
    public scheduleDuration: any;
    public eventId: number;
    public selectedEventDetails: any;
    private languageFile: any;
    public shiftManagerDetails: any;
    public eventScheduleStatus: any;
    public eventScheduleCurrentStatusId: any;
    public eventActionLabel: any;
    public isActionBtnAvailable = false;
    public currentPage = 1;
    public prevSubsidiaryValue: number;
    private editedRowIndex: number;
    public clientTypes = ClientTypes;
    public clientTypeId: number;
    public isRecurrence: boolean;
    public isErrorneous: boolean;
    public clientTypeName: string;
    public errorList = [];
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public isHaveLineItemConflicts = false;
    public rosterViewTypes = RosterViewTypes;
    public rosterViewType: number = RosterViewTypes.RosterByResources;
    public eventScheduleStatusCodes = EventScheduleStatus;
    public resourceOverallStatusCodes = ResourceOverallStatusCodes;
    public resourceStatusCodes = ResourceStatusCodes;
    public billableShiftTypeCodes = BillableShiftTypeCodes;
    public shiftTypes = ShiftTypes;
    public billableShiftTypeId: number;
    public imageUrl: string = "./../../../../../assets/images/user-profile.jpg";
    public tabIndex: number = 0;
    public stepType = "full";
    public stepTypes: Array<string> = ["indicator", "label", "full"];
    public current = 1;
    public isTooltipShow: boolean;
    public calendarTopDate: any;
    public oldDateRange: any;
    public isMoveOnShift: boolean = false;
    public isForceAcceptedShift: boolean = false;
    public isShiftPeriodEnable: boolean = false;
    public prevClientTypeId: number = null;
    public isCustomBillingTemplate: boolean = false;
    public isDeletedTemplate: boolean = false;
    public group: any = {
        resources: ["resources"],
        orientation: "vertical",
    };
    public filterDate = new Date();
    public subscription: Subscription;
    isCaseManager: boolean;
    viewAllShifts: boolean;
    viewShiftsAsShiftManager: boolean;
    viewShiftsAsMemberOfSubsidiaries: boolean;
    accessTeamMemberRecord: boolean;
    accessClientRecord: boolean;
    billableShiftManage: boolean;
    isPastShift: boolean = false;
    isUnallocatedEnabled: boolean = true;
    isFilterDataLoaded: boolean = true;
    //New Properties

    public notAllowedRecurrenceErrorIds = [5, 6, 7, 8, 9];
    public defaultSubsidiary = {
        name: "--- Select Subsidiary ---",
        subsidiaryId: null
    };
    public defaultBillingTemplate = {
        name: "--- Select Billing Template ---",
        value: null
    };
    public defaultDebtorTemplate = {
        name: "--- Select Debtor ---",
        id: null
    };
    public defaultClientType = {
        clientTypeName: "--- Select Client Type ---",
        clientTypeId: null
    };
    public defaultBillableShiftType = {
        shiftTypeName: "--- Select Service Type ---",
        shiftTypeId: null
    };
    public defaultShiftManager = {
        userName: "--- Select Shift Manager ---",
        userId: null
    };
    public defaultShiftPeriod = {
        shiftPeriodName: "--- Select Shift Period ---",
        shiftPeriodId: null
    }

    public defaultShift = {
        name: "Default",
        value: -1
    };

    public billingDetailFormGroup: UntypedFormGroup;
    public isNonBillable: boolean = false;
    public clientsList = [];
    public allClientsList = [];
    public resourcesList = [];
    public allResourcesList = [];
    public gridClients = [];
    public isfirstTime: boolean = false;
    public currentClientType: any;
    public shiftManagersList = [];
    public allShiftManagerList = [];
    public units = UnitTypes;
    public selectedBillingTemplate: any;
    public financialGridData: GridDataResult;
    public gridNewData: GridDataResult;
    public eventSubsidiaries = [];
    public readonly searchSubject = new Subject<any | undefined>();
    public dateChangeSubscription: Subscription;
    public allBillingTemplates = [
        {
            name: "Active With Evening",
            value: 1
        },
        {
            name: "Active Without Evening",
            value: 2
        },
        {
            name: "Sleepover",
            value: 3
        },
    ];
    public isFilterApplied: boolean = false;
    public issettingToggleExpanded = false;
    public isActiveAndAllEnabled = true;
    public isSubFilterApplied = false;

    //New Properties

    public shiftCreationSteps = new Map()
        .set("shiftTypeStep", { shiftTypeId: [6], stepNo: 4 })
        .set("travelKmsBudget", { shiftTypeId: [0, 6], stepNo: 4 })
        .set("shiftTimeFrame", { shiftTypeId: [0, 6], stepNo: 5 })
        .set("clientSelection", { shiftTypeId: [0], stepNo: 6 })
        .set("addressInput", { shiftTypeId: [0, 6], stepNo: 7 })
        .set("clientBillables", { shiftTypeId: [0], stepNo: 8 })
        .set("noOfResourcesInput", { shiftTypeId: [0], stepNo: 9 })
        .set("shiftCompliances", { shiftTypeId: [0], stepNo: 10 })
        .set("resourceAssignment", { shiftTypeId: [0, 6], stepNo: 11 })
        .set("shiftPublish", { shiftTypeId: [0, 6], stepNo: 12 });

    @Output() referenceDetailsRetrievalEvent = new EventEmitter<any>();
    @Output() rosterViewChange = new EventEmitter<any>();
    @Output() isActiveAndAllChecked = new EventEmitter<boolean>();
    @Input() rosterViewTypeTrackingProperty: any;
    @Input() isEditMode: boolean;
    @Input() groupingId: any;
    @Input() totalNoOfRecords: any;
    @Input() createShiftEvent: any;
    @Input() clientList: any;
    @Input() resourceList: any;
    @Input() subsidiryList: any;
    @Input() clientTypeList: any;
    @Input() caseManagerList: any;


    @ViewChild(GridComponent) clientGrid!: GridComponent;
    @ViewChild('accordion') accordion: MatAccordion;
    @ViewChild('shiftManagerRef', { static: false }) shiftManagerRef: DropDownListComponent;

    public map = new Map<number, string>();

    //kendo pager configs
    public pageSize: number;
    public skip: number;
    public total: number;
    private originalTotal: number;
    public pageSizes: boolean;
    public info: boolean;
    public prevNext: boolean;
    public type: string;
    public isShiftCreateEditAllowed: boolean;
    public isShiftPublishUnpublishAllowed: boolean;
    public pagingLabel: string;
    public clientBillingFormGroup: UntypedFormGroup;
    public shiftBoundaryDetailsFormGroup: UntypedFormGroup;
    public splitDetailsFormGroup: UntypedFormGroup;
    public showDownloadBtn = true;
    public isDetailedView: boolean = false;
    public eventIdNumber: Number;
    public isFilterHeaderPanelExpanded: boolean = false;
    public errorEvents: any[] = [];
    public shiftStatus: any[] = [];
    public filterCriterionExposedData: Subject<any> = new Subject();
    public filterCriterion: any = { resourceId: [[{ userId: -1, userName: 'All' }]], groupingId: [-1], clientId: [[{ userId: -1, userName: 'All' }]], subsidiaryId: [[{ subsidiaryId: -1, name: 'All' }]], clientTypeId: [[{ clientTypeId: -1, clientTypeName: 'All' }]], caseManagerId: [[{ caseManagers: -1, userName: 'All' }]] };
    public isCalendarView: boolean = true;
    public isLegendsPopup: boolean = false;
    public isFullScreenMode: boolean = false;
    public isGridView: boolean = false;
    public isWarning: boolean = false;
    public isRejected: boolean = false;
    public warningMsg = null;
    public reasons = [];
    public isClientBillingTemplateIds = null;
    public viewFilters = [{ text: 'Month', value: 2 }, { text: 'Day', value: 0 }];
    public selectedViewIndex: Number = 1;
    public allRosterViewTypes = [{ text: 'Clients', value: 1 }, { text: 'Subsidiary', value: 4 }];
    public defaultViewFilter = {
        text: 'Timeline Week',
        value: 1
    };
    public activeClientList: any;
    public defaultRosterViewTypes = {
        text: 'Resources',
        value: 2
    };
    public gridData: GridDataResult = {
        data: [{ title: 'Roster 1', clientType: 'NDIS', distance: '02', startDate: '27/02/2023', endDate: '27/02/2023', clients: [{ name: 'Abc' }, { name: 'Sangakarra' }], resources: [{ name: 'Mandy' }, { name: 'Randy' }], subsidiary: 'Audits', shiftManager: 'Admin', status: 'Published' },
        { title: 'Roster 1', clientType: 'NDIS', distance: '02', startDate: '27/02/2023', endDate: '27/02/2023', clients: [{ name: 'Abc' }, { name: 'Sangakarra' }], resources: [{ name: 'Mandy' }, { name: 'Randy' }], subsidiary: 'Audits', shiftManager: 'Admin', status: 'Published' }], total: 2
    };
    public defaultImgUrl = '../../../../../assets/images/default-user.jpg';
    public isPriceDescriptionExpanded: { [key: string]: boolean } = {};

    @ViewChild('stepper', { static: false }) private stepper: MatStepper;
    @ViewChild("scheduler") public scheduler: SchedulerComponent;
    @ViewChild("billingContact") public billingContact: any;

    constructor(private configs: Configuration, private blockUIService: UILoaderService, private renderer: Renderer2,
        private elementRef: ElementRef,
        private formHandlerService: FormHandlerService, public formBuilder: UntypedFormBuilder,
        public editService: EditRosterviewClientService, private rosterDialogComponent: MatDialog, private paginationService: PaginationConfigService,
        private storageService: StorageHandlerService, private _dataService: DataService, private notificationService: NotificationHandlerService,
        private permissionsService: NgxPermissionsService, private storageUserDetailsHandlerService: StorageUserDetailsHandlerService,
        private router: Router, private route: ActivatedRoute, private dialog: MatDialog, private globalSharedService: GlobalSharedService
    ) {
        super()
        this.paginationConfig = this.paginationService.updatePagination();
        this.languageFile = configs.languageFileObject;
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.lineItemGridState = _lodash.cloneDeep(this.paginationService.state);
        this.map.set(EventScheduleStatus.published, this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels.Published);
        this.map.set(EventScheduleStatus.unpublished, this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels.Unpublished);

        //setting pager configs
        this.skip = this.paginationService.skip;
        this.prevNext = this.paginationService.prevNext;
        this.type = this.paginationService.type;
        this.pageSizes = this.paginationService.pageSizes;
        this.pageSize = this.configs.schedulerPageSize;
        this.route.queryParams.subscribe(params => {
            this.isFullScreenMode = params?.fullScreenMode ? true : false;
            if (params?.view) {
                this.selectedViewIndex = Number(params.view);
            }
            if (params?.fullScreenMode) {
                this.globalSharedService.initGlobalData(true);
            }
        });
        this.filteredClientBillingTemplates = [];
    }
    ngOnChanges(changes: SimpleChanges): void {
        if (this.isCaseManager && this.caseManagerList.length > 0) {
            this.rosterViewFormGroup.get('caseManagerId').disable();
            this.rosterViewFormGroup.get('caseManagerId').patchValue(this.caseManagerList);
            this.rosterViewFormGroup.get('caseManagerId').setValue([{ userId: this.caseManagerList[1].userId, userName: this.caseManagerList[1].userName }]);
        }
    }

    public ngOnInit(): void {
        this.initializeFormControls();
        this.getReferenceData();
        this.selectedDate = this.getCurrentWeek();
        this.weekStartDay = this.getWeekStartDay();

        if (this.rosterViewType === RosterViewTypes.RosterByResources) {
            this.isEditMode = this.permissionsService.getPermission(
                PermissionList.ShiftCreateEdit
            )
                ? true
                : false;
        }

        this.isShiftCreateEditAllowed = this.permissionsService.getPermission(
            PermissionList.ShiftCreateEdit
        )
            ? true
            : false;

        this.isShiftPublishUnpublishAllowed = this.permissionsService.getPermission(
            PermissionList.ShiftPublishUnpublish
        )
            ? true
            : false;

        this.viewAllShifts = this.permissionsService.getPermission(
            PermissionList.ViewAllShifts
        )
            ? true
            : false;

        this.viewShiftsAsShiftManager = this.permissionsService.getPermission(
            PermissionList.ViewShiftsAsShiftManager
        )
            ? true
            : false;

        this.viewShiftsAsMemberOfSubsidiaries = this.permissionsService.getPermission(
            PermissionList.ViewShiftsAsMemberOfSubsidiaries
        )
            ? true
            : false;

        this.isCaseManager = !(this.viewAllShifts || this.viewShiftsAsShiftManager || this.viewShiftsAsMemberOfSubsidiaries) && (this.permissionsService.getPermission(
            PermissionList.ViewShiftsAsCaseManager
        )
            ? true
            : false);

        this.accessTeamMemberRecord = this.permissionsService.getPermission(
            PermissionList.AccessTeamMemberRecord
        )
            ? true
            : false;

        this.accessClientRecord = this.permissionsService.getPermission(
            PermissionList.AccessClientRecord
        )
            ? true
            : false;

        this.billableShiftManage = this.permissionsService.getPermission(
            PermissionList.BillableShiftManage
        )
            ? true
            : false;

        this.isShiftPeriodEnable = JSON.parse(this.storageService.getLocalStorage('isShiftPeriodEnable'));

        this.groupingId.subscribe((value) => {
            if (value !== undefined && value) {
                this.formFiltercriteria(value);
                this.resetPaging();
                this.filtrationCriterion["pageNo"] = this.currentPage;
                this.editService.getEventListDetails(this.filtrationCriterion);
            }
        });

        this.rosterViewTypeTrackingProperty.subscribe((value) => {
            this.rosterViewType = value["rosterViewType"];
            this.formFiltercriteria(value["filterCriteria"]);
            this.filtrationCriterion["rosterViewType"] = this.rosterViewType;
            this.filtrationCriterion["pageNo"] = 1;
            this.getPaginationLabelling();
            this.resetPaging();
            this.editService.getEventListDetails(this.filtrationCriterion);
        });


        //gets paging label
        this.getPaginationLabelling();

        this.createShiftEvent.subscribe((value) => {
            this.createShift();
        });

        this.setupDebouncedValidation();

        this.reasons = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CANCELLATION_REASON }) as IReferenceData[];
        if (this.rosterViewType != this.rosterViewTypes.RosterByResources) {
            this.eventHeight = 40;
        }
    }

    public toggleSettingPopup(): void {
        this.isFilterHeaderPanelExpanded = false;
        this.issettingToggleExpanded = !this.issettingToggleExpanded;
    }


    ngAfterViewInit() {
        this.route.params.subscribe(params => {
            let shiftId = params['shiftId'];
            if (shiftId !== undefined) {
                this.loadEventSchduleDetails(this.scheduler, { 'id': parseInt(shiftId) });
            }
        })
        this.getCurrentViewDates();
        // this.attachScrollEvent();
    }

    // attachScrollEvent() {
    //     if(this.selectedViewIndex === 1) {
    //         const element = this.elementRef.nativeElement.querySelector('.k-scheduler-timeline-week-view .k-scheduler-pane:nth-child(2) .k-scheduler-content');
    //         this.renderer.listen(element, 'scrollend', (event: Event) => {
    //             this.getDataOnScroll();
    //         });
    //     }

    //     if(this.selectedViewIndex === 2) {
    //         const monthElement = this.elementRef.nativeElement.querySelector('.k-scheduler-monthview');
    //         this.renderer.listen(monthElement, 'scrollend', (event: Event) => {
    //             this.getDataOnScroll();
    //         });
    //     }

    //     if(this.selectedViewIndex === 0) {
    //         const dayElement = this.elementRef.nativeElement.querySelector('.k-scheduler-timeline-view .k-scheduler-pane:nth-child(2) .k-scheduler-content');
    //         this.renderer.listen(dayElement, 'scrollend', (event: Event) => {
    //             this.getDataOnScroll();
    //         });
    //     }
    // }

    getDataOnScroll() {
        if (this.currentPage < this.editService.totalPages) {
            event.stopPropagation();
            const target = event.target as HTMLElement;
            const scrollTop = target.scrollTop;
            const scrollHeight = target.scrollHeight;
            const clientHeight = target.clientHeight;

            if (Math.ceil(scrollTop) + clientHeight >= (scrollHeight - 250)) {
                this.currentPage = this.currentPage + 1;
                this.skip = this.skip + this.paginationService.pageSize;
                this.filtrationCriterion["pageNo"] = this.currentPage;
                this.editService.getEventListDetails(this.filtrationCriterion, true);
            }
        }
    }

    public initializeFormControls() {
        this.rosterViewFormGroup = this.formBuilder.group({
            resourceId: new UntypedFormControl(),
            clientId: new UntypedFormControl(),
            subsidiaryId: new UntypedFormControl(),
            clientTypeId: new UntypedFormControl(),
            errorEventId: new UntypedFormControl(),
            caseManagerId: new UntypedFormControl(),
            shiftStatusId: new UntypedFormControl(),
            rosterViewType: new UntypedFormControl(RosterViewTypes.RosterByResources),
            isUnallocatedShifts: new UntypedFormControl(false),
            isBillableShiftsOnly: new UntypedFormControl(false),
            isRejectedShifts: new UntypedFormControl(false)
        });
    }

    initlializeDebtorsForm() {
        this.billingDetailFormGroup = this.formBuilder.group({
            billingTemplate: new UntypedFormControl(null, [Validators.required]),
            billingContacts: new UntypedFormArray([]),
            travelBillingContact: new UntypedFormControl(null),
            travelDistance: new UntypedFormControl('')
        });
    }

    checkPublishDisabled() {
        return this.formGroup.invalid || (this.isBillableShift && !this.billableShiftManage) || (this.isDeletedTemplate && this.eventScheduleStatus.statusId != EventScheduleStatus.unpublished);
    }

    get debtorsFormArray(): UntypedFormArray {
        return this.billingDetailFormGroup.get("billingContacts") as UntypedFormArray;
    }

    get travelBillingContact(): UntypedFormControl {
        return this.billingDetailFormGroup.get("travelBillingContact") as UntypedFormControl;
    }

    toggleViewFilter(value) {
        this.selectedViewIndex = value;
        this.editService.selectedViewIndex = value;
        this.editService.isActiveAndAll = this.isActiveChecked;

        setTimeout(() => {
            this.getCurrentViewDates();
            // this.attachScrollEvent();
        }, 1000);
    }

    getReferenceData() {
        var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (referenceData && referenceData !== null) {
            this.errorEvents = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.ERROR_EVENTS }) as IReferenceData[], 'name');
        }
    }

    public toggleActiveAndAll(checked: boolean) {
        this.isActiveAndAllEnabled = !this.isActiveAndAllEnabled;
        this.isActiveAndAllChecked.emit(checked);
        this.isActiveChecked = checked ? 1 : 0;
        this.filtrationCriterion["rosterViewType"] = this.rosterViewType;
        this.filtrationCriterion["pageNo"] = this.currentPage ? this.currentPage : 1;
        this.editService.isActiveAndAll = checked ? 1 : 0;
        var filterCriteria = this.formFilterCliteria();
        this.formFiltercriteria(filterCriteria);
        this.editService.getEventListDetails(this.filtrationCriterion);
        this.issettingToggleExpanded = false;
        this.loadInitialData();
    }

    public onRosterViewChange(value) {
        if (value) {
            this.isUnallocatedToggle = true;
            this.pageSize = this.configs.schedulerPageSize;
            this.showDownloadBtn = true;
            if (value == RosterViewTypes.RosterByResources) {
                this.rosterViewFormGroup.get('resourceId').enable();
                this.rosterViewFormGroup.get('isRejectedShifts').enable();
                this.rosterViewFormGroup.get('isUnallocatedShifts').setValue(false);
                if (!this.isDetailedView) {
                    this.eventHeight = 50;
                }
                else {
                    this.eventHeight = 145;
                }
                this.rosterViewFormGroup.get('isBillableShiftsOnly').setValue(false);
            }
            if (value == RosterViewTypes.RosterByClients || value == RosterViewTypes.RosterBySubsidiaries) {
                if (!this.isDetailedView) {
                    this.eventHeight = 40;
                }
                else {
                    this.eventHeight = 142;
                }
                if (this.rosterViewFormGroup.get('isRejectedShifts').value) {
                    this.rosterViewFormGroup.get('isUnallocatedShifts').disable();
                } else {
                    this.rosterViewFormGroup.get('isUnallocatedShifts').enable();
                }

                if (this.rosterViewFormGroup.get('isUnallocatedShifts').value) {
                    this.rosterViewFormGroup.get('isRejectedShifts').disable();
                } else {
                    this.rosterViewFormGroup.get('isRejectedShifts').enable();
                }
            }
            if (value == RosterViewTypes.RosterBySubsidiaries) {
                this.showDownloadBtn = false;
                this.isUnallocatedToggle = false;
                this.pageSize = 10;
            }
            if (this.selectedViewIndex === 2) {
                this.pageSize = 10;
            }
        }
        this.rosterViewType = value;
        this.filtrationCriterion["rosterViewType"] = this.rosterViewType;
        this.rosterViewFormGroup.controls.rosterViewType.patchValue(this.rosterViewType);
        var filterCriteria = this.formFilterCliteria();
        this.formFiltercriteria(filterCriteria);
        this.filtrationCriterion["pageNo"] = 1;
        this.getPaginationLabelling();
        this.resetPaging();
        this.editService.getEventListDetails(this.filtrationCriterion);
    }

    formFiltercriteria(value) {
        this.groupingValue = value?.groupingId ?? null;

        this.clientFilteredValue = this.isActiveChecked === 1
            ? value?.clientId?.filter(x => x?.isActive)?.map(x => x?.userId) ?? []
            : value?.clientId?.map(x => x?.userId) ?? [];

        this.subsidiaryFilteredValue = !value?.subsidiaryId || value?.subsidiaryId?.length === 0
            ? []
            : value.subsidiaryId.includes(-1)
                ? [-1]
                : value.subsidiaryId.map(x => x?.subsidiaryId) ?? [];

        this.clientTypeFilteredValue = value?.clientTypeId?.map(x => x?.clientTypeId) ?? [];
        this.resourceFilteredValue = value?.resourceId?.map(x => x?.userId) ?? [];
        this.errorEventFilteredValue = value?.errorEventId?.map(x => x?.value) ?? [];
        this.caseManagerFilteredValue = value?.caseManagerId?.map(x => x?.userId) ?? [];
        this.shiftStatusFilteredValue = value?.shiftStatusId ?? -1

        this.isRejectedShifts = value?.isRejectedShifts ?? false;
        this.isUnallocatedShifts = value?.isUnallocatedShifts ?? false;

        this.filtrationCriterion["groupingId"] = value?.groupingId ?? [];
        this.filtrationCriterion["resourceId"] = value?.resourceId?.map(x => x?.userId) ?? [];
        this.filtrationCriterion["clientId"] = this.isActiveChecked === 1
            ? value?.clientId?.filter(x => x?.isActive)?.map(x => x?.userId) ?? []
            : value?.clientId?.map(x => x?.userId) ?? [];

        this.filtrationCriterion["subsidiaryId"] = (value?.subsidiaryId?.length === this.subsidiryList?.length || value?.subsidiaryId?.[0] === -1)
            ? []
            : value?.subsidiaryId?.map(x => x?.subsidiaryId) ?? [];

        this.filtrationCriterion["errorEventId"] = value?.errorEventId?.map(x => x?.value) ?? [];
        this.filtrationCriterion["clientTypeId"] = value?.clientTypeId?.map(x => x?.clientTypeId) ?? [];
        this.filtrationCriterion["caseManagerId"] = value?.caseManagerId?.map(x => x?.userId) ?? [];
        this.filtrationCriterion["shiftStatusId"] = value?.shiftStatusId ?? -1;
        this.filtrationCriterion["isRejectedShifts"] = value?.isRejectedShifts ?? false;
        this.filtrationCriterion["isUnallocatedShifts"] = value?.isUnallocatedShifts ?? false;
        this.filtrationCriterion["isUnallocatedShow"] = this.isUnallocatedToggle ?? false;
        this.filtrationCriterion["isBillableShiftsOnly"] = this.isBillableShiftsOnlyToggle ?? false;

        if (this.isActiveChecked) {
            this.rosterViewFormGroup.controls.clientId.setValue(
                this.rosterViewFormGroup.controls.clientId?.value?.filter(id => id?.isActive) ?? []
            );
            this.rosterViewFormGroup.controls.resourceId.setValue(
                this.rosterViewFormGroup.controls.resourceId?.value?.filter(id => id?.isActive) ?? []
            );
        }

        if ((this.filtrationCriterion['groupingId']?.length ?? 0) > 0
            || (this.filtrationCriterion['clientId']?.length ?? 0) > 0
            || (this.filtrationCriterion['subsidiaryId']?.length ?? 0) > 0
            || (this.filtrationCriterion['clientTypeId']?.length ?? 0) > 0
            || (this.filtrationCriterion['resourceId']?.length ?? 0) > 0
            || (this.filtrationCriterion['errorEventId']?.length ?? 0) > 0
            || this.filtrationCriterion['isUnallocatedShifts']
            || this.filtrationCriterion['isRejectedShifts']) {
        } else {
            let rosterReferenceTotalByView = this.originalTotal ?? 0;
            if (this.rosterViewType === RosterViewTypes.RosterByResources
                || this.rosterViewType === RosterViewTypes.RosterByClients
                || this.rosterViewType === RosterViewTypes.RosterBySubsidiaries) {
                rosterReferenceTotalByView = this.originalTotal ?? 0;
            }
        }

        if (this.filtrationCriterion["groupingId"]?.[0]
            || this.filtrationCriterion["clientTypeId"]?.[0]
            || this.filtrationCriterion["resourceId"]?.[0]
            || this.filtrationCriterion["clientId"]?.[0]
            || this.filtrationCriterion["subsidiaryId"]?.[0]
            || (this.filtrationCriterion["errorEventId"]?.length ?? 0) > 0
            || this.filtrationCriterion["isUnallocatedShifts"]
            || this.filtrationCriterion["isRejectedShifts"]
            || this.filtrationCriterion["caseManagerId"]?.[0]
            || this.filtrationCriterion["shiftStatusId"] !== -1) {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    getPaginationLabelling() {
        this.showDownloadBtn = true;
        if (this.rosterViewType == RosterViewTypes.RosterByClients) {
            this.pagingLabel = this.languageFile.default.App.Dashboard.Roster.ClientPagingLabel;
        }
        else if (this.rosterViewType == RosterViewTypes.RosterByResources) {
            this.pagingLabel = this.languageFile.default.App.Dashboard.Roster.ResourcePagingLabel;
        }
        else if (this.rosterViewType == RosterViewTypes.RosterBySubsidiaries) {
            this.pagingLabel = this.languageFile.default.App.Dashboard.Roster.SubsidiariesPagingLabel;
            this.showDownloadBtn = false;
        }
    }

    loadGoogleAPIScript() {
        const script = document.createElement('script')
        script.src = this.configs.googleBaseAPI + this.storageService.getLocalStorage('googleAPIKey') + '&libraries=places&language=en'
        document.head.append(script);
    }

    viewChangeHandler(view: any) {
        this.editService.selectedViewIndex = view;
    }

    dateChangeHandler(view: any) {
        let dateRange = view.dateRange;

        if (dateRange) {
            let startDate = moment(dateRange["start"]).toDate();
            this.resetPaging();
            this.filtrationCriterion = {
                start: startDate,
                end: moment(dateRange["end"]).subtract(1, 'days').toDate(),
                rosterViewType: this.rosterViewType,
                groupingId: this.groupingValue ? this.groupingValue : [],
                clientId: this.clientFilteredValue ? this.clientFilteredValue : [],
                caseManagerId: this.caseManagerFilteredValue ? this.caseManagerFilteredValue : [],
                shiftStatusId: this.shiftStatusFilteredValue ? this.shiftStatusFilteredValue : -1,
                subsidiaryId: this.subsidiaryFilteredValue
                    ? this.subsidiaryFilteredValue
                    : [],
                clientTypeId: this.clientTypeFilteredValue
                    ? this.clientTypeFilteredValue
                    : [],
                errorEventId: this.errorEventFilteredValue,
                resourceId: this.resourceFilteredValue
                    ? this.resourceFilteredValue
                    : [],
                isUnallocatedShifts: this.isUnallocatedShifts,
                isBillableShiftsOnly: this.isBillableShiftsOnlyToggle,
                isUnallocatedShow: this.isUnallocatedToggle,
                isRejectedShifts: this.isRejectedShifts,
                pageNo: this.currentPage,
            };
            this.editService.read(this.filtrationCriterion);
            this.referenceDetailsRetrievalEvent.emit([{ name: 1 }]);
        }
    }

    resetPaging() {
        this.currentPage = 1;
        this.skip = 0;
    }

    public isItemSelected(itemValue: string, controlName: string): boolean {
        if (this.formGroup.get(controlName).value)
            return this.formGroup
                .get(controlName)
                .value?.some((item) => item.subsidiaryId === itemValue);
        else return null;
    }

    getFilteredBillingTemplates() {
        const url = this.configs.rosterController + "GetFilteredBillingTemplates";
        var params: any = { clientTypeId: this.formGroup.get('eventClientTypeDetails').value, subsidiaryId: this.formGroup.get('eventSubsidiaries').value };
        this._dataService
            .getAllByGet<any>(url, params)
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            //Bind grid data
                            this.filteredClientBillingTemplates = data.returnObject;
                            if (this.isBillableShift && this.isBillableClientChanged) {
                                this.validateSleepoverShift();
                            }
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                (error) => () => {
                    console.log("error");
                    this.notificationService.error(null);
                }
            );

    }

    getEventDetails(
        initData: any,
        sender: any,
        event?: any,
        isEventDuplicate?: boolean
    ) {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "GetEventById";
        this.eventId = event && event?.id ? event.id : 0;
        var params: any = { eventId: this.eventId, isDataRefresh: false, isBillable: this.isBillableShift };
        this._dataService
            .getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            //Bind grid data
                            const response = data.returnObject;
                            this.isBillableClientChanged = false;
                            this.isRejected = response.eventResources?.some(val => val?.rejectComment != null) ? true : false;
                            if (this.isRejected) {
                                response.eventResources?.forEach(x => {
                                    stillUtc = moment.utc(x.rejectDateTime).toDate();
                                    x.rejectDateTime = stillUtc ? moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) : null;
                                })
                            }
                            this.loadGoogleAPIScript();
                            this.initlializeDebtorsForm();
                            if (!_.isEmpty(response)) {
                                response.createdDate = (moment.utc(response.createdDate).local().format(Constants.DATE_TIME_WITH_AM_PM));
                                if (response.updatedDate != null) {
                                    response.updatedDate = (moment.utc(response.updatedDate).local().format(Constants.DATE_TIME_WITH_AM_PM));
                                }
                                response.actualStart = moment
                                    .utc(new Date(response.actualStart).toISOString())
                                    .toDate();
                                response.actualEnd = moment
                                    .utc(new Date(response.actualEnd).toISOString())
                                    .toDate();
                                this.subsidiaryList = response.allSubsidiaries;
                                this.allSubsidiaryList = response.allSubsidiaries;
                                this.clientTypeListDetails = response.clientTypeListDetails.filter(val => val.clientTypeId !== 3);
                                if(response.shiftTypeDetails && response.shiftTypeDetails.length){
                                    this.shiftTypeListDetails = response.shiftTypeDetails.map(val => {
                                    return {
                                        shiftTypeId: Number(val.shiftTypeId),
                                        shiftTypeName: val.shiftTypeName
                                    };
                                });
                                    }                                
                                this.billableShiftTypes = response.billableShiftTypes.map(val => {
                                    return {
                                        shiftTypeId: Number(val.shiftTypeId),
                                        shiftTypeName: val.shiftTypeName
                                    };
                                });
                                this.isBillableShift = response.isBillableShift;
                                this.clientGridDocumentTypesData = response.eventDocuments;
                                this.selectedClientDocumentTypes = response.eventDocuments;
                                this.itemTypes = response.itemTypes;
                                this.selectedAddress = response.addressDetails;
                                this.shiftManagerDetails = response.shiftManagerDetails;
                                this.selectedEventDetails = response;
                                var stillUtc = moment.utc(this.selectedEventDetails?.shiftApprovedOrCancelledDateTime).toDate();
                                this.selectedEventDetails.shiftApprovedOrCancelledDateTime = stillUtc ? moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) : null;
                                if (this.selectedEventDetails?.deletedShiftDetails?.deletedDate) {
                                    const stillUtc = moment.utc(this.selectedEventDetails.deletedShiftDetails.deletedDate).toDate();
                                    this.selectedEventDetails.deletedShiftDetails.deletedDate = moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
                                }
                                this.fetchReferenceData(response);
                                this.isRecurrence = response.isRecurred;
                                this.isErrorneous = response.isErrorneous;
                                this.isMoveOnShift = response.isMoveOn;
                                this.isForceAcceptedShift = response.isForcedAccepted ? response.isForcedAccepted : JSON.parse(this.storageService.getLocalStorage('isAutoAcceptanceEnabled'));
                                if (this.isBillableShift && response.billableShiftTypeDetails) {
                                    this.billableShiftTypeId = response.billableShiftTypeDetails;
                                }
                                this.updateBillableTypeValidators();
                                //new shift
                                if (initData) {
                                    this.eventScheduleCurrentStatusId = EventScheduleStatus.draft;
                                    this.createFormGroup(initData, isEventDuplicate);
                                    this.selectedEventDetails["eventScheduleStatusId"] =
                                        EventScheduleStatus.draft;
                                    this.deriveEventUpdatableStatus(EventScheduleStatus.draft);
                                    sender.addEvent(this.formGroup);
                                    this.isfirstTime = true;
                                }
                                //shift edit
                                else {
                                    if (isEventDuplicate) {
                                        response.id = 0;
                                        response.isDuplicated = true;
                                        response.actualStart = event.start;
                                        response.actualEnd = event.end;
                                    }
                                    this.clientTypeId = response?.eventClientTypeDetails ? response.eventClientTypeDetails : 0;
                                    if (response.eventSubsidiaries && response.eventSubsidiaries.length > 0) {
                                        this.eventSubsidiaries = response.eventSubsidiaries;
                                        let start = moment.parseZone(response.actualStart, 'YYYY-MM-DD HH:mm:ss');
                                        let end = moment.parseZone(response.actualEnd, 'YYYY-MM-DD HH:mm:ss');
                                        this.loadUserList(start.format('YYYY-MM-DDTHH:mm:ss'), end.format('YYYY-MM-DDTHH:mm:ss'));
                                    }

                                    this.eventScheduleCurrentStatusId = response.eventScheduleStatusId;
                                    this.createFormGroup(response, isEventDuplicate);
                                    this.deriveEventUpdatableStatus(
                                        response.eventScheduleStatusId
                                    );
                                    sender.editEvent(response, { group: this.formGroup });
                                    this.isfirstTime = false;
                                    if (this.eventId > 0) {
                                        if (response.eventClientTypeDetails == ClientTypes.NotBillable) {
                                            this.isNonBillable = true;
                                            this.toggleNonBillable({ checked: true }, true);
                                            if (response.eventShiftTypeDetails) {
                                                this.formGroup.get('eventShiftTypeDetails').setValue(response.eventShiftTypeDetails);
                                            }
                                        }
                                        if (response.eventClients && response.eventClients.every(val => val.clientBillingtemplateId != null)) {
                                            this.isClientBillingTemplateIds = true;
                                        }
                                        this.defaultBillingTemplate = null;
                                        if (!(this.isBillableShift && response.billableShiftTypeDetails == this.billableShiftTypeCodes.KM)) {
                                            this.billingDetailFormGroup.patchValue({
                                                billingTemplate: (response.eventClients[0].clientBillingtemplateId).toString(),
                                            });
                                        }

                                        this.getDebtorForClients(response?.eventClients, response.eventScheduleStatusId);
                                    }

                                    setTimeout(() => {
                                        let startDate = moment
                                            .utc(new Date(data.returnObject.start).toISOString())
                                            .toDate();
                                        let endDate = moment
                                            .utc(new Date(data.returnObject.end).toISOString())
                                            .toDate();
                                        this.formGroup.get("start").patchValue(startDate);
                                        this.formGroup.get("end").patchValue(endDate);
                                        this.scheduleDuration = this.getScheduleDuration(
                                            startDate,
                                            endDate
                                        );
                                        this.clientGrid.expandRow(0);
                                    }, 1500);
                                }
                                if (this.isBillableShift) {
                                    this.formGroup.get("billableShiftType").patchValue(response.billableShiftTypeDetails);
                                    this.clientTypeName = this.clientTypeId > 0 ? this.clientTypeListDetails.find(a => a.clientTypeId == this.clientTypeId).clientTypeName : '';
                                }
                                if(this.isEditMode){
                                    this.enableFromToDates();
                                }                 
                                this.formGroup.get('addressDetails').disable();
                            }
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                (error) => () => {
                    console.log("error");
                    this.notificationService.error(null);
                }
            );
    }

    public async getDebtorForClients(clients, statusId) {
        for (let i = 0; i < clients.length; i++) {
            let debtorId = null;
            if (this.clientTypeId == ClientTypes.NDIS)
                debtorId = clients[i]?.clientBillingDetails[0]?.debtorId;
            else if (this.clientTypeId == ClientTypes.AgedCare)
                debtorId = clients[i]?.agedCareClientBillingDetails[0]?.debtorId;
            else if (this.clientTypeId == ClientTypes.ICare)
                debtorId = clients[i]?.iCareClientBillingDetails[0]?.debtorId;
            else if (this.clientTypeId == ClientTypes.Private)
                debtorId = clients[i]?.privateClientBillingDetails[0]?.debtorId;

            if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation || this.billableShiftTypeId === this.billableShiftTypeCodes.Service))
                debtorId = this.travelLineItems[0].debtorId

            await this.getDebtorsByClientId(clients[i]?.userId, debtorId, i, statusId);
        }
        this.bindClientGrid();
    }

    getDebtorsByClientId(clientId, debtorId: number = null, acc: number = null, statusId: number = 0) {
        return new Promise<void>(async (resolve, reject) => {
            try {
                if (this.isBillableShift) {
                    this.gridClients = [];
                    this.debtorsFormArray?.controls[acc]?.setValue(null);
                }
                let index = this.gridClients?.length > 0 ? this.gridClients.findIndex(val => val.id === clientId) : -1;
                if (index > -1) {
                    this.gridClients.splice(index, 1);
                    this.debtorsFormArray.removeAt(index);
                }
                let clientData = {
                    id: clientId,
                    debtors: []
                };
                this.blockUIService.startBlockUILoader();
                const actionUrl = this.configs.debtorController + 'GetDebtorsByClientId';
                const params: any = { clientId: clientId };
                const data = await this._dataService.getAllByGet<any>(actionUrl, params).toPromise();
                if (data !== null) {
                    if (!data.isError) {
                        if (statusId === EventScheduleStatus.published || statusId === EventScheduleStatus.approved) {
                            clientData.debtors = data.returnObject?.map((x) => {
                                if (!x.isActive) {
                                    x.name = x.name + " (" + x.statusName + ")";
                                }
                                return x;
                            });
                        } else {
                            clientData.debtors = data.returnObject?.filter(elm => elm.isActive);
                        }
                        this.gridClients.push(clientData);
                        if (debtorId) {
                            this.debtorsFormArray?.controls[acc]?.setValue(debtorId);
                            if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation || this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
                                this.travelBillingContact.setValue(debtorId);
                            }

                        } else {
                            let defaultDebtor = data.returnObject?.filter(elm => elm.isActive && elm.isDefault);
                            let customerIndex = this.gridClients.findIndex(val => val.id === clientId);
                            if (defaultDebtor && defaultDebtor.length > 0) {
                                this.debtorsFormArray?.controls[customerIndex]?.setValue(defaultDebtor[0].id);
                                if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation || this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
                                    this.travelBillingContact.setValue(defaultDebtor[0].id);
                                }
                            }
                        }
                    }
                } else {
                    this.notificationService.error(null);
                }
                resolve(); // Resolve the Promise when the API call is done
            } catch (error) {
                this.notificationService.error(null);
                reject(error); // Reject the Promise if there's an error
            } finally {
                this.blockUIService.stopBlockUILoader();
            }
        })
    }

    expandSteps() {
        const interval = setInterval(() => {
            const elems = document.getElementsByClassName("mat-step-icon");
            if (!!elems) {
                for (let i = 0; i < this.stepper._steps.length; i++) {
                    this.stepper.next();
                    this.stepper.steps.forEach((step, index) => (step.state = "done"));
                }
                const headers = document.getElementsByClassName("mat-step-header");
                for (let i = 0; i < headers.length; i++) {
                    headers[i].classList.add("completed-panel");
                }
                clearInterval(interval);
            }
        }, 100);
    }

    fetchReferenceData(data: any) {
        var referenceData = data.referenceData;
        this.billingTemplates = _.where(referenceData, {
            typeId: ReferenceDataTypes.EVENTSCHEDULE_CLIENT_BILLING_TEMPLATES,
        }) as IReferenceData[];
        this.billingTemplates = this.billingTemplates.sort((a, b) => Number(a.value) - (Number(b.value)));
        this.shiftPeriodList = _.where(referenceData, {
            typeId: ReferenceDataTypes.SHIFT_PERIOD,
        }).map(val => {
            return {
                shiftPeriodId: Number(val.value),
                shiftPeriodName: val.name
            };
        }) as IReferenceData[];
    }

    public getClientBillingTemplate(id: number): any {
        const billingTemplate = this.clientBillingTemplates.find(
            (x) => Number(x.value) == id
        );
        return billingTemplate;
    }

    createClientFormGroup(dataItem) {
        this.clientBillingFormGroup = new UntypedFormGroup({
            clientBillingtemplateId: new UntypedFormControl(
                dataItem.clientBillingtemplateId + ""
            ),
        });
        return this.clientBillingFormGroup;
    }

    createDebtorForm(data) {
        this.debtorsFormArray.clear();
        data?.eventClients.forEach(client => {
            this.debtorsFormArray.push(new UntypedFormControl({ value: null, disabled: data.eventScheduleStatusId === EventScheduleStatus.published || data.eventScheduleStatusId === EventScheduleStatus.approved || data.eventScheduleStatusId === EventScheduleStatus.cancelled || data.eventScheduleStatusId === EventScheduleStatus.deleted }));
        });
    }

    public assignValues(target: any, source: any): void {
        Object.assign(target, source);
    }

    createFormGroupShifts(dataItem, isClientForm: boolean) {
        const inputDates = this.getValidInputDates(dataItem);

        this.shiftBoundaryDetailsFormGroup = new UntypedFormGroup({});

        if (!isClientForm) {
            this.shiftBoundaryDetailsFormGroup.addControl(
                "rosterStart",
                new UntypedFormControl(inputDates["rosterStart"])
            );
            this.shiftBoundaryDetailsFormGroup.addControl(
                "rosterFinish",
                new UntypedFormControl(inputDates["rosterFinish"])
            );

            if (!dataItem.isShiftStartEditable) {
                this.shiftBoundaryDetailsFormGroup.get("rosterStart").disable();
            }
            if (!dataItem.isShiftEndEditable) {
                this.shiftBoundaryDetailsFormGroup.get("rosterFinish").disable();
            }
        } else {
            this.shiftBoundaryDetailsFormGroup.addControl(
                "clientBillingtemplateId",
                new UntypedFormControl(dataItem["clientBillingtemplateId"] + "")
            );
        }
        return this.shiftBoundaryDetailsFormGroup;
    }

    private closeEditorGrid(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.shiftBoundaryDetailsFormGroup = undefined;
    }

    public editHandler({ sender, rowIndex, dataItem }, isSplitShifts: boolean) {
        this.closeEditorGrid(sender);
        const inputDates = this.getValidInputDates(dataItem);
        this.createFormGroupShifts(dataItem, isSplitShifts);

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.shiftBoundaryDetailsFormGroup);
    }

    public cancelHandlerGrid({ sender, rowIndex }: CancelEventGrid) {
        this.closeEditorGrid(sender, rowIndex);
    }

    public saveHandlerShifts(
        { sender, rowIndex, formGroup, isNew, dataItem }: GridSaveEvent,
        clientData: any
    ) {
        const formattedDates = this.getFormattedDisplayDates(
            formGroup.getRawValue()
        );
        const isRosterStartUpdated = formGroup.get("rosterStart")?.dirty;
        const isRosterFinishUpdated = formGroup.get("rosterFinish")?.dirty;

        const isInputsValid = this.validateRosterBoundaryInputs(
            formattedDates,
            rowIndex,
            isRosterStartUpdated,
            isRosterFinishUpdated,
            clientData["clientBillingDetails"] ? clientData["clientBillingDetails"] : clientData,
            dataItem["shiftTypeId"],
            this.clientTypeId
        );
        if (
            isInputsValid &&
            formattedDates["rosterStart"] === dataItem.rosterStart &&
            formattedDates["rosterFinish"] === dataItem.rosterFinish
        ) {
            formGroup.value["rosterStart"] = dataItem.rosterStart;
            formGroup.value["rosterFinish"] = dataItem.rosterFinish;

            this.updateAdjacentShiftBoundary(formGroup.value, {
                rowIndex: rowIndex,
                dataItem: dataItem,
                updatedFields: {
                    isRosterStartUpdated: isRosterStartUpdated,
                    isRosterFininshUpdated: isRosterFinishUpdated,
                },
                clientBillingDetails: clientData["clientBillingDetails"] ? clientData["clientBillingDetails"] : clientData,
            }, this.clientTypeId);
            const isSuccessful = this.injectSleepoverShift(
                dataItem,
                formGroup.value,
                rowIndex,
                clientData["clientBillingDetails"] ? clientData["clientBillingDetails"] : clientData
            );
            if (isSuccessful) {
                this.assignValues(dataItem, formGroup.value);

                //access parent item when click on splits
                if (clientData) {
                    if (isRosterStartUpdated || isRosterFinishUpdated) {
                        dataItem.splitShiftDetails = [];
                        this.clearSplitDetailsOfBoundaryUpdatedRows(
                            rowIndex,
                            isRosterStartUpdated,
                            isRosterFinishUpdated,
                            clientData["clientBillingDetails"] ? clientData["clientBillingDetails"] : clientData
                        );
                    }
                }
                sender.closeRow(rowIndex);
            }
        } else {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg
            );
        }
    }

    injectSleepoverShift(
        data: any,
        formData: any,
        rowIndex: number,
        clientBillingDetails: any
    ) {
        const followingRowIndex = rowIndex + 1;
        const followingRow = clientBillingDetails[followingRowIndex];
        if (
            data["shiftTypeId"] == 4 &&
            followingRow &&
            followingRow["shiftTypeId"] == 1
        ) {
            const isInputsValid = this.validateBoundariesForSleepoverInputs(
                formData,
                rowIndex,
                clientBillingDetails,
                this.clientTypeId
            );
            if (isInputsValid) {
                const qty = this.calculateShiftDuration({
                    rosterFinish: followingRow["rosterStart"],
                    rosterStart: formData["rosterFinish"],
                });
                if (qty > 0) {
                    const newBillingItem = {
                        agreementHeaderPricingDetailId: null,
                        agreementPaymentMethod: null,
                        agreementPaymentMethodId: null,
                        baseRate: null,
                        billingAmount: 0,
                        debtor: null,
                        debtorId: null,
                        eventScheduleClientId: data["eventScheduleClientId"],
                        id: 0,
                        isAddTravel: null,
                        isInvoiced: null,
                        isShiftEndEditable: false,
                        isShiftStartEditable: true,
                        itemDescription: null,
                        itemNumber: null,
                        lineItemId: 0,
                        noOfResources: 1,
                        priceListPriceHeaderDetailId: null,
                        quantity: qty,
                        rosterFinish: followingRow["rosterStart"],
                        rosterStart: formData["rosterFinish"],
                        shiftTypeId: 3,
                        shiftTypeName:
                            this.languageFile.default.App.Dashboard.Roster
                                .WeekdayNightShiftLabel,
                        splitShiftDetails: [],
                        statusId: 0,
                        userId: data["userId"],
                    };

                    clientBillingDetails.splice(followingRowIndex, 0, newBillingItem);
                    this.bindClientGrid();
                }
                else {
                    followingRow['rosterStart'] = formData['rosterFinish'];
                    followingRow.quantity = this.calculateShiftDuration(followingRow);
                }
            } else {
                this.notificationService.error(
                    this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg
                );
                return false;
            }
        }
        return true;
    }

    saveHandlerClientDetails({
        sender,
        rowIndex,
        formGroup,
        isNew,
        dataItem,
    }: GridSaveEvent) {
        this.assignValues(dataItem, formGroup.value);
        sender.closeRow(rowIndex);
        this.getClientBillingDetails([dataItem], null, false, true, true);
    }

    refreshEventScheduleData(data: any) {
        this.eventId = data.id;
        this.itemTypes = data.itemTypes;
        this.selectedAddress = data.addressDetails;
        this.shiftManagerDetails = data.shiftManagerDetails;
        this.selectedEventDetails = data;
        var stillUtc = moment.utc(this.selectedEventDetails?.shiftApprovedOrCancelledDateTime).toDate();
        this.selectedEventDetails.shiftApprovedOrCancelledDateTime = stillUtc ? moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) : null;
        if (this.selectedEventDetails?.deletedShiftDetails?.deletedDate) {
            const stillUtc = moment.utc(this.selectedEventDetails.deletedShiftDetails.deletedDate).toDate();
            this.selectedEventDetails.deletedShiftDetails.deletedDate = moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
        }
        this.eventScheduleCurrentStatusId = data.eventScheduleStatusId;
        this.isRecurrence = data.isRecurred;
        this.isErrorneous = data.isErrorneous;
        this.gridClients = [];
        this.createFormGroup(data, false);
        this.deriveEventUpdatableStatus(data.eventScheduleStatusId);
        this.getDebtorForClients(data?.eventClients, data.eventScheduleStatusId);
    }

    public getEventStyles = (args: EventStyleArgs) => {
        return {
            backgroundColor:
                args.event.dataItem.EventTypeId === 2 ? "#fdf6f6" : "#f8faff",
            borderColor:
                args.event.dataItem.EventTypeId === 2 ? "#e67878" : "#0269d4",
        };
    };

    private invokeEventScheculdeCreation(
        sender,
        start,
        end,
        isAllDay,
        resources
    ) {
        if (this.isShiftCreateEditAllowed) {
            if (this.isEditMode) {
                this.closeEditor(sender);
                //gets event details
                var actualStart = start.setHours(9);
                var actualEnd = end.setHours(start.getHours() - 23);
                this.resourcesList = [];
                this.allResourcesList = [];
                this.shiftManagersList = [];
                this.allShiftManagerList = [];
                this.clientsList = [];
                this.allClientsList = [];
                this.getEventDetails(
                    { sender, actualStart, actualEnd, isAllDay, resources },
                    sender
                );
                this.addSidenavbar();
                this.isNonBillable = false;
            }
        }
    }

    public createShift(): void {
        this.isBillableShift = false;
        this.billableShiftTypeId = null;
        var start = new Date(new Date().setHours(12, 0, 0, 0));
        var end = new Date(new Date().setHours(12, 0, 0, 0));
        end.setDate(start.getDate() + 1);
        this.invokeEventScheculdeCreation(this.scheduler, start, end, true, []);
    }

    public createShiftBillable(): void {
        this.isBillableShift = true;
        var start = new Date(new Date().setHours(12, 0, 0, 0));
        var end = new Date(new Date().setHours(12, 0, 0, 0));
        end.setDate(start.getDate() + 1);
        this.travelLineItems = [];
        this.invokeEventScheculdeCreation(this.scheduler, start, end, true, []);
    }

    public slotDblClickHandler({
        sender,
        start,
        end,
        isAllDay,
        resources,
    }: SlotClickEvent): void {
        this.isBillableShift = (resources[0]?.userId === -2);
        if (this.isBillableShift) {
            this.travelLineItems = [];
        }
        this.invokeEventScheculdeCreation(sender, start, end, isAllDay, resources);
    }

    bindResourceGrid() {
        this.resourceGridData = process(this.selectedResources, this.state);
    }

    public eventDblClickHandler({ sender, event }: EventClickEvent): void {

        this.loadEventSchduleDetails(sender, event?.dataItem);
    }

    public openEditPopup(event: any): void {
        this.loadEventSchduleDetails(this.scheduler, event);
    }

    private loadEventSchduleDetails(sender, dataItem) {
        this.closeEditor(sender);
        //gets event details
        this.getEventDetails(null, sender, dataItem, false);
        this.addSidenavbar();
        this.expandSteps();
        this.isNonBillable = false;
    }

    public createFormGroup(data: any, isEventDuplicate: boolean) {
        let dataItem = data;
        dataItem.start = moment
            .utc(new Date(dataItem.actualStart).toISOString())
            .toDate();
        dataItem.end = moment
            .utc(new Date(dataItem.actualEnd).toISOString())
            .toDate();
        if (!this.formGroup) {
            this.formGroup = this.formBuilder.group({
                start: ["", Validators.required],
                end: ["", Validators.required],
                shiftManager: [this.shiftManagerDetails?.userId, Validators.required],
                isAllDay: false,
                eventClientTypeDetails: new UntypedFormControl("", [
                    CustomValidators.invalidValueValidator,
                ]),
                title: new UntypedFormControl(""),
                description: new UntypedFormControl(""),
                resourceId: new UntypedFormControl(1),
                noOfResourcesRequired: new UntypedFormControl(null, [Validators.min(0)]),
                addressDetails: this.formBuilder.group({
                    address: new UntypedFormControl(""),
                }),
                eventSubsidiaries: new UntypedFormControl("", [Validators.required]),
                isForcedAccepted: new UntypedFormControl(this.isForceAcceptedShift),
                isMealBreak: new UntypedFormControl(false),
                isMoveOn: new UntypedFormControl(false),
                mealBreakDuration: new UntypedFormControl(),
                totalTravelDistance: new UntypedFormControl(),
                eventClients: new UntypedFormControl("", [Validators.required]),
                eventDocuments: new UntypedFormControl(""),
                eventShiftTypeDetails: new UntypedFormControl(null),
                billableShiftType: new UntypedFormControl(null),
                shiftPeriod: new UntypedFormControl(null, [CustomValidators.dynamicRequiredValidator(this.isShiftPeriodEnable && !this.isBillableShift)])
            });
        }
        if (data?.eventClients && data.eventClients?.length > 0) {
            this.createDebtorForm(data);
        }
        if (dataItem) {
            if (dataItem.eventSubsidiaries && dataItem.eventSubsidiaries.length > 0) {
                this.prevSubsidiaryValue = dataItem.eventSubsidiaries[0].subsidiaryId;
                dataItem.eventSubsidiaries = dataItem.eventSubsidiaries[0].subsidiaryId;
            }
            this.filteredClientBillingTemplates = dataItem.subsidiaryBillingTemplates;
            this.formGroup.patchValue(dataItem);
            this.formGroup.get("start").patchValue(dataItem.start);
            this.formGroup.get("end").patchValue(dataItem.end);

            if (!dataItem["id"] && !isEventDuplicate) {
                this.formGroup.get("eventClientTypeDetails").patchValue(0);
                this.formGroup.get("eventClientTypeDetails").markAsTouched();
                this.formGroup.get("eventClientTypeDetails").updateValueAndValidity;
                this.formGroup.get("title").markAsTouched();
                this.formGroup.get("title").updateValueAndValidity;
                this.formGroup.get("eventSubsidiaries").markAsTouched();
                this.formGroup.get("eventSubsidiaries").updateValueAndValidity;
                //shift type
                this.formGroup.get("eventShiftTypeDetails").patchValue(0);
                this.formGroup.get("eventShiftTypeDetails").markAsTouched();
                this.formGroup.get("eventShiftTypeDetails").updateValueAndValidity;
            } else {
                this.clientTypeId = dataItem.eventClientTypeDetails;
                this.alterEventCreationSteps(
                    this.clientTypeId,
                    dataItem["eventShiftTypeDetails"]
                );
                this.changeShiftType(dataItem["eventShiftTypeDetails"]);
            }
            this.clientTypeId = this.formGroup.get("eventClientTypeDetails").value;
            this.clientBillingTemplates = _.where(this.billingTemplates, {
                filterId: this.clientTypeId,
                groupCode: 1
            });

            if (this.filteredClientBillingTemplates && this.filteredClientBillingTemplates.length > 0) {
                let tmpFilteredBillingTemplates = [];
                this.filteredClientBillingTemplates.forEach(a => {
                    var fbt = this.clientBillingTemplates.find(b => a == Number(b.value));
                    if (fbt) {
                        tmpFilteredBillingTemplates.push(fbt);
                    }
                });
                this.clientBillingTemplates = tmpFilteredBillingTemplates;
            }

            var tmpShiftEndDate = moment(this.formGroup.get('end').value);
            var currentDate = moment();
            this.isPastShift = currentDate.isAfter(tmpShiftEndDate);
            this.updateFormdData(dataItem);
        }
        if (dataItem.eventScheduleStatusId === this.eventScheduleStatusCodes.published || dataItem.eventScheduleStatusId === this.eventScheduleStatusCodes.approved || dataItem.eventScheduleStatusId === this.eventScheduleStatusCodes.cancelled || data.eventScheduleStatusId === EventScheduleStatus.deleted) {
            this.billingDetailFormGroup.disable();
        } else {
            this.billingDetailFormGroup.enable();
        }
    }

    changeClientType(val) {
        if (!this.prevClientTypeId && val === ClientTypes.NotBillable) {
            this.toggleNonBillable({ checked: true });
        }
        if (this.formGroup.get("eventSubsidiaries")?.value !== "" || this.formGroup.get("eventSubsidiaries")?.value) {
            this.prevClientTypeId = this.clientTypeId;
        }
        const clients =
            this.selectedClients !== undefined &&
            this.selectedClients !== null &&
            this.selectedClients.length > 0;
        const resource =
            this.selectedResources !== undefined &&
            this.selectedResources !== null &&
            this.selectedResources.length > 0;
        const shiftManager = this.shiftManagerDetails !== undefined &&
            this.shiftManagerDetails !== null

        this.clientTypeId = val;
        if (this.prevClientTypeId > 0) {
            this.formGroup.get('shiftManager').setValue(null);
        }

        if (this.clientTypeId && this.clientTypeId != ClientTypes.NotBillable) {
            this.clientBillingTemplates = _.where(this.billingTemplates, {
                filterId: val,
                groupCode: 1
            });

            this.assignDefaultBillingTemplate(this.selectedClients);
        }
        if ((clients || resource || shiftManager)
            && (this.prevClientTypeId && (this.prevClientTypeId !== 0 || this.prevClientTypeId !== null))
            && (this.formGroup.get('eventSubsidiaries').value
                && (this.formGroup.get('eventSubsidiaries').value !== 0 || this.formGroup.get('eventSubsidiaries').value !== null))) {
            const modelObject = {
                message: this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                    .ConfirmationMessage.MessageClientType,
                buttonOne:
                    this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ConfirmationMessage.Yes,
                buttonTwo:
                    this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ConfirmationMessage.No,
            };
            const dialogRef = this.rosterDialogComponent.open(
                ConfirmationDialogComponent,
                {
                    data: modelObject,
                    disableClose: true,
                    width: "330px",
                    panelClass: "hcc-cd",
                }
            );
            dialogRef
                .afterClosed()
                .toPromise()
                .then((res) => {
                    if (res) {
                        this.isClientBillingTemplateIds = null;
                        if (clients) {
                            this.selectedClients = [];
                            this.gridClients = [];
                            this.debtorsFormArray.clear();
                            this.formGroup.controls.eventClients.setValue("");
                        }

                        if (resource) {
                            this.selectedResources = [];
                        }

                        if (shiftManager) {
                            this.shiftManagerRef.value = null;
                            this.shiftManagerRef.defaultItem = this.defaultShiftManager;
                            this.shiftManagerDetails = this.defaultShiftManager;
                        }

                        if (this.formGroup.get('addressDetails').get('address').value) {
                            this.formGroup.get('addressDetails').get('address').setValue(null);
                            this.selectedAddress = null;
                        }
                        if (this.clientTypeId != ClientTypes.NotBillable) {
                            this.formGroup
                                .get("eventSubsidiaries")
                                .setValue(null);
                        } else {
                            this.toggleNonBillable({ checked: true });
                        }
                        this.accordion.closeAll();
                        this.alterEventCreationSteps(this.clientTypeId, 0);
                        if (this.formGroup.controls.eventClientTypeDetails.value && this.formGroup.controls.eventSubsidiaries.value) {
                            this.eventSubsidiaries = this.subsidiaryList.filter(val => val.subsidiaryId === this.formGroup.controls.eventSubsidiaries.value);
                            let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
                            let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
                            this.loadUserList(start.format('YYYY-MM-DDTHH:mm:ss'), end.format('YYYY-MM-DDTHH:mm:ss'));
                        }
                    } else {
                        this.clientTypeId = this.prevClientTypeId;
                        this.formGroup
                            .get("eventClientTypeDetails")
                            .setValue(this.prevClientTypeId);
                        this.clientBillingTemplates = _.where(this.billingTemplates, {
                            filterId: this.prevClientTypeId,
                            groupCode: 1
                        });
                        this.assignDefaultBillingTemplate(this.selectedClients);
                    }
                    this.enableFromToDates();
                });
        } else {
            if (this.prevClientTypeId && val === ClientTypes.NotBillable) {
                this.toggleNonBillable({ checked: true });
            }
            if (this.formGroup.controls.eventClientTypeDetails.value && this.formGroup.controls.eventSubsidiaries.value) {
                this.eventSubsidiaries = this.subsidiaryList.filter(val => val.subsidiaryId === this.formGroup.controls.eventSubsidiaries.value);
                let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
                let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
                this.loadUserList(start.format('YYYY-MM-DDTHH:mm:ss'), end.format('YYYY-MM-DDTHH:mm:ss'));
            }
            this.enableFromToDates();
        }
    }

    enableFromToDates() {
        if ((this.formGroup.get('eventClientTypeDetails').value || (this.isBillableShift && this.formGroup.get('billableShiftType').value)) && this.formGroup.get('eventSubsidiaries').value) {
            this.formGroup.get('start').enable();
            this.formGroup.get('end').enable();
        } else {
            this.formGroup.get('start').disable();
            this.formGroup.get('end').disable();
        }
    }

    refreshSteps() {

        const interval = setInterval(() => {
            const elems = document.getElementsByClassName('mat-step-icon');
            if (!!elems) {
                for (let i = 0; i < this.stepper._steps.length; i++) {
                    this.stepper.next();
                    this.stepper.steps.forEach((step, index) => {
                        step.state = step.isErrorState ? 'edit' : 'done';
                    });
                }
                const headers = document.getElementsByClassName('mat-step-header');
                for (let i = 0; i < headers.length; i++) {
                    headers[i].classList.add('completed-panel');
                }
                clearInterval(interval);
            }
        }, 100);
    }

    alterEventCreationSteps(shiftTypeId: number, assignedShiftTypeId: number) {
        let initialChangingPoint = 3;
        const shiftTypeCategory = shiftTypeId == ClientTypes.NotBillable ? 6 : 0;

        for (let [key, value] of this.shiftCreationSteps) {
            if (value.shiftTypeId.includes(shiftTypeCategory)) {
                value.stepNo = ++initialChangingPoint;
            }
        }
        //imposes mandatory field behaviour based on shift type
        if (shiftTypeId == ClientTypes.NotBillable) {
            this.formGroup.get('eventClients').clearValidators();
            this.formGroup.get('eventShiftTypeDetails').patchValue(assignedShiftTypeId);
            this.formGroup.get('eventShiftTypeDetails').setValidators([CustomValidators.invalidValueValidator]);
            this.formGroup.controls['isForcedAccepted'].setValue(this.isForceAcceptedShift);
            this.formGroup.controls['isMealBreak'].setValue(false);
            this.formGroup.controls['mealBreakDuration'].setValue(0);
        }
        else {
            this.formGroup.get('eventClients').setValidators([Validators.required]);
            this.formGroup.get('eventShiftTypeDetails').clearValidators();
            this.formGroup.get('totalTravelDistance').clearValidators();
            this.formGroup.get('totalTravelDistance').markAsTouched();
            this.formGroup.get('totalTravelDistance').updateValueAndValidity();
        }
        this.formGroup.get('eventClients').markAsTouched();
        this.formGroup.get('eventClients').updateValueAndValidity();
        this.formGroup.get('eventShiftTypeDetails').markAsTouched();
        this.formGroup.get('eventShiftTypeDetails').updateValueAndValidity();
    }

    changeShiftType(value: number) {
        //controls field validations when selecting travel options
        if (value === 3) {
            this.formGroup
                .get("totalTravelDistance")
                .setValidators([Validators.required]);
        } else {
            this.formGroup.get("totalTravelDistance").clearValidators();
        }
        this.formGroup.get("totalTravelDistance").markAsTouched();
        this.formGroup.get("totalTravelDistance").updateValueAndValidity();
    }


    changeBillableShiftType(value: number) {
        this.billableShiftTypeId = value;
        this.updateBillableTypeValidators();
        this.setDefaultDateTime();
        if (this.gridClients.length > 0) {
            this.validateSleepoverShift();
        }
    }

    updateBillableTypeValidators() {
        if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation || this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
            this.billingDetailFormGroup.get('travelDistance')
                .setValidators([Validators.required, Validators.max(1000), Validators.min(0.01)]);
        } else {
            this.billingDetailFormGroup.get('travelDistance').clearValidators();
        }
    }

    updateFormdData(gridData: any) {
        if (gridData.eventClients && gridData.eventClients.length) {
            this.selectedClients = gridData.eventClients;
            this.updateClientBillingDetailsPerClientType(gridData);
            let tmpBillingTemplate = _.where(this.billingTemplates, {
                value: this.selectedClients[0].clientBillingtemplateId ? this.selectedClients[0].clientBillingtemplateId.toString() : 0,
            });
            if (tmpBillingTemplate && tmpBillingTemplate.length > 0) {
                this.isCustomBillingTemplate = tmpBillingTemplate[0].order == 1;
                this.isDeletedTemplate = tmpBillingTemplate[0].groupCode == 0;
                if (this.isDeletedTemplate && this.isPastShift) {
                    if (this.eventScheduleCurrentStatusId == EventScheduleStatus.draft || this.eventScheduleCurrentStatusId == EventScheduleStatus.unpublished) {
                        this.billingDetailFormGroup.get('billingTemplate').setValue(null);
                        this.clientBillingTemplates = _.filter(this.clientBillingTemplates, item => item.value != tmpBillingTemplate[0].value, this);
                        _.each(this.selectedClients, function (client) {
                            client.clientBillingDetails = [];
                        });
                    } else {
                        this.clientBillingTemplates.push(...tmpBillingTemplate);
                    }
                }
            }
            this.bindClientGrid();
            this.getResourcesList(this.formGroup.get('start').value, this.formGroup.get('end').value);
            if (!(tmpBillingTemplate && tmpBillingTemplate.length > 0)) {
                this.billingDetailFormGroup.get('billingTemplate').setValue(null);
            }
        }
        if (gridData.eventResources && gridData.eventResources.length) {
            this.selectedResources = gridData.eventResources.map(data => {
                data.empId = data.userId;
                return data;
            });
            this.bindResourceGrid();
        }
        if (
            gridData.eventBusinessPartners &&
            gridData.eventBusinessPartners.length
        ) {
            this.selectedBusinessPartners = gridData.eventBusinessPartners;
            this.businessPartnerGridData = process(
                this.selectedBusinessPartners,
                this.state
            );
        }
        if (gridData.itemDetails && gridData.itemDetails.length) {
            this.selectedItems = gridData.itemDetails;
            this.itemsGridData = process(this.selectedItems, this.state);
        }

        this.scheduleDuration = this.getScheduleDuration(
            gridData.start,
            gridData.end
        );

        this.formGroup.get("start").valueChanges.subscribe((value) => {
            let start = this.formGroup.get("start").value;
            let end = this.formGroup.get("end").value;
            this.scheduleDuration = this.getScheduleDuration(start, end);
        });

        this.formGroup.get("end").valueChanges.subscribe((value) => {
            let start = this.formGroup.get("start").value;
            let end = this.formGroup.get("end").value;
            this.scheduleDuration = this.getScheduleDuration(start, end);
        });

        if (gridData.shiftManagerDetails) {
            this.shiftManagerDetails = gridData.shiftManagerDetails;
        }
    }

    private updateClientBillingDetailsPerClientType(eventDetails: any) {
        if (eventDetails["eventClientTypeDetails"] == 4) {
            _.each(this.selectedClients, function (client) {
                client.clientBillingDetails = client.agedCareClientBillingDetails;
            });
        }
        if (eventDetails["eventClientTypeDetails"] == 5) {
            _.each(this.selectedClients, function (client) {
                client.clientBillingDetails = client.iCareClientBillingDetails;
            });
        }
        if (eventDetails["eventClientTypeDetails"] == 2) {
            _.each(this.selectedClients, function (client) {
                client.clientBillingDetails = client.privateClientBillingDetails;
            });
        }
        if (this.isBillableShift) {
            let savedTravelLineItem = _.filter(
                this.selectedClients[0].clientBillingDetails,
                function (billingItem) {
                    return billingItem.shiftTypeId == ShiftTypes.travel
                },
                this
            );
            this.selectedClients[0].clientBillingDetails = _.filter(
                this.selectedClients[0].clientBillingDetails,
                function (billingItem) {
                    return billingItem.shiftTypeId !== ShiftTypes.travel
                },
                this
            );
            if (this.selectedClients.length > 0) {
                if (savedTravelLineItem && savedTravelLineItem.length > 0) {
                    this.travelLineItems = [];
                    savedTravelLineItem[0].userId = this.selectedClients[0].userId;
                    this.travelLineItems.push(savedTravelLineItem[0]);
                    this.billingDetailFormGroup.get("travelDistance").patchValue(savedTravelLineItem[0].travelDistance);
                } else if (this.selectedClients[0].clientBillingDetails && this.selectedClients[0].clientBillingDetails.length > 0 && this.selectedClients[0].clientBillingDetails[0].shiftTypeId === ShiftTypes.publicHoliday) {
                    this.travelLineItems = [];
                    this.billingDetailFormGroup?.get('travelDistance').setValue(null);
                    this.resetTravelLineItems(this.selectedClients[0].userId, eventDetails.start, eventDetails.end);
                }
            }
        }
    }

    public cancelHandler({ sender }: CancelEvent): void {
        this.closeEditor(sender);
        this.addSidenavbar(false);
    }

    public closeEventSchedule() {
        this.selectedResourcePercentUtilized = [];
        this.warningMsg = null;
        this.gridClients = [];
        this.cancelHandler({
            sender: this.scheduler,
            isNew: false,
            formGroup: this.formGroup,
            dataItem: null,
            action: null,
        });
    }

    public removeHandler(data): void {
        if (data?.dataItem?.statusId === EventScheduleStatus.approved || data?.dataItem?.statusId === EventScheduleStatus.cancelled) {
            //Approved
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster.RosterDeletionErrorMsg
            );
            return;
        }
        if (!data?.dataItem?.isRecurred) {
            let modelObject = {
                message: this.languageFile.default.App.Dashboard.Roster.UserConfirmationOnShiftDeletion,
                isEntryDeletion: true,
                buttonOne: "Yes",
                buttonTwo: "No",
            };
            const dialogRef = this.rosterDialogComponent.open(
                ConfirmationDialogComponent,
                {
                    data: modelObject,
                    disableClose: true,
                    width: "500px",
                    panelClass: "hcc-cd",
                }
            );
            dialogRef
                .afterClosed()
                .toPromise()
                .then((res) => {
                    if (res) {
                        this.markShiftAsDeleted(data?.dataItem?.id);
                    }
                });
        }
        else { this.openRecurenceRemoveConfiramtionDialog(data?.dataItem?.id, data?.dataItem?.start); }
    }

    openRecurenceRemoveConfiramtionDialog(id: number, startDate: Date) {
        const dialogRef = this.rosterDialogComponent.open(
            ShiftRecurrenceRemoveConfirmationDialogComponent,
            {
                data: { eventId: id, startDate: startDate }, width: '1200px'
            }
        );

        dialogRef.componentInstance.onRecurrenceDelete.subscribe((result) => {
            this.editService.read(this.filtrationCriterion);
        });

        dialogRef.afterClosed().toPromise()
            .then((res) => {
                if (res.isError)
                    this.editService.getEventListDetails(this.filtrationCriterion);
            });
    }

    markShiftAsDeleted(shiftId) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.rosterController + "MarkShiftAsDeleted";
        this._dataService
            .getAllByPost<any>(actionUrl, shiftId)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data !== null) {
                        if (!data.isError) {
                            const msg = {
                                customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.DeleteSuccessMessage,
                                title: this.languageFile.default.Shared.ToastrMessages.Title.Success,
                            };
                            this.notificationService.sucess(msg);
                            this.editService.getEventListDetails(this.filtrationCriterion);
                        } else {
                            this.notificationService.error(data.messages[0].description);
                            if (data.messages[0].code === "E0045")
                                this.editService.getEventListDetails(this.filtrationCriterion);
                        }
                    } else {
                        this.notificationService.error(null);
                    }
                },
                (error) => {
                    this.notificationService.error(null);
                }
            );
    }

    saveEventSchedule(formGroup: any) {
        this.saveHandler({
            sender: this.scheduler,
            formGroup: formGroup,
            isNew: false,
            dataItem: null,
            mode: 0,
            action: null,
        });
    }

    public saveHandler({
        sender,
        formGroup,
        isNew,
        dataItem,
        mode,
    }: SaveEvent): void {
        this.formHandlerService.formValidation(formGroup);
        if (formGroup.valid) {
            const formValue = formGroup.getRawValue();
            this.saveEventDetails(
                formValue,
                dataItem,
                { sender: sender, isNew: isNew, mode: mode },
                true
            );
        }
    }

    updateDynamicData(formValue: any, additionalParams: any, dataItem?: any) {
        if (dataItem && dataItem.isDuplicated) {
            this.editService.create(formValue);
        } else {
            if (additionalParams.isNew) {
                this.editService.create(formValue);
            } else {
                this.handleUpdate(dataItem, formValue, additionalParams.mode);
            }
        }

        //this.closeEditor(additionalParams.sender);
    }

    validateEventDetails(formValue: any, statusId: number): any {
        if (!this.shiftManagerDetails) {
            return this.languageFile.default.App.Dashboard.Roster
                .ShiftManagerErrorMsg;
        }
        if (formValue["end"] < formValue["start"]) {
            return this.languageFile.default.App.Dashboard.Roster
                .EventDurationErrorMsg;
        } else if (formValue["end"].valueOf() == formValue["start"].valueOf()) {
            return this.languageFile.default.App.Dashboard.Roster
                .EventDurationErrorMsg;
        } else if (
            !this.checkRosterDurationValidity(
                formValue["start"],
                formValue["end"],
                48
            )
        ) {
            return this.languageFile.default.App.Dashboard.Roster
                .ShftDurationExceedErrorMsg;
        }

        const isBillingValid = this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.KM ? this.checkIfTravePriceGuideIsValid() : ((this.billableShiftTypeId == this.billableShiftTypeCodes.Service_KM) ? (this.checkIfTravePriceGuideIsValid() && this.checkIfPriceGuideIsValid()) : this.checkIfPriceGuideIsValid());
        const isDebtorValid = this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.KM ? this.checkIfTravelPriceGuideDebtorIsValid() : ((this.billableShiftTypeId == this.billableShiftTypeCodes.Service_KM) ? (this.checkIfTravelPriceGuideDebtorIsValid() && this.checkIfPriceGuideDebtorIsValid()) : this.checkIfPriceGuideDebtorIsValid());

        if (statusId === EventScheduleStatus.published) {
            if (!isBillingValid || (this.isBillableShift && this.billingDetailFormGroup.get('travelDistance').invalid)) {
                this.billingDetailFormGroup.get("travelDistance").markAsTouched();
                this.billingDetailFormGroup.get("travelDistance").updateValueAndValidity();

                if (this.billingDetailFormGroup.get('travelDistance')?.errors?.required) {
                    return this.languageFile.Shared.CommonErrorMessage.FillAllHeader;

                } else if (this.billingDetailFormGroup.get('travelDistance')?.errors?.min) {
                    return this.languageFile.Shared.CommonErrorMessage.MinValueGreaterThanZero;

                } else if (this.billingDetailFormGroup.get('travelDistance')?.errors?.max) {
                    return this.languageFile.Shared.CommonErrorMessage.MaxValue1000;
                }

                return this.languageFile.default.App.Dashboard.Roster
                    .UnassignedLineItemErrorMsg;
            }

            if (!isDebtorValid) {
                return this.languageFile.default.App.Dashboard.Roster
                    .DebtorUnassignedLineItemErrorMsg;
            }

            if (!this.checkTravelAddedValidaty() && this.formGroup.get("eventClientTypeDetails").value != ClientTypes.NotBillable) {
                return this.languageFile.default.App.Dashboard.Roster
                    .TravelAddedLineItemErrorMsg;
            }

            if (formValue['isMealBreak'] && (formValue['mealBreakDuration'] === undefined || formValue['mealBreakDuration'] === null)) {
                return this.languageFile.default.App.Dashboard.Roster.MealBreakErrorMsg;
            }
        }
        return null;
    }

    checkIfPriceGuideIsValid(): boolean {
        const unassignedLineItems = [];
        _.each(
            this.selectedClients,
            function (client) {
                if (client.clientBillingDetails) {
                    let filteredValue = _.filter(
                        client.clientBillingDetails,
                        function (billingItem) {
                            if (
                                billingItem.splitShiftDetails &&
                                billingItem.splitShiftDetails.length > 0
                            ) {
                                let unassignedSplits = _.filter(
                                    billingItem.splitShiftDetails,
                                    function (shiftSplit) {
                                        return this.getLineItemValidationBasedOnClientType(
                                            shiftSplit
                                        );
                                    },
                                    this
                                );
                                if (unassignedSplits && unassignedSplits.length > 0) {
                                    return unassignedSplits;
                                }
                            } else {
                                return this.getLineItemValidationBasedOnClientType(billingItem);
                            }
                        },
                        this
                    );
                    if (filteredValue && filteredValue.length > 0) {
                        unassignedLineItems.push(filteredValue[0]);
                    }
                }
            },
            this
        );

        if (unassignedLineItems && unassignedLineItems.length > 0) {
            return false;
        }
        return true;
    }

    checkIfPriceGuideDebtorIsValid(): boolean {
        const unassignedLineItems = [];
        _.each(
            this.selectedClients,
            function (client) {
                if (client.clientBillingDetails) {
                    let filteredValue = _.filter(
                        client.clientBillingDetails,
                        function (billingItem) {
                            if (
                                billingItem.splitShiftDetails &&
                                billingItem.splitShiftDetails.length > 0
                            ) {
                                let unassignedSplits = _.filter(
                                    billingItem.splitShiftDetails,
                                    function (shiftSplit) {
                                        return this.getLineItemDebtorValidationBasedOnClientType(
                                            shiftSplit
                                        );
                                    },
                                    this
                                );
                                if (unassignedSplits && unassignedSplits.length > 0) {
                                    return unassignedSplits;
                                }
                            } else {
                                return this.getLineItemDebtorValidationBasedOnClientType(billingItem);
                            }
                        },
                        this
                    );
                    if (filteredValue && filteredValue.length > 0) {
                        unassignedLineItems.push(filteredValue[0]);
                    }
                }
            },
            this
        );

        if (unassignedLineItems && unassignedLineItems.length > 0) {
            return false;
        }
        return true;
    }

    checkIfTravePriceGuideIsValid(): boolean {
        return this.travelLineItems && this.travelLineItems.length == 1
            && this.travelLineItems[0].lineItemId && this.travelLineItems[0].lineItemId > 0 && this.billingDetailFormGroup?.get('travelDistance')?.value > 0;
    }

    checkIfTravelPriceGuideDebtorIsValid(): boolean {
        return this.travelLineItems && this.travelLineItems.length == 1
            && this.travelLineItems[0].lineItemId && this.travelLineItems[0].debtorId
            && this.travelLineItems[0].lineItemId > 0 && this.travelLineItems[0].debtorId > 0;
    }


    //validation changes based on client type
    getLineItemValidationBasedOnClientType(item: any) {
        if (this.clientTypeId == ClientTypes.NDIS)
            return !(item.lineItemId > 0);
        else if (this.clientTypeId == ClientTypes.AgedCare)
            return !(item.agedCarePriceDetailId > 0);
        else if (this.clientTypeId == ClientTypes.ICare)
            return !(item.iCarePriceDetailId > 0);
        else if (this.clientTypeId == ClientTypes.Private)
            return !(item.privatePriceDetailId > 0);
    }

    getLineItemDebtorValidationBasedOnClientType(item: any) {
        if (this.clientTypeId == ClientTypes.NDIS)
            return !(item.lineItemId > 0 && item.debtorId > 0);
        else if (this.clientTypeId == ClientTypes.AgedCare)
            return !(item.agedCarePriceDetailId > 0 && item.debtorId > 0);
        else if (this.clientTypeId == ClientTypes.ICare)
            return !(item.iCarePriceDetailId > 0 && item.debtorId > 0);
        else if (this.clientTypeId == ClientTypes.Private)
            return !(item.privatePriceDetailId > 0 && item.debtorId > 0);
    }

    checkTravelAddedValidaty(): boolean {
        let returnValue = true;

        if (
            this.formGroup.get("totalTravelDistance").value > 0 &&
            this.clientTypeId != ClientTypes.NotBillable
        ) {
            returnValue = false;
            _.each(this.selectedClients, function (client) {
                if (!returnValue) {
                    if (client.clientBillingDetails) {
                        _.each(client.clientBillingDetails, function (billingItem) {
                            if (!returnValue) {
                                returnValue = billingItem.isAddTravel === true;
                                if (
                                    billingItem.splitShiftDetails !== undefined &&
                                    billingItem.splitShiftDetails !== null &&
                                    billingItem.splitShiftDetails.length > 0
                                ) {
                                    _.each(
                                        billingItem.splitShiftDetails,
                                        function (childrenItem) {
                                            if (!returnValue) {
                                                returnValue = childrenItem.isAddTravel === true;
                                                if (returnValue) return;
                                            }
                                        }
                                    );
                                }
                            }
                            return returnValue;
                        });
                        return returnValue;
                    }
                } else return returnValue;
            });
            return returnValue;
        }
        return returnValue;
    }

    saveEventDetails(
        formValue: any,
        eventAssociatedData: any,
        additionalParams: any,
        isSaveEvent: boolean
    ) {
        const validityResponse = this.validateEventDetails(
            formValue,
            EventScheduleStatus.draft
        );
        if (validityResponse) {
            this.notificationService.error(validityResponse);
        } else {
            if (!this.isRecurrence)
                this.shiftSave(
                    formValue,
                    eventAssociatedData,
                    additionalParams,
                    isSaveEvent,
                    null
                );
            else {
                if (
                    !this.checkRosterDurationValidity(
                        formValue["start"],
                        formValue["end"],
                        24
                    )
                ) {
                    this.notificationService.error(
                        this.languageFile.default.App.Dashboard.Roster
                            .RecurrenceShiftExceededDurationErroMsg
                    );
                } else {
                    const dialogRef = this.rosterDialogComponent.open(
                        ShiftRecurrenceEditConfirmationDialogComponent,
                        { width: "900px", maxWidth: "1200px" }
                    );

                    dialogRef.afterClosed().subscribe((result) => {
                        if (result !== undefined && result !== true) {
                            this.shiftSave(
                                formValue,
                                eventAssociatedData,
                                additionalParams,
                                isSaveEvent,
                                Number(result.data)
                            );
                        }
                    });
                }
            }
        }
    }

    shiftSave(
        formValue: any,
        eventAssociatedData: any,
        additionalParams: any,
        isSaveEvent: boolean,
        editOptionId: number
    ) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "SaveEventDetails";
        formValue.id = eventAssociatedData?.id;
        const dataToBeSaved = this.bindFormData(formValue, editOptionId);
        this._dataService
            .add<any>(url, dataToBeSaved)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data !== null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            formValue.id = response.eventDetails.id;
                            //status update msg
                            this.getEventScheduleStatusChangeMsg(isSaveEvent);
                            response.eventDetails.createdDate = (moment.utc(response.eventDetails.createdDate).local().format(Constants.DATE_TIME_WITH_AM_PM));
                            if (response.eventDetails.updatedDate != null) {
                                response.eventDetails.updatedDate = (moment.utc(response.eventDetails.updatedDate).local().format(Constants.DATE_TIME_WITH_AM_PM));
                            }
                            response.eventDetails.actualStart = moment
                                .utc(new Date(response.eventDetails.actualStart).toISOString())
                                .toDate();
                            response.eventDetails.actualEnd = moment
                                .utc(new Date(response.eventDetails.actualEnd).toISOString())
                                .toDate();
                            this.refreshEventScheduleData(response.eventDetails);
                            this.updateDynamicStatus(response);
                            this.editService.read(this.filtrationCriterion);
                            this.formGroup.get('addressDetails').disable();
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                            this.eventScheduleCurrentStatusId = this.selectedEventDetails['eventScheduleStatusId'];
                            const response = data.returnObject;
                            this.updateClientValidityStatus(response);
                            this.formGroup.get('addressDetails').disable();
                        }
                    }
                },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    updateClientValidityStatus(data: any) {
        if (
            data !== null &&
            data.eventDetails !== undefined &&
            data.eventDetails !== null
        ) {
            if (
                data.eventDetails.eventClients &&
                data.eventDetails.eventClients.length > 0
            ) {
                this.selectedClients = data.eventDetails.eventClients;
                this.updateClientBillingDetailsPerClientType(data.eventDetails);
                this.bindClientGrid();
            }
        }
    }

    updateDynamicStatus(data: any) {
        if (!_.isEmpty(data)) {
            this.eventScheduleCurrentStatusId = data.eventDetails.eventScheduleStatusId;
            this.deriveEventUpdatableStatus(data.eventDetails.eventScheduleStatusId);

            const updatedEvent = _.findWhere(this.editService.myEvents, {
                id: this.eventId,
            });
            if (updatedEvent) {
                updatedEvent.statusId = data.eventDetails.eventScheduleStatusId;
                updatedEvent.statusLabel = this.map.get(
                    data.eventDetails.eventScheduleStatusId
                );

                this.editService.fetch();
            }
        }
    }

    getEventScheduleStatusChangeMsg(isSaveEvent: boolean) {
        if (isSaveEvent) {
            this.notificationService.sucess();
        } else if (
            this.eventScheduleCurrentStatusId === EventScheduleStatus.published
        ) {
            const msg = {
                customDisplayMsg:
                    this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ToastMessages.PublishSuccessMessage,
                title: this.languageFile.default.Shared.ToastrMessages.Title.Success,
            };
            this.notificationService.sucess(msg);
        } else if (
            this.eventScheduleCurrentStatusId === EventScheduleStatus.unpublished
        ) {
            const msg = {
                customDisplayMsg:
                    this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ToastMessages.UnpublishSuccessMessage,
                title: this.languageFile.default.Shared.ToastrMessages.Title.Success,
            };
            this.notificationService.sucess(msg);
        } else this.notificationService.sucess();
    }

    bindFormData(formValues: any, editOptionId: number): any {
        let saveObj = {};
        saveObj = formValues;
        saveObj["id"] = this.eventId;
        const eventSubsidiaries = this.allSubsidiaryList.filter(
            (a) => a.subsidiaryId === this.formGroup.get("eventSubsidiaries").value
        );
        this.selectedClients?.forEach(client => {
            client?.clientBillingDetails?.forEach(element => {
                element.unitId = element?.unitId ? element.unitId : 0;
            });
            if (client?.clientTypeId === ClientTypes.AgedCare) {
                client?.agedCareClientBillingDetails?.forEach(element => {
                    element.unitId = element?.unitId ? element.unitId : 0;
                });
            } else if (client?.clientTypeId === ClientTypes.ICare) {
                client?.iCareClientBillingDetails?.forEach(element => {
                    element.unitId = element?.unitId ? element.unitId : 0;
                });
            } else if (client?.clientTypeId === ClientTypes.Private) {
                client?.privateClientBillingDetails?.forEach(element => {
                    element.unitId = element?.unitId ? element.unitId : 0;
                });
            }
        });
        saveObj['eventSubsidiaries'] = eventSubsidiaries;
        saveObj['eventClients'] = this.clientTypeId == ClientTypes.NotBillable ? [] : this.selectedClients;
        this.selectedResources.forEach((item) => {
            item.userId = item.empId;
        })
        saveObj['eventResources'] = this.selectedResources;
        saveObj['eventBusinessPartners'] = this.selectedBusinessPartners;
        saveObj['eventCompliantItems'] = this.clientTypeId == ClientTypes.NotBillable ? [] : this.selectedItems;
        saveObj['addressDetails'] = this.clientTypeId == ClientTypes.NotBillable ? null : this.selectedAddress;
        saveObj['shiftManagerDetails'] = this.shiftManagerDetails;
        saveObj['actualStart'] = moment(saveObj['start']).utcOffset(0, true).format();
        saveObj['actualEnd'] = moment(saveObj['end']).utcOffset(0, true).format();
        saveObj['eventScheduleStatusId'] = this.eventScheduleCurrentStatusId;
        if (this.clientTypeId == ClientTypes.AgedCare || this.clientTypeId == ClientTypes.ICare || this.clientTypeId == ClientTypes.Private) {
            this.clearBillingData();
        }
        saveObj['isRecurred'] = this.isRecurrence;
        saveObj['isErrorneous'] = this.isErrorneous;
        saveObj['eventDocuments'] = this.clientTypeId == ClientTypes.NotBillable ? [] : this.selectedClientDocumentTypes;
        saveObj['eventShiftTypeDetails'] = this.clientTypeId == ClientTypes.NotBillable ? formValues['eventShiftTypeDetails'] : null;
        saveObj['isBillableShift'] = this.isBillableShift;
        saveObj['billableShiftTypeDetails'] = this.isBillableShift ? formValues['billableShiftType'] : null;
        saveObj['totalTravelDistance'] = formValues['totalTravelDistance'] && formValues['totalTravelDistance'] != '' ? formValues['totalTravelDistance'] : null;
        saveObj['shiftPeriodId'] = this.isShiftPeriodEnable && !this.isBillableShift ? formValues['shiftPeriod'] : null;

        let start = this.filtrationCriterion["start"];
        let end = this.filtrationCriterion["end"];
        let filtrationValues = {
            start: new Date(start),
            end: new Date(end),
            rosterViewType: this.filtrationCriterion.rosterViewType,
            groupingId: this.filtrationCriterion.groupingId,
        };
        _.each(
            this.selectedClients,
            function (client) {
                if (
                    client.clientBillingDetails &&
                    client.clientBillingDetails.length > 0
                ) {
                    _.each(
                        client.clientBillingDetails,
                        function (billingItem) {
                            if (
                                billingItem.splitShiftDetails &&
                                billingItem.splitShiftDetails.length > 0
                            ) {
                                let totalAmount = 0;
                                let parentQuantity = 0;
                                _.each(
                                    billingItem.splitShiftDetails,
                                    function (split) {
                                        if (split["baseRate"] != null) {
                                            split.billingAmount = this.calculateShiftBilling(
                                                split,
                                                this.clientTypeId
                                            );
                                        }
                                        split.debtor = billingItem.debtor;
                                        split.debtorId = billingItem.debtorId;
                                        split.quantity = this.calculateQuantity(split);
                                        parentQuantity += split.quantity;
                                        totalAmount += split.billingAmount;
                                        if (this.isCustomBillingTemplate && split.shiftTypeId == 0) {
                                            split.shiftTypeId = null;
                                        }
                                    },
                                    this
                                );
                                billingItem.billingAmount = totalAmount;
                                billingItem.quantity = parentQuantity;
                                billingItem.shiftTypeId = (billingItem.shiftTypeId && billingItem.shiftTypeId > 0) ? billingItem.shiftTypeId : null;

                            } else {
                                if (billingItem["baseRate"] != null) {
                                    billingItem.billingAmount = this.calculateShiftBilling(
                                        billingItem,
                                        this.clientTypeId
                                    );
                                }
                                if (this.isCustomBillingTemplate && billingItem.shiftTypeId == 0) {
                                    billingItem.shiftTypeId = null;
                                }
                                billingItem.quantity = this.calculateQuantity(billingItem);
                            }
                        },
                        this
                    );
                    if (formValues["eventClientTypeDetails"] == 4) {
                        client.agedCareClientBillingDetails = client.clientBillingDetails;
                    } else if (formValues["eventClientTypeDetails"] == 5) {
                        client.iCareClientBillingDetails = client.clientBillingDetails;
                    } else if (formValues["eventClientTypeDetails"] == 2) {
                        client.privateClientBillingDetails = client.clientBillingDetails;
                    }
                }
            },
            this
        );

        if (this.isBillableShift) {
            if (this.billableShiftTypeId == BillableShiftTypeCodes.KM) {
                saveObj['eventClients'][0].clientBillingtemplateId = null;
            }
            switch (this.clientTypeId) {
                case ClientTypes.NDIS: {
                    saveObj['eventClients'][0].clientBillingDetails = this.setBillableShiftBillingData(saveObj['eventClients'][0].clientBillingDetails);
                    break;
                }
                case ClientTypes.AgedCare: {
                    saveObj['eventClients'][0].agedCareClientBillingDetails = this.setBillableShiftBillingData(saveObj['eventClients'][0].agedCareClientBillingDetails);
                    break;
                }
                case ClientTypes.ICare: {
                    saveObj['eventClients'][0].iCareClientBillingDetails = this.setBillableShiftBillingData(saveObj['eventClients'][0].iCareClientBillingDetails);
                    break;
                }
                case ClientTypes.Private: {
                    saveObj['eventClients'][0].privateClientBillingDetails = this.setBillableShiftBillingData(saveObj['eventClients'][0].privateClientBillingDetails);
                    break;
                }
            }
        }
        return {
            eventDetails: saveObj,
            eventListFilterCriterion: filtrationValues,
            recurrenceEditOptionId: editOptionId,
            isRecurrentShift: this.isRecurrence,
            isCustomBillingTemplate: this.isCustomBillingTemplate
        };
    }

    setBillableShiftBillingData(billingData: any[]) {
        let saveBillingData = this.billableShiftTypeId == BillableShiftTypeCodes.KM ? [] : _.reject(billingData, item => item.shiftTypeId == this.shiftTypes.travel, this)
        if (this.billableShiftTypeId == BillableShiftTypeCodes.KM || this.billableShiftTypeId == BillableShiftTypeCodes.Service_KM) {
            this.travelLineItems[0]["travelDistance"] = Number(this.billingDetailFormGroup?.get('travelDistance')?.value);
            this.travelLineItems[0]["agreementPaymentMethodId"] = null;
            this.travelLineItems[0]["billingAmount"] = this.travelLineItems[0].baseRate * this.billingDetailFormGroup?.get('travelDistance')?.value;
            saveBillingData.push(this.travelLineItems[0]);
        }
        return saveBillingData;
    }



    public dragEventDialog({ sender, event, start, end, isAllDay, resources }) {
        if (this.isEditMode) {

            let shiftStartDate = new Date(event.dataItem.originalShiftStart);
            let shiftEndDate = new Date(event.dataItem.originalShiftEnd);
            let shiftOriginalTimeDiff = shiftEndDate.getTime() - shiftStartDate.getTime();
            let shiftDuplicateActualStart = start;
            let shiftDuplicateActualEnd = end;

            if (event.dataItem.continuationId > 1) {//forword shift in overnight shift
                shiftDuplicateActualStart = new Date(new Date(end).setMilliseconds(end.getMilliseconds() - shiftOriginalTimeDiff));
            }
            else {
                shiftDuplicateActualEnd = new Date(new Date(start).setMilliseconds(start.getMilliseconds() + shiftOriginalTimeDiff));
            }

            let modelObject = {
                message: this.languageFile.default.App.Dashboard.Roster.ShiftDuplicateConfirmationMsg,
                buttonOne: "Yes",
                buttonTwo: "No"
            }
            const dialogRef = this.rosterDialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "500px", panelClass: "hcc-cd" });
            dialogRef.afterClosed().toPromise().then((res) => {
                if (res) {
                    let dataItem = event.dataItem;
                    this.blockUIService.startBlockUILoader();
                    const url = this.configs.rosterController + "ShiftDuplicationNonCompliances";

                    let params = { startDate: moment(shiftDuplicateActualStart).utcOffset(0, true).format(), endDate: moment(shiftDuplicateActualEnd).utcOffset(0, true).format(), primaryShiftId: dataItem.id };
                    this._dataService.add<any>(url, params)
                        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                        .subscribe(data => {
                            if (data != null) {
                                if (!data.isError) {
                                    let response = data.returnObject;
                                    if (response && response.length > 0) {
                                        //warn the user
                                        this.displayShiftDuplicationNonCompliances(response, shiftDuplicateActualStart, shiftDuplicateActualEnd, dataItem, resources);
                                    }
                                    else {
                                        this.duplicateShiftDetails(shiftDuplicateActualStart, shiftDuplicateActualEnd, dataItem, resources);
                                    }
                                }
                                else {
                                    this.notificationService.error(data.messages[0].description);
                                }
                            }
                        },
                            error => () => {
                                console.log('error');
                                this.notificationService.error(null);
                            });
                }
                else {

                }
            });
        }
    }

    private displayShiftDuplicationNonCompliances(nonCompliances: any, start: any, end: any, dataItem: any, resources: any) {

        const dialogRef = this.rosterDialogComponent.open(ShiftDuplicationConfirmationDialogComponent, { disableClose: true, width: "500px", panelClass: "hcc-cd" });
        dialogRef.componentInstance.nonCompliantMsgList = nonCompliances;
        dialogRef.componentInstance.statement2 = this.languageFile.default.App.Dashboard.Roster.UserConfirmationOnShiftDuplication;
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.duplicateShiftDetails(start, end, dataItem, resources);
            }
        });
    }

    private duplicateShiftDetails(start: any, end: any, dataItem: any, resources: any) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "CreateShiftDuplicates";
        const date = moment(start);
        const dayOfWeek = date.day();
        let userData = this.editService.users.find(val => val.userId === resources?.groupingData);
        let params: any = { startDate: moment(start).utcOffset(0, true).format(), endDate: moment(end).utcOffset(0, true).format(), localStartDate: moment(dataItem.originalShiftStart).utcOffset(0, true).format(), primaryShiftId: dataItem.id, daysSelection: [dayOfWeek] };
        if (this.rosterViewType === RosterViewTypes.RosterByResources) {
            params.resourceId = userData.userId;
        } else if (this.rosterViewType === RosterViewTypes.RosterByClients) {
            params.clientId = userData.userId;
        }
        this._dataService.add<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.editService.read(this.filtrationCriterion);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    updateEventSchedule(updatedDetails: any, existingDetails: any) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "UpdateEventSchedule";
        let start = updatedDetails.start;
        let end = updatedDetails.end;
        let dataToBeSaved = {
            eventScheduleStart: start,
            eventScheduleEnd: end,
            id: existingDetails.id,
        };

        this._dataService
            .add<any>(url, dataToBeSaved)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this.updateDynamicData(
                                updatedDetails,
                                { isNew: false },
                                existingDetails
                            );
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                (error) => () => {
                    console.log("error");
                    this.notificationService.error(null);
                }
            );
    }

    public dragEndHandler({
        sender,
        event,
        start,
        end,
        isAllDay,
        resources,
    }): void {
        if (event?.dataItem?.statusId !== 49) {
            let isValid = true;
            const subsidiaryId = String(event.dataItem.subsidiaryId);
            const resourceId = resources.groupingData;
            if (resourceId > 0) {
                if (this.rosterViewType == RosterViewTypes.RosterByResources) {
                    const filteredResources = this.editService?.resources[0]?.data?.filter(resource => resource.userId === resourceId);
                    isValid = filteredResources.some(resource =>
                        resource?.subsidiaryList?.includes(Number(subsidiaryId))
                    );

                    if (!isValid) {
                        this.notificationService.error(this.languageFile.default.App.Dashboard.Roster
                            .InvalidSubsidiaryErrorMsg);
                    }
                } else if (this.rosterViewType == RosterViewTypes.RosterByClients) {
                    const filteredClients = this.editService?.resources[0]?.data?.filter(client => client.userId === resourceId);
                    isValid = filteredClients.some(client =>
                        client?.subsidiaryList?.includes(Number(subsidiaryId))
                    );

                    if (!isValid) {
                        this.notificationService.error(this.languageFile.default.App.Dashboard.Roster
                            .InvalidSubsidiaryErrorMsg);
                    }
                } else if (this.rosterViewType == RosterViewTypes.RosterBySubsidiaries) {
                    if (event?.groupingData[0] !== resources?.groupingData) {
                        isValid = false;
                        this.notificationService.error(this.languageFile.default.App.Dashboard.Roster
                            .SubsidiaryMismatchErrorMsg);
                    }
                }
            }
            if (isValid) {
                this.dragEventDialog({ sender, event, start, end, isAllDay, resources });
            }
        }
    }

    public resizeEndHandler({ sender, event, start, end }): void {
        let value = { start: start, end: end };
        let dataItem = event.dataItem;

        if (this.editService.isRecurring(dataItem)) {
            sender
                .openRecurringConfirmationDialog(CrudOperation.Edit)
                .pipe(filter((editMode) => editMode !== undefined))
                .subscribe((editMode: EditMode) => {
                    if (editMode === EditMode.Series) {
                        dataItem = this.editService.findRecurrenceMaster(dataItem);
                        value.start = this.seriesDate(
                            dataItem.start,
                            event.dataItem.start,
                            start
                        );
                        value.end = this.seriesDate(dataItem.end, event.dataItem.end, end);
                    } else {
                        value = { ...dataItem, ...value };
                    }

                    this.handleUpdate(dataItem, value, editMode);
                });
        } else {
            this.handleUpdate(dataItem, value);
        }
    }

    private closeEditor(scheduler: SchedulerComponent): void {
        scheduler.closeEvent();
        this.formGroup = undefined;
        this.selectedAddress = null;
        this.selectedItems = [];
        this.selectedClients = [];
        this.gridClients = [];
        this.selectedResources = [];
        this.selectedBusinessPartners = [];
        this.shiftManagerDetails = null;
        this.eventActionLabel = null;
        this.isActionBtnAvailable = false;
        this.isEditMode = true;
        this.prevClientTypeId = null;
        this.clientTypeId = null;

        //this.clientGridData = process(this.selectedClients, this.lineItemGridState);
        this.bindClientGrid();
        this.bindResourceGrid();
        //this.resourceGridData = process(this.selectedResources, this.state);
        this.businessPartnerGridData = process(
            this.selectedBusinessPartners,
            this.state
        );
        this.itemsGridData = process(this.selectedItems, this.state);
        this.clientGridDocumentTypesData = process(this.selectedItems, this.state);
        if (this.formGroup !== undefined) {
            this.formGroup
                .get("eventDocuments")
                .setValue(this.selectedClientDocumentTypes);
        }
    }

    private handleUpdate(item: any, value: any, mode?: EditMode): void {
        const service = this.editService;
        if (mode === EditMode.Occurrence) {
            if (service.isException(item)) {
                service.update(item, value);
            } else {
                service.createException(item, value);
            }
        } else {
            // The item is non-recurring or we are editing the entire series.
            service.update(item, value);
        }
    }

    private handleRemove(item: any, mode: EditMode): void {
        const service = this.editService;
        if (mode === EditMode.Series) {
            service.removeSeries(item);
        } else if (mode === EditMode.Occurrence) {
            if (service.isException(item)) {
                service.remove(item);
            } else {
                service.removeOccurrence(item);
            }
        } else {
            service.remove(item);
        }
    }

    private selectUserEntries(userType: number): any[] {
        if (userType === 1) {
            return this.selectedClients;
        } else if (userType === 2) {
            return this.selectedResources;
        } else if (userType === 3) {
            return this.selectedBusinessPartners;
        }
    }

    public openUserAddDialog(userType: number, isMultiSelect = true) {
        const dataValidityMsg =
            userType === 1 ||
                userType === 2 ||
                userType === 4 ||
                userType === 3 ||
                userType === 5
                ? this.isDependencyRequirementsValid(userType)
                : false;
        if (!dataValidityMsg) {
            const dialogRef = this.rosterDialogComponent.open(
                RosterUserAssignmentDialogComponent,
                {
                    data: { isMultiSelect: isMultiSelect },
                    width: '900px',
                    height: '100%',
                    position: { right: '0', top: '0' }
                }
            );
            dialogRef.componentInstance.referenceDataType = userType;
            const eventSubsidiaries = this.allSubsidiaryList.filter(
                (a) => a.subsidiaryId === this.formGroup.get("eventSubsidiaries").value
            );
            dialogRef.componentInstance.eventSubsidiaries = eventSubsidiaries;
            dialogRef.componentInstance.start = this.formGroup.get("start").value
            dialogRef.componentInstance.end = this.formGroup.get("end").value
            dialogRef.componentInstance.existingUsers =
                this.selectUserEntries(userType);
            dialogRef.componentInstance.clientTypeId = this.formGroup.get(
                "eventClientTypeDetails"
            ).value;

            const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
                if (userType === UserType.Clients) {
                    //adds billing details
                    this.assignDefaultBillingTemplate(result);
                    if (
                        this.selectedAddress !== undefined &&
                        this.selectedAddress !== null
                    ) {
                        this.getClientBillingDetails(result, null, true, false);
                    } else {
                        this.getValidClients(result, true);
                    }
                } else if (userType === UserType.Resources) {
                    const filteredResources = result.filter(user => user.percentUtilized > 100);
                    filteredResources.forEach(resource => {
                        this.selectedResourcePercentUtilized.push(resource);
                    });
                    if (result.length > 0 && result.some(user => user.percentUtilized > 100)) {
                        let errorMessage = "";
                        if (this.selectedResourcePercentUtilized.map(user => user.firstName).length === 1) {
                            errorMessage = `The resource ${this.selectedResourcePercentUtilized.map(user => user.firstName)[0]} has exceeded the maximum working hours.`;
                        } else {
                            const resourceList = this.selectedResourcePercentUtilized.map(user => user.firstName).join(', ');
                            errorMessage = `The resources ${resourceList} have exceeded the maximum working hours.`;
                        }
                        this.warningMsg = errorMessage;
                    }
                    this.selectedResources.push(...result);
                    this.isRejected = this.selectedResources?.some(val => val?.rejectComment != null) ? true : false;
                    this.getResourceCompliantDetails();
                    this.bindResourceGrid();
                } else if (userType === UserType.BusinessPartners) {
                    this.selectedBusinessPartners.push(...result);
                    this.businessPartnerGridData = process(
                        this.selectedBusinessPartners,
                        this.state
                    );
                } else if (userType === UserType.ShiftManager) {
                    this.shiftManagerDetails = result[0];
                }
            });
        } else {
            this.notificationService.error(dataValidityMsg);
        }
    }

    assignDefaultBillingTemplate(users: any[]) {
        const clientType = this.formGroup.get("eventClientTypeDetails").value;
        let tmpDefaultBillingTemplate = _.where(this.clientBillingTemplates, {
            isDefault: true,
        });
        _.each(users, function (user) {
            user.clientBillingtemplateId = tmpDefaultBillingTemplate?.length > 0 ? tmpDefaultBillingTemplate[0].value.toString() : DefaultClientBillingTemplates[clientType];
        });
        this.billingDetailFormGroup.patchValue({
            billingTemplate: tmpDefaultBillingTemplate?.length > 0 ? tmpDefaultBillingTemplate[0].value.toString() : (DefaultClientBillingTemplates[clientType]).toString(),
        });
    }

    onChange(data: any, dateType: number) {
        this.searchSubject.next({
            data: data,
            dateType: dateType
        });
    }

    setupDebouncedValidation() {
        this.dateChangeSubscription = this.searchSubject
            .pipe(
                debounceTime(1200),
                distinctUntilChanged()
            )
            .subscribe(val => {
                this.invokeDateChangeEvent(val.data, val.dateType);
            });
    }

    invokeDateChangeEvent(data: any, dateType: number) {
        this.selectedClients.forEach(val => {
            val?.clientBillingDetails?.forEach(el => {
                el.unitId = el.unitId ? el.unitId : 0;
            });
            if (this.clientTypeId == ClientTypes.AgedCare) {
                val?.agedCareClientBillingDetails?.forEach(el => {
                    el.unitId = el.unitId ? el.unitId : 0;
                });
            }
            else if (this.clientTypeId == ClientTypes.ICare) {
                val?.iCareClientBillingDetails?.forEach(el => {
                    el.unitId = el.unitId ? el.unitId : 0;
                });
            }
            else if (this.clientTypeId == ClientTypes.Private) {
                val?.privateClientBillingDetails?.forEach(el => {
                    el.unitId = el.unitId ? el.unitId : 0;
                });
            }
        });
        let formData = this.formGroup.getRawValue();
        if (dateType == 1) {
            formData["start"] = data;
        } else {
            formData["end"] = data;
            this.validateSleepoverShift();
        }
        formData["start"] = new Date(formData["start"]);
        formData["end"] = new Date(formData["end"]);
        this.getClientBillingDetails(this.selectedClients, formData, false, true);
        let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
        let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
        this.getResourcesList(start.format('YYYY-MM-DDTHH:mm:ss'), end.format('YYYY-MM-DDTHH:mm:ss'));
    }

    validateSleepoverShift() {
        if (this.selectedClients.length > 0) {
            const startDate = moment(this.formGroup.get('start').value);
            const endDate = moment(this.formGroup.get('end').value);
            const comparisonDateTime = moment(startDate).set({ hour: 22, minute: 0, second: 0, millisecond: 0 });
            const isEndAfterTenPM = endDate.isAfter(comparisonDateTime);

            if (this.filteredClientBillingTemplates && this.filteredClientBillingTemplates.length > 0) {
                let tmpFilteredBillingTemplates = [];
                this.filteredClientBillingTemplates.forEach(a => {
                    var fbt = this.billingTemplates.find(b => a == Number(b.value));
                    if (fbt && fbt.groupCode == true) {
                        tmpFilteredBillingTemplates.push(fbt);
                    }
                });
                this.clientBillingTemplates = tmpFilteredBillingTemplates;
            }
            let tmpDefaultBillingTemplate = _.where(this.clientBillingTemplates, {
                isDefault: true,
            });
            let defaultBillingTemplate = tmpDefaultBillingTemplate && tmpDefaultBillingTemplate.length > 0 ? tmpDefaultBillingTemplate[0].value.toString() : (DefaultClientBillingTemplates[this.clientTypeId]).toString();
            if (isEndAfterTenPM) {
                defaultBillingTemplate = DefaultClientBillingSleepoverTemplates[this.clientTypeId];
            }
            let tmpBillingTemplate = _.where(this.billingTemplates, {
                value: defaultBillingTemplate,
            });
            this.isCustomBillingTemplate = (tmpBillingTemplate && tmpBillingTemplate.length > 0 && tmpBillingTemplate[0].order == 1);
            this.isDeletedTemplate = (tmpBillingTemplate && tmpBillingTemplate.length > 0 && tmpBillingTemplate[0].groupCode == 0)
            if (!(tmpBillingTemplate && tmpBillingTemplate.length > 0)) {
                this.billingDetailFormGroup.get('billingTemplate').setValue(null);
            }
            this.billingDetailFormGroup?.controls?.billingTemplate?.setValue(defaultBillingTemplate);
            this.populateBillingDetails(defaultBillingTemplate);
        }
    }

    clearBillingData() {
        _.each(this.selectedClients, function (client) {
            client.clientBillingDetails = [];
        });

        this.bindClientGrid();
    }

    public getFormControl() {
        // return the FormControl for the respective column editor
        return this.clientBillingFormGroup.get("clientBillingtemplateId");
    }

    getClientBillingDetails(
        clients: any[],
        shecduleDuration: any,
        isNewClients: boolean,
        isShiftAssociatedValidationsOff: boolean,
        isBillingTemplateUpdate: boolean = false,
        validateNDISRequirements: boolean = false
    ) {
        const clientType = this.formGroup.get("eventClientTypeDetails").value;
        let startDate: Date;
        let endDate: Date;

        if (shecduleDuration) {
            startDate = shecduleDuration["start"];
            endDate = shecduleDuration["end"];
        } else {
            var formData = this.formGroup.getRawValue();
            startDate = new Date(formData["start"]);
            endDate = new Date(formData["end"]);
        }
        if (
            clientType == 0 &&
            !isShiftAssociatedValidationsOff &&
            this.selectedClients &&
            this.selectedClients.length > 0
        ) {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster
                    .InvalidClientTypeSelectionErrorMsg
            );
        } else if (endDate < startDate) {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg
            );
            this.clearBillingData();
        } else if (endDate.valueOf() == startDate.valueOf()) {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg
            );
            this.clearBillingData();
        } else if (!this.checkRosterDurationValidity(startDate, endDate, 48)) {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster
                    .ShftDurationExceedErrorMsg
            );
            this.clearBillingData();
        } else if (
            !(this.isBillableShift && this.billableShiftTypeId === this.billableShiftTypeCodes.KM) &&
            !isBillingTemplateUpdate &&
            !this.isValidBillingTemplateAssignment()
        ) {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster
                    .InvalidBillingTemplateAssignment
            );
            this.clearBillingData();
        }
        else {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.rosterController + "GetAlteredPriceGuideList";
            const params = {
                startDate: moment(startDate).utcOffset(0, true).format(),
                finishDate: moment(endDate).utcOffset(0, true).format(),
                clientAmendmentRequestDetails: null,
                eventClients: clients,
                isAlreadyAssigned: false,
                clientTypeId: clientType,
                stateName: this.selectedAddress ? this.selectedAddress["state"] : "",
                suburbName: this.selectedAddress
                    ? this.selectedAddress["locality"]
                    : "",
            };
            this._dataService
                .getAllByPost<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(
                    (data) => {
                        if (data != null) {
                            if (!data.isError) {
                                const response = data.returnObject;
                                if (clientType == ClientTypes.AgedCare) {
                                    _.each(data.returnObject.eventValidClients, function (client) {
                                        client.agedCareClientBillingDetails = client.clientBillingDetails;
                                    });
                                }
                                if (clientType == ClientTypes.ICare) {
                                    _.each(data.returnObject.eventValidClients, function (client) {
                                        client.iCareClientBillingDetails = client.clientBillingDetails;
                                    });
                                }
                                if (clientType == ClientTypes.Private) {
                                    _.each(data.returnObject.eventValidClients, function (client) {
                                        client.privateClientBillingDetails = client.clientBillingDetails;
                                    });
                                }
                                if (!_.isEmpty(response)) {
                                    //automatically removes clients if there're no valid agreements
                                    if (
                                        response.invalidEventClients &&
                                        response.invalidEventClients.length > 0
                                    ) {
                                        if (response.invalidEventClients.some(client => client.agreementStatusId === 4)) {
                                            this.notificationService.error(
                                                this.languageFile.default.App.Dashboard.Roster
                                                    .EventCreateFormLabels.AgreementExpiredErrorMsg
                                            );
                                        }
                                        else {
                                            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster
                                                .EventCreateFormLabels.InvalidAgreementErrorMsg
                                            );
                                        }
                                        _.each(
                                            response.invalidEventClients,
                                            function (toBeRemovedClient) {
                                                clients = _.reject(clients, function (d) {
                                                    return d.userId === toBeRemovedClient["userId"];
                                                });
                                            }
                                        );
                                        if (this.isBillableShift && this.selectedClients.length > 0) {
                                            this.removeEntry(this.selectedClients[0], 1);
                                        }
                                    }
                                    response?.eventValidClients?.forEach(val => {
                                        val?.clientBillingDetails?.forEach(element => {
                                            if (element?.splitShiftDetails) {
                                                element?.splitShiftDetails?.forEach(split => {
                                                    if (split?.id === 0) {
                                                        split.shiftTypeId = split?.shiftTypeId === 0 ? null : split?.shiftTypeId;
                                                    }
                                                });
                                            } else {
                                                if (element?.id === 0) {
                                                    element.shiftTypeId = element?.shiftTypeId === 0 ? null : element?.shiftTypeId;
                                                }
                                            }
                                        });
                                    });
                                    if (isNewClients) {
                                        this.selectedClients.push(...response.eventValidClients);
                                    } else if (isBillingTemplateUpdate) {
                                        const billingUpdatedClient = response.eventValidClients[0];
                                        _.each(this.selectedClients, function (client) {
                                            if (client.userId == billingUpdatedClient.userId) {
                                                client.isClientBillingBreakdownValid =
                                                    billingUpdatedClient.isClientBillingBreakdownValid;
                                                client.clientBillingDetails =
                                                    billingUpdatedClient.clientBillingDetails;
                                            }
                                        });
                                    } else {
                                        this.selectedClients = response.eventValidClients;
                                    }
                                    if (this.isBillableShift && this.selectedClients.length > 0) {
                                        this.billingDetailFormGroup?.get('travelDistance').setValue(null);
                                        this.resetTravelLineItems(this.selectedClients[0].userId, startDate, endDate);
                                    }
                                    this.bindClientGrid();
                                }
                            } else {
                                this.notificationService.error(data.messages[0].description);
                            }
                        }
                    },
                    (error) => () => {
                        console.log("error");
                        this.notificationService.error(null);
                    }
                );
        }
    }

    public getValidClients(clients: any[], isNewClients: boolean) {
        const clientType = this.formGroup.get("eventClientTypeDetails").value;
        const model = { clients: clients, clientTypeId: clientType };
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "GetValidClients";

        this._dataService
            .getAllByPost<any>(url, model)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data !== null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            if (!_.isEmpty(response)) {
                                //automatically removes clients if there're no valid agreements
                                if (
                                    response.invalidEventClients &&
                                    response.invalidEventClients.length > 0
                                ) {
                                    this.notificationService.error(
                                        this.languageFile.default.App.Dashboard.Roster
                                            .EventCreateFormLabels.InvalidAgreementErrorMsg
                                    );
                                    _.each(
                                        response.invalidEventClients,
                                        function (toBeRemovedClient) {
                                            clients = _.reject(clients, function (d) {
                                                return d.userId === toBeRemovedClient["userId"];
                                            });
                                        }
                                    );
                                }

                                if (isNewClients) {
                                    this.selectedClients.push(...response.eventValidClients);
                                } else {
                                    this.selectedClients = response.eventValidClients;
                                }
                                this.bindClientGrid();
                            }
                        } else this.notificationService.error(data.messages[0].description);
                    }
                },
                (error) => () => {
                    console.log("error");
                    this.notificationService.error(null);
                }
            );
    }

    isValidBillingTemplateAssignment() {
        if (this.selectedClients && this.selectedClients.length > 0) {
            let filteredValue = _.filter(this.selectedClients, function (client) {
                return client?.clientBillingtemplateId == null;
            });
            if (filteredValue && filteredValue.length > 0) {
                this.isClientBillingTemplateIds = false;
                return false;
            }
        }
        this.isClientBillingTemplateIds = true;
        return true;
    }

    isDependencyRequirementsValid(userType: number): boolean {
        const clientType = this.formGroup.get("eventClientTypeDetails").value;
        if (userType == UserType.Clients && clientType == 0) {
            return this.languageFile.default.App.Dashboard.Roster
                .InvalidClientTypeSelectionErrorMsg;
        }
        const assignedSubsidiaries = this.formGroup.get("eventSubsidiaries").value;
        if (!assignedSubsidiaries) {
            return this.languageFile.default.App.Dashboard.Roster
                .InvalidSubsidiarySelectionErrorMsg;
        }
        return null;
    }

    getResourceCompliantDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "GetResourceComplianceDetails";

        const params = {
            id: this.eventId,
            eventResources: this.selectedResources,
            eventCompliantItems: this.selectedItems,
            isEventResourceCompliantDetails: true,
            itemDetails: this.selectedItems,
        };
        this._dataService
            .getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data !== null) {
                        if (!data.isError) {
                            //Bind grid data
                            const response = data.returnObject;
                            if (!_.isEmpty(response)) {
                                this.selectedResources = response;
                                this.isRejected = this.selectedResources?.some(val => val?.rejectComment != null) ? true : false;
                                this.bindResourceGrid();
                            }
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                (error) => () => {
                    console.log("error");
                    this.notificationService.error(null);
                }
            );
    }

    public resetGridClients(userId: any) {
        this.selectedClients = _.reject(this.selectedClients, function (d) {
            return d.userId === userId;
        });
        const gridClientIndex = this.gridClients.findIndex(val => val.id === userId);
        if (gridClientIndex !== null && gridClientIndex >= 0) {
            this.gridClients.splice(gridClientIndex, 1);
            this.debtorsFormArray.removeAt(gridClientIndex);
        }
    }

    public removeEntry(user: any, entryType: number) {
        if (user["userId"]) {
            if (entryType === 1) {
                this.resetGridClients(user["userId"]);
                if (!this.isBillableShift) {
                    this.bindClientGrid();
                    this.selectedResources = [];
                    this.isRejected = this.selectedResources?.some(val => val?.rejectComment != null) ? true : false;
                    this.getResourcesList(this.formGroup.get('start').value, this.formGroup.get('end').value);
                } else {
                    this.isBillableClientChanged = false;
                    this.resetBillableClientList();
                }
            }
            else if (entryType === 2) {
                this.selectedResources = _.reject(this.selectedResources, function (d) {
                    return d.userId === user["userId"];
                });
                const idToFilter = user["userId"];
                const index = this.selectedResourcePercentUtilized.findIndex(resource => resource.userId === idToFilter);
                if (index !== -1) {
                    this.selectedResourcePercentUtilized.splice(index, 1);
                }
                const exceededResources = this.selectedResourcePercentUtilized.filter(resource => resource.percentUtilized > 100);
                const exceededResourceCount = exceededResources.length;

                if (exceededResourceCount === 1) {
                    this.warningMsg = `The resource ${exceededResources[0].firstName} has exceeded the maximum working hours.`;
                } else if (exceededResourceCount > 1) {
                    const resourceList = exceededResources.map(resource => resource.firstName).join(', ');
                    this.warningMsg = `The resources ${resourceList} have exceeded the maximum working hours.`;
                } else {
                    this.warningMsg = null;
                }
                this.bindResourceGrid();
            } else if (entryType === 3) {
                this.selectedBusinessPartners = _.reject(
                    this.selectedBusinessPartners,
                    function (d) {
                        return d.userId === user["userId"];
                    }
                );
                this.businessPartnerGridData = process(
                    this.selectedBusinessPartners,
                    this.state
                );
            }
        } else {
            if (entryType === 4) {
                this.selectedItems = _.reject(this.selectedItems, function (d) {
                    return d.itemId === user["itemId"];
                });
                this.itemsGridData = process(this.selectedItems, this.state);
                if (this.selectedResources && this.selectedResources.length > 0) {
                    this.getResourceCompliantDetails();
                }
            }
        }
    }

    public resetBillableClientList() {
        let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
        let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
        this.loadUserList(start, end);
        if (this.selectedClients.length == 0) {
            this.travelLineItems = [];
            this.billingDetailFormGroup?.get('travelDistance').setValue(null);
        }
    }

    public removeDocument(data: any) {
        for (var i = 0; i < this.selectedClientDocumentTypes.length; i++) {
            if (this.selectedClientDocumentTypes[i].id === data["id"]) {
                this.selectedClientDocumentTypes.splice(i, 1);
            }
        }
        this.clientGridDocumentTypesData = process(
            this.selectedClientDocumentTypes,
            this.state
        );
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.clientGridData = process(this.selectedClients, this.state);
    }

    public clientDataStateChange(state: DataStateChangeEvent): void {
        this.lineItemGridState = state;
        this.bindClientGrid();
    }

    public searchAddress() {
        const dialogRef = this.rosterDialogComponent.open(
            AddressSearchDialogComponent,
            {
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }, panelClass: "hcc-cd"
            }
        );

        dialogRef.afterClosed().subscribe((result) => {
            if (result !== undefined) {
                let address = result.data.data;
                if (address) {
                    this.formGroup
                        .get("addressDetails")
                        .get("address")
                        .patchValue(address.address);
                    this.selectedAddress = address;
                    if (this.selectedClients && this.selectedClients.length > 0) {
                        this.getClientBillingDetails(
                            this.selectedClients,
                            null,
                            false,
                            true
                        );
                    }
                }
            }
        });
    }

    public openHtmlForm(data: any) {
        const dialogRef = this.rosterDialogComponent.open(
            ShifHtmlFormDialogComponent,
            {
                data,
                width: '600px',
                height: '100%',
                position: { right: '0', top: '0' }
            }
        );
    }

    public searchClientAddress() {
        if (this.selectedClients && this.selectedClients.length > 0) {
            const dialogRef = this.rosterDialogComponent.open(
                ShiftClientLocationDialogComponent,
                {
                    data: { clients: this.selectedClients }, width: '48%',
                    height: '100%',
                    panelClass: 'responsive-dialog',
                    position: { right: '0', top: '0' }
                }
            );

            dialogRef.componentInstance.onAdd.subscribe((result) => {
                if (result !== undefined) {
                    dialogRef.close();
                    let address = result.addressDetails;
                    if (address) {
                        this.formGroup
                            .get("addressDetails")
                            .get("address")
                            .patchValue(address.address);
                        this.selectedAddress = address;
                        if (this.selectedClients && this.selectedClients.length > 0) {
                            this.getClientBillingDetails(
                                this.selectedClients,
                                null,
                                false,
                                true
                            );
                        }
                    }
                }
            });
        }
    }

    public addItems(type: string, dataItem: any) {
        let editItem;
        let editItemList: Item[] = [];
        if (type == ItemActionType.edit) {
            editItem = this.selectedItems.find((x) => x.itemId == dataItem.itemId);
            editItemList.push(editItem);
        } else if (type == ItemActionType.add) {
            editItemList = this.selectedItems;
        }
        const dialogRef = this.rosterDialogComponent.open(AddItemsDialogComponent, {
            data: {
                itemData: editItemList,
                type: type,
                itemTypeList: this.itemTypes,
            },
            width: '800px',
            height: '100%',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().subscribe((result) => {
            if (result !== undefined) {
                if (type == ItemActionType.add) {
                    if (this.selectedItems === undefined) {
                        this.selectedItems = [];
                    }
                    for (var r of result) {
                        this.selectedItems.push(r);
                    }

                    this.itemsGridData = process(this.selectedItems, this.state);
                    if (this.selectedResources && this.selectedResources.length > 0) {
                        this.getResourceCompliantDetails();
                    }
                } else if (type == ItemActionType.edit) {
                    if (this.selectedResources && this.selectedResources.length > 0) {
                        this.getResourceCompliantDetails();
                    }
                }
            }
        });
    }

    public addDocuments(type: string, dataItem: any) {
        let editDocumentType;
        let editDocumentTypeList: Item[] = [];
        if (type == DocumentTypeActionType.edit) {
            editDocumentType = this.selectedClientDocumentTypes.find(
                (x) => x.itemId == dataItem.itemId
            );
            editDocumentTypeList.push(editDocumentType);
        } else if (type == DocumentTypeActionType.add) {
            editDocumentTypeList = this.selectedClientDocumentTypes;
        }
        const dialogRef = this.rosterDialogComponent.open(
            AddDocumentTypeDialogComponent,
            {
                data: {
                    itemData: editDocumentTypeList,
                    type: type,
                    itemTypeList: this.itemTypes,
                },
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            }
        );

        dialogRef.afterClosed().subscribe((result) => {
            if (result !== undefined) {
                if (type == DocumentTypeActionType.add) {
                    if (
                        this.selectedClientDocumentTypes === undefined ||
                        this.selectedClientDocumentTypes == null
                    ) {
                        this.selectedClientDocumentTypes = [];
                    }
                    for (var r of result) {
                        this.selectedClientDocumentTypes.push(r);
                    }
                    var clientList = this.selectedClients;
                    let clientAll = clientList.map((a) => a.userId).join(",");
                    let documentAgrements = this.selectedClientDocumentTypes
                        .map((b) => b.agrementId)
                        .join(",");
                    let formIds = this.selectedClientDocumentTypes
                        .map((c) => c.id)
                        .join(",");
                    this.getHtmlForms(clientAll, documentAgrements, formIds);
                } else if (type == DocumentTypeActionType.edit) {
                    if (this.selectedResources && this.selectedResources.length > 0) {
                    }
                }
            }
        });
    }

    getHtmlForms(clients: string, agrement: string, formIds: string) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.agreementController + "GetItemsHtmlForms";
        const params: any = {
            UserIds: clients,
            AgrementIds: agrement,
            formId: formIds,
        };
        this._dataService
            .getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            //Bind grid data
                            if (!_.isEmpty(data.returnObject)) {
                                this.clientGridDocumentTypesData = process(
                                    data.returnObject,
                                    this.lineItemGridState
                                );
                                this.selectedClientDocumentTypes = data.returnObject;
                            }
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                (error) => () => {
                    this.notificationService.error(null);
                }
            );
    }

    private seriesDate(head: Date, occurence: Date, current: Date): Date {
        const year =
            occurence.getFullYear() === current.getFullYear()
                ? head.getFullYear()
                : current.getFullYear();
        const month =
            occurence.getMonth() === current.getMonth()
                ? head.getMonth()
                : current.getMonth();
        const date =
            occurence.getDate() === current.getDate()
                ? head.getDate()
                : current.getDate();
        const hours =
            occurence.getHours() === current.getHours()
                ? head.getHours()
                : current.getHours();
        const minutes =
            occurence.getMinutes() === current.getMinutes()
                ? head.getMinutes()
                : current.getMinutes();

        return new Date(year, month, date, hours, minutes);
    }

    public onShiftManagerRemove(data: any) {
        this.shiftManagerDetails = null;
    }

    subsidiaryDisplayFn(value: any) {
        return value && typeof value === "object" ? value.name : value;
    }

    checkIfClientAgreementValid() {
        this.eventScheduleCurrentStatusId = this.eventScheduleStatus.statusId;
        this.formGroup.markAsTouched();
        const formValue = this.formGroup.getRawValue();
        const validityResponse = this.validateEventDetails(
            formValue,
            this.eventScheduleStatus.statusId
        );
        if (validityResponse) {
            this.notificationService.error(validityResponse);
            this.eventScheduleCurrentStatusId =
                this.selectedEventDetails["eventScheduleStatusId"];
        } else {
            if (
                this.eventScheduleStatus.statusId === EventScheduleStatus.published &&
                this.clientTypeId == ClientTypes.NDIS
            ) {
                this.blockUIService.startBlockUILoader();
                const url =
                    this.configs.rosterController +
                    "IsValidClientAgreementType?eventScheduleId=" +
                    this.eventId;

                this._dataService
                    .getAllByGet<any>(url)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(
                        (data) => {
                            if (data !== null) {
                                if (!data.isError) {
                                    const response = data.returnObject;
                                    if (response) {
                                        this.getStatusUpdateConfirmation(
                                            this.languageFile.default.App.Dashboard.Roster
                                                .UserConfirmationMsg
                                        );
                                    } else {
                                        this.getShiftPublishConfirmation();
                                    }
                                } else
                                    this.notificationService.error(data.messages[0].description);
                            }
                        },
                        (error) => () => {
                            console.log("error");
                            this.notificationService.error(null);
                        }
                    );
            } else {
                this.getStatusUpdateConfirmation(
                    this.languageFile.default.App.Dashboard.Roster.UserConfirmationMsg
                );
            }
        }
    }

    getShiftPublishConfirmation() {
        const dialogRef = this.rosterDialogComponent.open(
            ShiftPublishConfirmationDialogComponent,
            { disableClose: true, width: "330px", panelClass: "hcc-cd" }
        );
        dialogRef.componentInstance.statement1 =
            this.languageFile.default.App.Dashboard.Roster.ConflictingAgreementStatement;
        dialogRef.componentInstance.statement2 =
            this.languageFile.default.App.Dashboard.Roster.UserConfirmationOnProceed;
        dialogRef
            .afterClosed()
            .toPromise()
            .then((res) => {
                if (res) {
                    this.updateEventScheduleStatus();
                } else {
                    this.eventScheduleCurrentStatusId =
                        this.selectedEventDetails["eventScheduleStatusId"];
                }
            });
    }

    getStatusUpdateConfirmation(msg: string) {
        let modelObject = {
            message: msg,
            buttonOne: "Yes",
            buttonTwo: "No",
        };
        const dialogRef = this.rosterDialogComponent.open(
            ConfirmationDialogComponent,
            {
                data: modelObject,
                disableClose: true,
                width: "330px",
                panelClass: "hcc-cd",
            }
        );
        dialogRef
            .afterClosed()
            .toPromise()
            .then((res) => {
                if (res) {
                    this.updateEventScheduleStatus();
                } else {
                    this.eventScheduleCurrentStatusId =
                        this.selectedEventDetails["eventScheduleStatusId"];
                }
            });
    }

    public updateEventScheduleStatus() {
        const formValue = this.formGroup.getRawValue();
        formValue.id = this.eventId;
        this.saveEventDetails(formValue, this.selectedEventDetails, null, false);
    }

    deriveEventUpdatableStatus(statusId: number) {
        this.isEditMode = false;
        if (this.isShiftPublishUnpublishAllowed) {
            if (
                statusId == null ||
                statusId == EventScheduleStatus.draft ||
                statusId == EventScheduleStatus.unpublished
            ) {
                this.eventScheduleStatus = {
                    label: EventScheduleStatusLabels.published,
                    statusId: EventScheduleStatus.published,
                };
                this.eventActionLabel =
                    this.languageFile.default.Shared.FormButtons.Publish;
                this.isActionBtnAvailable = true;
                this.isEditMode = true;
            } else if (statusId == EventScheduleStatus.published) {
                this.eventScheduleStatus = {
                    label: EventScheduleStatusLabels.unpublished,
                    statusId: EventScheduleStatus.unpublished,
                };
                this.eventActionLabel =
                    this.languageFile.default.Shared.FormButtons.Unpublish;
                this.isActionBtnAvailable = true;
            } else if (statusId == EventScheduleStatus.approved) {
                this.eventScheduleStatus = {
                    statusId: EventScheduleStatus.unpublished,
                };
                this.isActionBtnAvailable = false;
            } else {
                this.isActionBtnAvailable = false;
            }
        }
        if (!this.isEditMode) {
            this.formGroup.disable();
        } else {
            if (this.isShiftCreateEditAllowed) {
                this.formGroup.enable();
            } else this.formGroup.disable();
        }
    }

    addPricingGuide(data: any) {
        const clientType = this.formGroup.get("eventClientTypeDetails").value;
        const isValidClient = clientType ? true : false;
        if (isValidClient) {
            const dialogRef = this.rosterDialogComponent.open(
                LineItemAddDialogComponent,
                {
                    width: '50%',
                    height: '100%',
                    panelClass: 'lineitem-dialog-content',
                    position: { right: '0', top: '0' }
                }

            );
            dialogRef.componentInstance.clientId = data.userId;
            dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
            dialogRef.componentInstance.debtorId = data.debtorId;
            dialogRef.componentInstance.debtor = data.debtor;
            dialogRef.componentInstance.agreementPaymentMethodId = data.agreementPaymentMethodId;
            dialogRef.componentInstance.agreementPaymentMethod = data.agreementPaymentMethod;
            dialogRef.componentInstance.eventScheduleClientId = data.eventScheduleClientId;
            dialogRef.componentInstance.isCustomBillingTemplate = this.isCustomBillingTemplate;
            dialogRef.componentInstance.isBiillableAccommodationType = this.isBillableShift && this.billableShiftTypeId === BillableShiftTypeCodes.Accommodation
            dialogRef.componentInstance.clientTypeId = this.formGroup.get(
                "eventClientTypeDetails"
            ).value;
            dialogRef.componentInstance.existingLineItems = [data];
            let start = moment.utc(new Date(data.rosterStart).toISOString()).format('YYYY-MM-DD HH:mm:ss');
            let end = moment.utc(new Date(data.rosterFinish).toISOString()).format('YYYY-MM-DD HH:mm:ss');
            dialogRef.componentInstance.startDate = moment(
                start
            )
                .utcOffset(0, true)
                .format();
            dialogRef.componentInstance.endDate = moment(
                end
            )
                .utcOffset(0, true)
                .format();
            dialogRef.componentInstance.subsidiary =
                this.formGroup.get("eventSubsidiaries").value;
            if (data.priceListType) {
                dialogRef.componentInstance.priceListType = data.priceListType;
            }

            dialogRef.componentInstance.onAdd.subscribe((result) => {
                if (result) {
                    let lineItem = null;
                    if (Number(clientType) === ClientTypes.NDIS) {
                        lineItem = <NDISPricingData>result[0];
                    } else if (Number(clientType) === ClientTypes.AgedCare) {
                        lineItem = <AgedCarePricingData>result[0];
                    } else if (Number(clientType) === ClientTypes.ICare) {
                        lineItem = <ICarePricingData>result[0];
                    } else if (Number(clientType) === ClientTypes.Private) {
                        lineItem = <PrivatePricingData>result[0];
                    }
                    Object.assign(data, lineItem);
                    data.isHaveConflict = false;
                    if (data) {
                        data["quantity"] = result[0]?.unitId === UnitTypes.Hour ? this.calculateShiftDuration(data) : 1;
                        data["lineItemId"] = result[0]?.lineItemId;
                        data["unitId"] = result[0]?.unitId;
                        data["billedAmount"] = result[0]?.unitId === UnitTypes.Hour ? result[0]?.baseRate * data["quantity"] : result[0]?.baseRate;
                        data["billingAmount"] = result[0]?.unitId === UnitTypes.Hour ? result[0]?.baseRate * data["quantity"] : result[0]?.baseRate;
                    }
                    this.bindClientGrid();
                }
            });
        } else
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster
                    .InvalidClientTypeSelectionErrorMsg
            );
    }

    addTravelPricingGuide(data: any) {
        const clientType = this.formGroup.get("eventClientTypeDetails").value;
        const isValidClient = clientType ? true : false;
        if (isValidClient) {
            const dialogRef = this.rosterDialogComponent.open(
                LineItemAddDialogComponent,
                {
                    width: '50%',
                    height: '100%',
                    panelClass: 'lineitem-dialog-content',
                    position: { right: '0', top: '0' }
                }

            );
            let tmpDebtorId = data.debtorId
            dialogRef.componentInstance.clientId = data.userId;
            dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
            dialogRef.componentInstance.debtorId = data.debtorId;
            dialogRef.componentInstance.debtor = data.debtor;
            dialogRef.componentInstance.agreementPaymentMethodId = data.agreementPaymentMethodId;
            dialogRef.componentInstance.agreementPaymentMethod = data.agreementPaymentMethod;
            dialogRef.componentInstance.eventScheduleClientId = data.eventScheduleClientId;
            dialogRef.componentInstance.isCustomBillingTemplate = this.isCustomBillingTemplate;
            dialogRef.componentInstance.clientTypeId = this.formGroup.get(
                "eventClientTypeDetails"
            ).value;
            dialogRef.componentInstance.existingLineItems = [data];
            let start = moment.utc(new Date(data.rosterStart).toISOString()).format('YYYY-MM-DD HH:mm:ss');
            let end = moment.utc(new Date(data.rosterFinish).toISOString()).format('YYYY-MM-DD HH:mm:ss');
            dialogRef.componentInstance.startDate = moment(
                start
            )
                .utcOffset(0, true)
                .format();
            dialogRef.componentInstance.endDate = moment(
                end
            )
                .utcOffset(0, true)
                .format();
            dialogRef.componentInstance.subsidiary =
                this.formGroup.get("eventSubsidiaries").value;
            if (data.priceListType) {
                dialogRef.componentInstance.priceListType = data.priceListType;
            }

            dialogRef.componentInstance.onAdd.subscribe((result) => {
                if (result) {
                    let lineItem = null;
                    lineItem = <TravelPricingData>result[0];
                    Object.assign(data, lineItem);
                    data.isHaveConflict = false;
                    if (data) {
                        data["quantity"] = result[0]?.unitId === UnitTypes.Hour ? this.calculateShiftDuration(data) : 1;
                        data["lineItemId"] = result[0]?.lineItemId;
                        data["debtorId"] = tmpDebtorId;
                        data["unitId"] = result[0]?.unitId;
                        data["shiftTypeId"] = this.shiftTypes.travel;
                        data["billedAmount"] = result[0]?.baseRate * this.billingDetailFormGroup?.get('travelDistance')?.value;
                        data["billingAmount"] = result[0]?.baseRate * this.billingDetailFormGroup?.get('travelDistance')?.value;
                    }
                }
            });
        } else
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster
                    .InvalidClientTypeSelectionErrorMsg
            );
    }

    addDebtor(dataItem) {
        const isDebtorAutoPicked = false; //(dataItem.agreementHeaderPricingDetailId !== undefined && dataItem.agreementHeaderPricingDetailId !== null && dataItem.agreementHeaderPricingDetailId > 0);
        const dialogRef = this.rosterDialogComponent.open(
            DebtorAddDialogComponent,
            {
                data: {
                    clientId: dataItem.userId,
                    clientTypeId: this.clientTypeId,
                    debtorId: dataItem.debtorId,
                    agreementPaymentMethodId: dataItem.agreementPaymentMethodId,
                    isDebtorAutoPicked: isDebtorAutoPicked,
                },
                width: '800px',
                height: '100%',
                position: { right: '0', top: '0' }
            }
        );

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                const lineItem = result;
                dataItem.debtorId = lineItem.debtorId;
                dataItem.agreementPaymentMethodId = lineItem.agreementPaymentMethodId;
                dataItem.debtor = lineItem.name;
                this.bindClientGrid();
            }
        });
    }

    conditionalTemplateDisplay(dataItem: any) {
        return (
            dataItem &&
            dataItem.clientBillingDetails &&
            dataItem.clientBillingDetails.length > 0
        );
    }

    removeLineItem(data: any) {
        if (data.id > 0) {
            let filteredValue = _.filter(this.selectedClients, function (client) {
                return client.id === data.eventScheduleClientId;
            });
            if (filteredValue && filteredValue.length > 0) {
                let clientBillingDetails = filteredValue[0].clientBillingDetails;
                filteredValue[0].clientBillingDetails = _.reject(
                    clientBillingDetails,
                    function (d) {
                        return d.lineItemId === data.lineItemId;
                    }
                );
                this.bindClientGrid();
            }
        } else {
            _.each(this.selectedClients, function (client) {
                if (client.clientBillingDetails) {
                    client.clientBillingDetails = _.reject(
                        client.clientBillingDetails,
                        function (d) {
                            return d.lineItemId === data.lineItemId;
                        }
                    );
                }
            });
        }
    }

    public onPageChange(e: PageChangeEvent): void {
        this.skip = e.skip;
        this.pageSize = e.take;
        this.currentPage = e.skip / this.pageSize + 1;

        this.filtrationCriterion["pageNo"] = this.currentPage;
        this.editService.getEventListDetails(this.filtrationCriterion);
    }

    handleFilterSubsidiary(value) {
        this.subsidiaryList = this.allSubsidiaryList.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    handleFilterShiftManager(value) {
        this.shiftManagersList = this.allShiftManagerList.filter(
            (s) => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    valueChangeShiftManager(value) {
        this.shiftManagerDetails = value && value > 0 ? this.shiftManagersList.find(val => val.userId === value) : this.shiftManagerDetails;
    }

    handleFilterClient(value) {
        if (this.eventScheduleCurrentStatusId == EventScheduleStatus.draft || this.eventScheduleCurrentStatusId == EventScheduleStatus.unpublished) {
            this.clientsList = this.activeClientList.filter(
                (s) => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1
            );
        }
        else {
            this.clientsList = this.allClientsList.filter(
                (s) => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1
            );
        }
    }

    handleFilterResources(value) {
        this.resourcesList = this.allResourcesList.filter(
            (s) => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    valueChangeSubsidiary(event) {
        const clients =
            this.selectedClients !== undefined &&
            this.selectedClients !== null &&
            this.selectedClients.length > 0;
        const resource =
            this.selectedResources !== undefined &&
            this.selectedResources !== null &&
            this.selectedResources.length > 0;
        const shiftManager = this.shiftManagerDetails !== undefined && this.shiftManagerDetails !== null && this.prevClientTypeId;

        if (clients || resource || shiftManager) {
            const modelObject = {
                message: !shiftManager
                    ? this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ConfirmationMessage.Message
                    : this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ConfirmationMessage.MessageWithShiftManager,
                buttonOne:
                    this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ConfirmationMessage.Yes,
                buttonTwo:
                    this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels
                        .ConfirmationMessage.No,
            };
            const dialogRef = this.rosterDialogComponent.open(
                ConfirmationDialogComponent,
                {
                    data: modelObject,
                    disableClose: true,
                    width: "330px",
                    panelClass: "hcc-cd",
                }
            );
            dialogRef
                .afterClosed()
                .toPromise()
                .then((res) => {
                    if (res) {
                        this.prevSubsidiaryValue = event;
                        this.isClientBillingTemplateIds = null;
                        if (clients) {
                            this.selectedClients = [];
                            this.gridClients = [];
                            this.debtorsFormArray.clear();
                        }

                        if (resource) {
                            this.selectedResources = [];
                            this.isRejected = this.selectedResources?.some(val => val?.rejectComment != null) ? true : false;
                        }

                        if (shiftManager) {
                            this.shiftManagerRef.value = null;
                            this.shiftManagerRef.defaultItem = this.defaultShiftManager;
                            this.shiftManagerDetails = this.defaultShiftManager;
                            this.formGroup.get('shiftManager').setValue(null);
                        }

                        if (this.formGroup.get('addressDetails').get('address').value) {
                            this.formGroup.get('addressDetails').get('address').setValue(null);
                            this.selectedAddress = null;
                        }

                        if (this.formGroup.controls.eventClientTypeDetails.value && this.formGroup.controls.eventSubsidiaries.value) {
                            this.eventSubsidiaries = this.subsidiaryList.filter(val => val.subsidiaryId === this.formGroup.controls.eventSubsidiaries.value);
                            let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
                            let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
                            this.loadUserList(start.format('YYYY-MM-DDTHH:mm:ss'), end.format('YYYY-MM-DDTHH:mm:ss'));
                        }
                        this.getFilteredBillingTemplates();

                    } else {
                        this.formGroup
                            .get("eventSubsidiaries")
                            .setValue(this.prevSubsidiaryValue);
                    }
                    this.enableFromToDates();
                });
        } else {
            this.prevSubsidiaryValue = event;
            if ((this.formGroup.controls.eventClientTypeDetails.value && this.formGroup.controls.eventSubsidiaries.value) || (this.isBillableShift && this.formGroup.controls.billableShiftType.value && this.formGroup.controls.eventSubsidiaries.value)) {
                this.eventSubsidiaries = this.subsidiaryList.filter(val => val.subsidiaryId === this.formGroup.controls.eventSubsidiaries.value);
                let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
                let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
                this.loadUserList(start.format('YYYY-MM-DDTHH:mm:ss'), end.format('YYYY-MM-DDTHH:mm:ss'));
            }
            this.getFilteredBillingTemplates();
            this.enableFromToDates();
        }
        if (this.isBillableShift) {
            this.travelLineItems = [];
            this.billingDetailFormGroup.get('travelDistance').setValue(null);
        }
    }

    bindClientGrid() {
        const self = this;
        let haveConflicts = false;
        self.isHaveLineItemConflicts = false;
        this.selectedClients.forEach((a) => {
            let isStatusPending = false;
            a.status = this.languageFile.default.App.Dashboard.Roster.PendingStatus;
            if (
                a.clientBillingDetails !== undefined &&
                a.clientBillingDetails !== null &&
                a.clientBillingDetails.length > 0
            ) {
                a.status = this.languageFile.default.App.Dashboard.Roster.CompletedStatus;
                a.clientBillingDetails.map((m) => (m.userId = a.userId));
                let customerIndex = this.gridClients.findIndex(val => val.id === a.userId);
                let defaultDebtor = this.debtorsFormArray?.controls[customerIndex]?.getRawValue();
                a.clientBillingDetails.forEach((o) => {
                    o.shiftTypeName = o.shiftType ? o.shiftType : o.shiftTypeName ? o.shiftTypeName : null;
                    if (o.splitShiftDetails && o.splitShiftDetails.length > 0) {
                        if (this.isCustomBillingTemplate) {
                            o.shiftTypeName = "Custom";
                        }
                        haveConflicts = _.some(o.splitShiftDetails, function (element) {
                            return element.isHaveConflict === true;
                        });
                        o.isHaveConflict = haveConflicts;
                        o.splitShiftDetails.map(val => {
                            val.shiftTypeName = val.shiftType ? val.shiftType : val.shiftTypeName ? val.shiftTypeName : null;
                            if (defaultDebtor > 0) {
                                val.debtorId = defaultDebtor;
                            }
                            if (!(val.lineItemId > 0 && val.debtorId > 0)) {
                                isStatusPending = true;
                            }
                            if (this.gridClients?.length > 0 && val.debtorId) {
                                const clientData = this.gridClients?.find(x => x.id === a.userId);
                                const debtor = clientData?.debtors?.find(x => x.id === val.debtorId);
                                if (((!debtor || !debtor?.isActive) && (this.eventScheduleCurrentStatusId == EventScheduleStatus.draft
                                    || this.eventScheduleCurrentStatusId == EventScheduleStatus.unpublished))) {
                                    val.debtorId = null;
                                    val.debtor = null;
                                    isStatusPending = true;
                                }
                            }
                        });
                    } else {
                        haveConflicts = o.isHaveConflict;
                    }
                    if (!self.isHaveLineItemConflicts && haveConflicts) {
                        self.isHaveLineItemConflicts = true;
                    }
                    if (defaultDebtor > 0) {
                        o.debtorId = defaultDebtor;
                        if (this.travelLineItems.length > 0) {
                            this.travelLineItems[0].debtorId = defaultDebtor;
                        }
                    }
                    if (o.splitShiftDetails == null && !(o.lineItemId > 0 && o.debtorId > 0)) {
                        isStatusPending = true;
                    }
                    if (this.gridClients?.length > 0 && o.debtorId) {
                        const clientData = this.gridClients?.find(val => val.id === a.userId);
                        const debtor = clientData?.debtors?.find(val => val.id === o.debtorId);
                        if (((!debtor || !debtor?.isActive) && (this.eventScheduleCurrentStatusId == EventScheduleStatus.draft
                            || this.eventScheduleCurrentStatusId == EventScheduleStatus.unpublished))) {
                            o.debtorId = null;
                            o.debtor = null;
                            isStatusPending = true;
                        }
                    }
                });

                if (isStatusPending)
                    a.status = this.languageFile.default.App.Dashboard.Roster.PendingStatus;

            }
        });

        this.clientGridData = process(this.selectedClients, this.lineItemGridState);

        if (this.formGroup !== undefined) {
            this.formGroup.get("eventClients").patchValue(this.selectedClients);
        }
    }

    get validClientsGrid() {
        return !this.clientGridData.data.filter((d) => d.status !== "Completed")
            .length;
    }

    addClass(newName: string, sidenavbar: any) {
        this.renderer.addClass(sidenavbar, newName);
    }

    public openShiftSplitDialog(data: any) {
        const dialogRef = this.rosterDialogComponent.open(
            ShiftSplitDialogComponent,
            {
                data: {},
                width: '48%',
                height: '100%',
                panelClass: 'spliit-dialog-content',
                position: { right: '0', top: '0' }
            }
        );
        dialogRef.componentInstance.clientId = data.userId;
        dialogRef.componentInstance.eventScheduleClientId =
            data.eventScheduleClientId;
        dialogRef.componentInstance.rosterStart = data.rosterStart;
        dialogRef.componentInstance.rosterFinish = data.rosterFinish;
        dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
        dialogRef.componentInstance.debtor = data.debtor;
        dialogRef.componentInstance.debtorId = data.debtorId;
        dialogRef.componentInstance.agreementPaymentMethodId = data.agreementPaymentMethodId;
        dialogRef.componentInstance.agreementPaymentMethod = data.agreementPaymentMethod;
        dialogRef.componentInstance.splitShiftDetails = _lodash.cloneDeep(
            data.splitShiftDetails
        );
        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
            data.splitShiftDetails = result;
            data.billingAmount = 0;
            data.agreementHeaderPricingDetailId = null;
            data.priceListPriceHeaderDetailId = null;
            data.agedCarePriceDetailId = null;
            data.iCarePriceDetailId = null;
            data.agreementPaymentMethodId = null;
            data.agreementPaymentMethod = null;
            data.itemNumber = "";
            data.lineItemId = 0;
            data.unitId = 0;
            data.itemDescription = "";
            data.lineItemName = "";
            data.baseRate = null;
            data.isHaveConflict = false;

            this.bindClientGrid();
        });
    }

    public conditionalSplitShiftTemplateDisplay(dataItem: any) {
        return dataItem.splitShiftDetails?.length > 0;
    }

    addSidenavbar(isAdd = true) {
        try {
            const el = document.querySelector(".sidenavbar");
            if (isAdd) el.classList.add("sidebar-z-index");
            else el.classList.remove("sidebar-z-index");
        } catch { }
    }

    public validateLineItemAssignment(
        rowData: any,
        isFullValidationEnabled: boolean
    ): boolean {
        if (this.clientTypeId == ClientTypes.NDIS) {
            if (isFullValidationEnabled) {
                return (
                    rowData.lineItemId === undefined ||
                    rowData.lineItemId === null ||
                    rowData.lineItemId === 0
                );
            } else {
                return rowData.lineItemId > 0;
            }
        } else if (this.clientTypeId == ClientTypes.AgedCare) {
            if (isFullValidationEnabled) {
                return (
                    rowData.agedCarePriceDetailId === undefined ||
                    rowData.agedCarePriceDetailId === null ||
                    rowData.agedCarePriceDetailId === 0
                );
            } else {
                return rowData.agedCarePriceDetailId > 0;
            }
        } else if (this.clientTypeId == ClientTypes.ICare) {
            if (isFullValidationEnabled) {
                return (
                    rowData.iCarePriceDetailId === undefined ||
                    rowData.iCarePriceDetailId === null ||
                    rowData.iCarePriceDetailId === 0
                );
            } else {
                return rowData.iCarePriceDetailId > 0;
            }
        } else if (this.clientTypeId == ClientTypes.Private) {
            if (isFullValidationEnabled) {
                return (
                    rowData.privatePriceDetailId === undefined ||
                    rowData.privatePriceDetailId === null ||
                    rowData.privatePriceDetailId === 0
                );
            } else {
                return rowData.privatePriceDetailId > 0;
            }
        }
    }

    //adds shift recurrences
    openRecurrenceDialog(data: any) {
        const isEventScheduleDurationValid = this.checkRosterDurationValidity(
            this.selectedEventDetails["actualStart"],
            this.selectedEventDetails["actualEnd"],
            24
        );

        if (isEventScheduleDurationValid) {
            const dialogRef = this.rosterDialogComponent.open(
                ShiftRecurrenceDialogComponent,
                {
                    data: {},
                    width: '1200px',
                    height: '70%',
                    panelClass: "recurrence-dialog"
                }
            );
            dialogRef.componentInstance.eventId = this.eventId;
            dialogRef.componentInstance.showRecurrenceSelection = false;
            dialogRef.componentInstance.startDate =
                this.selectedEventDetails["actualStart"];
            dialogRef.componentInstance.endDate =
                this.selectedEventDetails["actualEnd"];
            dialogRef.componentInstance.isEdit = this.isRecurrence;

            dialogRef.componentInstance.onRecur.subscribe((result) => {
                this.editService.read(this.filtrationCriterion);
                this.isRecurrence = result;
            });
        } else {
            this.notificationService.error(
                this.languageFile.default.App.Dashboard.Roster
                    .RecurrencePrevenseDueToExceededDurationErroMsg
            );
        }
    }

    public expandedDetailKeys: any[] = [];

    public expandDetailsBy = (dataItem: any): any => {
        return dataItem.userId;
    }

    tabClick(tab) {
        this.tabIndex = tab.index;
        if (this.tabIndex == 1) {
            this.loadShiftNoteDetails();
        }
    }

    loadShiftNoteDetails() {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetShiftNotesById';
        var params: any = { eventId: this.eventId, isDataRefresh: false };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.shiftNotes = data.returnObject;
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });



    }
    onExpandChildNote(parentNote: any): void {
        parentNote.showAllChiledNote = true;
    }

    onCollepsText(parentNote: any): void {
        parentNote.isTextExpand = false;
        parentNote.sliceValue = 1000;
    }

    onExpandText(parentNote: any): void {
        parentNote.isTextExpand = true;
        parentNote.sliceValue = parentNote.comment.length;
    }

    onStepChange(eventCreationStepper) {
        const child = document.getElementsByClassName('mat-step-label-active');

        for (let i = 0; i < child.length; i++) {
            child[i].parentElement.classList.add("completed-panel");
        }
    }

    downloadEventSchedules() {
        const dialogRef = this.rosterDialogComponent.open(RosterViewDownloadDialogComponent, { data: { 'formGroupValues': {} }, width: '500px' });
        dialogRef.componentInstance.dialogType = (this.rosterViewType == RosterViewTypes.RosterByResources) ? 1 : (this.rosterViewType == RosterViewTypes.RosterByClients ? 2 : (this.rosterViewType == RosterViewTypes.RosterByBusinessPartner) ? 3 : 4);
        dialogRef.componentInstance.onAdd.subscribe((result) => {
            dialogRef.close();
        });
    }

    navigateToClientProfile(clientId?: any) {
        if (this.accessClientRecord && clientId != undefined && clientId > 0) {
            const url = this.router.serializeUrl(this.router.createUrlTree([`./dashboard/client/manage/${clientId}`]));
            window.open(url, '_blank');
            return;
        }
    }

    navigateToEmployeeProfile(resourceId?: any) {
        if (this.accessTeamMemberRecord && resourceId != undefined && resourceId > 0) {
            const url = `./dashboard/employee/manage;id=${resourceId}`;
            window.open(url, '_blank');
            return;
        }
    }

    showTooltip(toolTipVal: any) {
        this.eventIdNumber = toolTipVal;
        this.isTooltipShow = true;
    }

    closeTooltip() {
        this.isTooltipShow = false;
    }

    public switchView(enable: boolean): void {
        if (enable == true) {
            this.isDetailedView = false;
            if (this.rosterViewType != this.rosterViewTypes.RosterByResources) {
                this.eventHeight = 40;
            }
            else {
                this.eventHeight = 50;
            }
        }
        else if (enable == false) {
            this.isDetailedView = true;
            if (this.rosterViewType != this.rosterViewTypes.RosterByResources) {
                this.eventHeight = 142;
            }
            else {
                this.eventHeight = 145;
            }
        }
        this.issettingToggleExpanded = false;
    }

    public weekFirstDayChange(weekDay: any): void {
        var changeValue = weekDay.currentTarget.defaultValue;
        if (changeValue == 0) {
            this.weekStart = Day.Monday;
        }
        else {
            this.weekStart = Day.Sunday;
        }
        setTimeout(() => {
            this.getCurrentViewDates();
        }, 1000);
        this.issettingToggleExpanded = false;
    }

    tabChange(e) {
        this.tabIndex = e.index;
    }

    onSliderEvent() {
        this.issettingToggleExpanded = false;
        this.isFilterHeaderPanelExpanded = !this.isFilterHeaderPanelExpanded;
        if (this.clientList.length <= 1) {
            this.loadInitialData();
        }
    }

    formFilterCliteria() {
        let filteredValues = this.rosterViewFormGroup.getRawValue();

        if (filteredValues) {
            const filterFields = ['resourceId', 'clientId', 'caseManagerId', 'clientTypeId', 'errorEventId', 'shiftStatusId'];

            filterFields.forEach(field => {
                const list = this.getListByField(field);
                if (filteredValues[field]?.length === list.length && list.length > 1) {
                    filteredValues[field] = [];
                }
            });

            const subsidiaryListLength = this.subsidiryList.length;
            if (filteredValues['subsidiaryId']?.length === subsidiaryListLength && subsidiaryListLength > 1) {
                filteredValues['subsidiaryId'] = [];
            }

            if (filteredValues['rosterViewType'] === RosterViewTypes.RosterByClients) {
                filteredValues['groupingId'] = this.isActiveChecked
                    ? filteredValues['clientId']?.filter(x => x.isActive).map(x => x.userId)
                    : filteredValues['clientId']?.map(x => x.userId);
                filteredValues['clientId'] = [];
            }
            else if (filteredValues['rosterViewType'] === RosterViewTypes.RosterByResources) {
                filteredValues['groupingId'] = this.isActiveChecked
                    ? filteredValues['resourceId']?.filter(x => x.isActive).map(x => x.userId)
                    : filteredValues['resourceId']?.map(x => x.userId);
                filteredValues['resourceId'] = [];
            }
            else if (filteredValues['rosterViewType'] === RosterViewTypes.RosterBySubsidiaries) {
                filteredValues['groupingId'] = filteredValues['subsidiaryId']?.map(x => x.subsidiaryId);
                filteredValues['subsidiaryId'] = [];
            }
        }

        return filteredValues;
    }

    private getListByField(field: string): any[] {
        switch (field) {
            case 'resourceId': return this.resourceList;
            case 'clientId': return this.clientList;
            case 'caseManagerId': return this.caseManagerList;
            case 'clientTypeId': return this.clientTypeList;
            case 'errorEventId': return this.errorEvents;
            case 'subsidiaryId': return this.subsidiryList;
            default: return [];
        }
    }

    async getFilteredEvents() {
        this.isSubFilterApplied = this.filterCriterion.subsidiaryId.length > 0;
        var filterCriteria = this.formFilterCliteria();
        if (filterCriteria !== undefined && filterCriteria) {
            this.formFiltercriteria(filterCriteria);
            this.resetPaging();
            this.filtrationCriterion["pageNo"] = this.currentPage;
            await this.editService.getEventListDetails(this.filtrationCriterion);
        }
        this.isFilterHeaderPanelExpanded = this.editService?.eventDetailsError ? true : false;
    }

    resetFiltrationParams() {
        this.rosterViewFormGroup.get('resourceId').reset();
        this.rosterViewFormGroup.get('subsidiaryId').reset();
        this.rosterViewFormGroup.get('clientId').reset();
        this.rosterViewFormGroup.get('clientTypeId').reset();
        this.rosterViewFormGroup.get('errorEventId').reset();
        this.rosterViewFormGroup.get('caseManagerId').reset();
        this.rosterViewFormGroup.get('shiftStatusId').setValue(-1);
        this.rosterViewFormGroup.get('isUnallocatedShifts').setValue(false);
        this.rosterViewFormGroup.get('isBillableShiftsOnlyToggle').setValue(false);
        this.rosterViewFormGroup.get('isRejectedShifts').setValue(false);
        this.filterCriterion = { resourceId: [], groupingId: [], clientId: [], subsidiaryId: [], clientTypeId: [], caseManagerId: [], shiftStatusId: -1, isUnallocatedShifts: false, isBillableShiftsOnly: false, isRejectedShifts: false };
        if (this.filterCriterion !== undefined && this.filterCriterion) {
            this.formFiltercriteria(this.filterCriterion);
            this.resetPaging();
            this.filtrationCriterion["pageNo"] = this.currentPage;
            this.editService.getEventListDetails(this.filtrationCriterion);
        }
        this.isFilterHeaderPanelExpanded = false;
    }

    onUnallocatedEventScheduleSlideChange(value) {
        value = value.checked;
        this.rosterViewFormGroup.get('isUnallocatedShifts').setValue(value);
        if (value) {
            this.rosterViewFormGroup.get('resourceId').setValue(this.resourceList);
            this.rosterViewFormGroup.get('resourceId').disable();
            this.rosterViewFormGroup.get('isRejectedShifts').setValue(false);
            this.rosterViewFormGroup.get('isRejectedShifts').disable();
        }
        else {
            this.rosterViewFormGroup.get('resourceId').enable();
            this.rosterViewFormGroup.get('isRejectedShifts').enable();
        }
        this.getFilteredEvents();
    }

    public toggleCalendarView() {
        this.isCalendarView = true;
        this.isGridView = false;
    }

    public toggleGridView() {
        this.isCalendarView = false;
        this.isGridView = true;
    }

    public onFilterDate(event, view: number = 2) {
        const format = view === 2 ? 'YYYY-MM' : 'YYYY-MM-DD';
        this.selectedDate = new Date(moment(event).format(format));

        setTimeout(() => {
            this.getCurrentViewDates();
        }, 1000);
    }

    public selectToday() {
        const date = new Date();
        this.selectedDate = new Date(moment(date).format("YYYY-MM-DD"));

        setTimeout(() => {
            this.getCurrentViewDates();
        }, 1000);
    }

    public dateSelected() {
        return moment(this.selectedDate).format("YYYY MMMM")
    }

    public addDays(date, days) {
        const dateCopy = new Date(date);
        dateCopy.setDate(date.getDate() + days);
        return dateCopy;
    }

    public addMonths(date, month) {
        const dateCopy = new Date(date);
        dateCopy.setMonth(date.getMonth() + month);
        return dateCopy;
    }

    public getPreviousNextTooltip(value) {
        let tooltip = '';
        if (this.selectedViewIndex == 1) {
            tooltip = value === 0 ? 'Previous Week' : 'Next Week';
        } else if (this.selectedViewIndex == 2) {
            tooltip = value === 0 ? 'Previous Month' : 'Next Month';
        } else if (this.selectedViewIndex == 0) {
            tooltip = value === 0 ? 'Previous Day' : 'Next Day';
        }
        return tooltip;
    }

    public navigateToPrevious() {
        if (this.selectedViewIndex == 1) {
            this.subscription = this.scheduler.dateRangeStream.pipe(
                take(1)).subscribe(data => {
                    if (data) {
                        this.selectedDate = this.addDays(data['start'], -7);
                        this.subscription.unsubscribe();
                    }
                })
        }
        if (this.selectedViewIndex == 2) {
            this.subscription = this.scheduler.dateRangeStream.pipe(
                take(1)).subscribe(data => {
                    if (data) {
                        this.selectedDate = this.addMonths(data['start'], -1);
                        this.subscription.unsubscribe();
                    }
                })
        }
        if (this.selectedViewIndex == 0) {
            this.subscription = this.scheduler.dateRangeStream.pipe(
                take(1)).subscribe(data => {
                    if (data) {
                        this.selectedDate = this.addDays(data['start'], -1);
                        this.subscription.unsubscribe();
                    }
                })
        }

        setTimeout(() => {
            this.getCurrentViewDates();
        }, 1000);
    }

    public getCurrentViewDates() {
        this.oldDateRange = this.scheduler.dateRangeStream;
        this.subscription = this.scheduler.dateRangeStream.pipe(
            take(1)).subscribe(data => {
                if (data) {
                    if (this.selectedViewIndex === 0) {
                        this.calendarTopDate = moment(data['start']).format('dddd');
                    } else if (this.selectedViewIndex === 1) {
                        this.calendarTopDate = data['text'];
                    } else if (this.selectedViewIndex === 2) {
                        this.calendarTopDate = moment(data['text'], 'MMMM YYYY').format('YYYY MMMM');
                    }
                    this.subscription.unsubscribe();
                }
            });
    }

    public navigateToNext() {
        if (this.selectedViewIndex == 1) {
            this.subscription = this.scheduler.dateRangeStream.pipe(
                take(1)).subscribe(data => {
                    if (data) {
                        this.selectedDate = this.addDays(data['start'], 7);
                        this.subscription.unsubscribe();
                    }
                })
        }
        if (this.selectedViewIndex == 2) {
            this.subscription = this.scheduler.dateRangeStream.pipe(
                take(1)).subscribe(data => {
                    if (data) {
                        this.selectedDate = this.addMonths(data['start'], 1);
                        this.subscription.unsubscribe();
                    }
                })
        }
        if (this.selectedViewIndex == 0) {
            this.subscription = this.scheduler.dateRangeStream.pipe(
                take(1)).subscribe(data => {
                    if (data) {
                        this.selectedDate = this.addDays(data['start'], 1);
                        this.subscription.unsubscribe();
                    }
                })
        }
        setTimeout(() => {
            this.getCurrentViewDates();
        }, 1000);
    }

    public weekAndDayView() {
        if (this.selectedViewIndex == 1 || this.selectedViewIndex == 3) {
            return true
        }
    }

    public toggleLegendsPopup() {
        this.isLegendsPopup = !this.isLegendsPopup;
    }

    public openInFullScreen() {
        this.router.navigate([]).then(result => { window.open(`./dashboard/roster/roster-view-by-resource?fullScreenMode=1&&view=${this.selectedViewIndex}`, '_blank'); });
    }

    //New Implementation Starts

    public changeBillingTemplate(value) {
        this.selectedBillingTemplate = this.clientBillingTemplates.find(
            (x) => Number(x.value) == value
        );
    }

    public toggleBillable(event) {
        this.isBillableShift = event.checked;
        if (this.isBillableShift) {
            this.travelLineItems = [];
            this.formGroup.get('shiftPeriod').clearValidators();
            this.isNonBillable = false;
        } else {
            this.formGroup.get('shiftPeriod')
                .setValidators([CustomValidators.dynamicRequiredValidator(this.isShiftPeriodEnable && !this.isBillableShift)]);
        }      
        this.setDefaultDateTime();
        this.resourcesList = [];
        this.allResourcesList = [];
        this.shiftManagersList = [];
        this.allShiftManagerList = [];
        this.clientsList = [];
        this.allClientsList = [];
        this.selectedResources = [];
        this.selectedClients = [];
        this.gridClients = [];
        this.debtorsFormArray.clear();
        this.formGroup.get("eventClientTypeDetails").patchValue(null);
        this.formGroup.get('addressDetails').get('address').setValue(null);
        this.formGroup.get('totalTravelDistance').setValue(null);
        this.formGroup.get('eventSubsidiaries').setValue(null);
        let actualStart = this.formGroup.get("start").value;
        let actualEnd = this.formGroup.get("end").value;
        this.getEventDetails(
            { actualStart, actualEnd },
            this.scheduler
        );
        this.addSidenavbar();
    }

    setDefaultDateTime() {
        let startDate = this.formGroup.get("start").value;
        let endDate = this.formGroup.get("end").value;
        if (this.isBillableShift && this.billableShiftTypeId === this.billableShiftTypeCodes.KM) {
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(0, 1, 0, 0);
        } else {
            startDate = new Date(new Date().setHours(9, 0, 0, 0));
            endDate = new Date(new Date().setHours(10, 0, 0, 0));
        }
        this.formGroup.get("start").setValue(startDate);
        this.formGroup.get('end').setValue(endDate);
    }

    public toggleNonBillable(event, isEditMode: boolean = false) {
        this.isNonBillable = event.checked;
        if (event.checked) {
            this.accordion.closeAll();
            this.formGroup.get('eventShiftTypeDetails').setValidators([Validators.required]);
            this.formGroup.get('eventShiftTypeDetails').setValue(null);
            const clients =
                this.selectedClients !== undefined &&
                this.selectedClients !== null &&
                this.selectedClients.length > 0;
            const resource =
                this.selectedResources !== undefined &&
                this.selectedResources !== null &&
                this.selectedResources.length > 0;
            if (clients) {
                this.selectedClients = [];
                this.gridClients = [];
                this.debtorsFormArray.clear();
            }
            if (resource && !isEditMode) {
                this.selectedResources = [];
                this.isRejected = this.selectedResources?.some(val => val?.rejectComment != null) ? true : false;
            }
            if (this.formGroup.get('addressDetails').get('address').value) {
                this.formGroup.get('addressDetails').get('address').setValue(null);
            }
            if (this.formGroup.get('totalTravelDistance').value) {
                this.formGroup.get('totalTravelDistance').setValue(null);
            }
            if (this.formGroup.get('eventSubsidiaries').value && !isEditMode) {
                this.formGroup.get('eventSubsidiaries').setValue(null);
            }
            this.formGroup.controls.eventClientTypeDetails.patchValue(ClientTypes.NotBillable);
            this.formGroup.controls.eventClientTypeDetails.disable();
            this.formGroup.controls.eventClients.disable();
            this.clientTypeId = ClientTypes.NotBillable;
            this.isBillableShift = false;
        }
        else {
            this.formGroup.get('eventShiftTypeDetails').clearValidators();
            this.formGroup.get('eventShiftTypeDetails').updateValueAndValidity();
            this.formGroup.controls.eventClientTypeDetails.enable();
            this.formGroup.controls.eventClients.enable();
            this.formGroup.controls.eventClientTypeDetails.patchValue(null);
        }
        this.enableFromToDates();
    }

    public selectClient(value): void {
        if (value && !this.selectedClients.some(val => val.userId === value)) {
            this.debtorsFormArray.push(new UntypedFormControl(null));
            if (this.isBillableShift) {
                if (this.selectedClients.length > 0) {
                    this.resetGridClients(this.selectedClients[0]["userId"]);
                }
                let selectedClient = this.allClientsList.find(data => data.userId === value);
                this.selectedClients.push(selectedClient);
                this.getDebtorsByClientId(selectedClient.userId);
                this.isBillableClientChanged = true;
                if (selectedClient.clientTypeId && selectedClient.clientTypeId > 0) {
                    this.formGroup.get("eventClientTypeDetails").patchValue(selectedClient.clientTypeId);
                    this.clientTypeName = this.clientTypeListDetails.find(a => a.clientTypeId == selectedClient.clientTypeId).clientTypeName;
                    this.clientTypeId = selectedClient.clientTypeId;
                    let start = moment.parseZone(this.formGroup.get('start').value, 'YYYY-MM-DD HH:mm:ss');
                    let end = moment.parseZone(this.formGroup.get('end').value, 'YYYY-MM-DD HH:mm:ss');
                    this.resetTravelLineItems(value, start, end);
                    this.loadUserList(start, end);
                }
            } else {
                let selectedClient = this.allClientsList.find(data => data.userId === value);
                this.selectedClients.push(selectedClient);
                this.getResourcesList(this.formGroup.get('start').value, this.formGroup.get('end').value);
                this.validateSleepoverShift();
                this.getDebtorsByClientId(value);
            }
        }
    }

    public resetTravelLineItems(client, start, end): void {
        if (this.isBillableShift && this.travelLineItems.length == 0 && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation || this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
            var tmpTravelLineItem: any = {
                shiftTypeId: this.shiftTypes.travel,
                shiftType: "Travel",
                userId: client,
                baseRate: 0,
                unitId: 0,
                priceListType: 0,
                priceDetailId: 0,
                isAddTravel: true,
                rosterStart: moment(start).utcOffset(0, true).format(),
                rosterFinish: moment(end).utcOffset(0, true).format(),
                debtorId: null,
                agreementPaymentMethodId: 0
            };
            this.travelLineItems.push(tmpTravelLineItem);
        }
    }

    public removeClient(value): void {
        if (value) {
            let index = this.selectedClients.findIndex(data => data.userId === value);
            if (index > -1) {
                this.selectedClients.splice(index, 1);
            }
        }
    }

    public selectStaff(value): void {
        if (value && !this.selectedResources.some(val => val.empId === value)) {
            let selectedStaff = this.allResourcesList.find(data => data.empId === value);
            this.selectedResources.push(selectedStaff);
            this.clientGrid.expandRow(0);
        }
    }

    public removeStaff(value): void {
        if (value) {
            let index = this.selectedResources.findIndex(data => data.empId === value);
            if (index > -1) {
                this.selectedResources.splice(index, 1);
                this.isRejected = this.selectedResources?.some(val => val?.rejectComment != null) ? true : false;
            }
        }
    }

    public loadUserList(start, end) {
        if (!this.isBillableShift) {
            this.getShiftManagersList();
        }

        if (this.clientTypeId !== ClientTypes.NotBillable) {
            this.getClientsList();
        }
        else {
            if (!this.isBillableShift) {
                this.getResourcesList(start, end);
            }
        }
    }

    public getResourcesList(start, end) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.employeeController + this.configs.getRosterAvailableEmployees;
        let clientId = [];
        this.selectedClients.forEach(item => clientId.push({ optionId: item.userId }))
        const params = { subsidiaryId: this.eventSubsidiaries[0].subsidiaryId, startDateTime: start, endDateTime: end, clientId: clientId };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.allResourcesList = response;
                            this.resourcesList = response;
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    public getShiftManagersList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.getReferenceDetails;
        const params: any = {
            referenceType: UserType.Resources, eventSubsidiaries: this.eventSubsidiaries,
            clientTypeId: this.formGroup?.get("eventClientTypeDetails")?.value ? this.formGroup?.get("eventClientTypeDetails")?.value : this.clientTypeId ? this.clientTypeId : 0
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.shiftManagersList = response.filter(x => x.isActive);
                            this.allShiftManagerList = response.filter(x => x.isActive);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    public getClientsList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.getReferenceDetails;
        const params: any = { referenceType: UserType.Clients, eventSubsidiaries: this.eventSubsidiaries, clientTypeId: (this.formGroup?.get("eventClientTypeDetails")?.value && (!this.isBillableShift || this.isBillableShift && this.selectedClients.length > 0)) ? this.formGroup?.get("eventClientTypeDetails")?.value : 0 };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        this.allClientsList = response;
                        this.clientsList = response.filter(x => x.isActive);
                        this.activeClientList = response.filter(x => x.isActive);
                        if (this.isBillableShift && this.isBillableClientChanged) {
                            this.getFilteredBillingTemplates();
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    public toggleAddressForm() {
        const dialogRef = this.dialog.open(EmployeeAddressPopupComponent, {
            data: 'Client-Address',
            width: "48%",
            height: "100%",
            panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
            position: { right: "0", top: "0" },
        });

        dialogRef.afterClosed().subscribe((result) => {
            if (result && result.title == "Client-Address") {
                let address = result.data;
                if (address) {
                    this.formGroup
                        .get("addressDetails")
                        .get("address")
                        .patchValue(address);
                    this.selectedAddress = address;
                    if (this.selectedClients && this.selectedClients.length > 0) {
                        this.getClientBillingDetails(
                            this.selectedClients,
                            null,
                            false,
                            true
                        );
                    }
                }
            }
        });
    }

    checkStepValidation(step: number): boolean {
        let isValid = false;
        if (step === 2) {
            isValid = this.formGroup.controls.eventSubsidiaries.valid || this.formGroup.controls.eventClientTypeDetails.valid ||
                this.formGroup.controls.start.valid || this.formGroup.controls.end.valid ? true : false;
        }
        return isValid;
    }

    selectBillingTemplate(value) {
        this.billingContact?.reset();
        let defaultBilligTemp = this.clientBillingTemplates.find(val => val.value === value);
        this.isCustomBillingTemplate = (defaultBilligTemp && defaultBilligTemp.order == 1);
        this.isDeletedTemplate = (defaultBilligTemp && defaultBilligTemp.groupCode == 0);
        this.populateBillingDetails(defaultBilligTemp.value);
    }

    populateBillingDetails(billingTemplate) {
        let isNDIS = false;
        this.selectedClients.forEach(val => {
            val.clientBillingtemplateId = Number(billingTemplate);
            switch (this.clientTypeId) {
                case ClientTypes.NDIS: {
                    val?.clientBillingDetails?.forEach(el => {
                        el.unitId = el.unitId ? el.unitId : 0;
                    });
                    isNDIS = true;
                    break;
                }
                case ClientTypes.AgedCare: {
                    val?.agedCareClientBillingDetails?.forEach(el => {
                        el.unitId = el.unitId ? el.unitId : 0;
                    });
                    break;
                }
                case ClientTypes.ICare: {
                    val?.iCareClientBillingDetails?.forEach(el => {
                        el.unitId = el.unitId ? el.unitId : 0;
                    });
                    break;
                }
                case ClientTypes.Private: {
                    val?.privateClientBillingDetails?.forEach(el => {
                        el.unitId = el.unitId ? el.unitId : 0;
                    });
                    break;
                }
            }
        });
        this.getClientBillingDetails(this.selectedClients, null, false, true, false, isNDIS);
        this.bindClientGrid();
    }

    debtorTravelSelection(value, dataItem) {
        const clientDebtors = this.gridClients.find(val => val.id === dataItem.userId);
        const debtor = clientDebtors.debtors.find(val => val.id === value);
        this.travelLineItems[0].debtorId = debtor ? debtor.id : null;
        this.travelLineItems[0].debtor = debtor ? debtor.name : null;
        this.travelLineItems[0].agreementPaymentMethodId = debtor ? debtor.debtorTypeId : null;
        this.travelLineItems[0].agreementPaymentMethod = debtor ? debtor.debtorTypeName : null;
    }

    debtorSelection(value, dataItem) {
        const clientDebtors = this.gridClients.find(val => val.id === dataItem.userId);
        const debtor = clientDebtors.debtors.find(val => val.id === value);
        if (this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.Service_KM && debtor && debtor.id > 0 && this.travelLineItems.length > 0) {
            this.travelLineItems[0].debtorId = debtor.id;
        }

        dataItem.clientBillingDetails.forEach(val => {
            val.debtorId = debtor ? debtor.id : null;
            val.debtor = debtor ? debtor.name : null;
            val.agreementPaymentMethodId = debtor ? debtor.debtorTypeId : null;
            val.agreementPaymentMethod = debtor ? debtor.debtorTypeName : null;
            if (val.splitShiftDetails && val.splitShiftDetails.length > 0) {
                val.splitShiftDetails.forEach(split => {
                    split.debtorId = debtor ? debtor.id : null;
                    split.debtor = debtor ? debtor.name : null;
                    split.agreementPaymentMethodId = debtor ? debtor.debtorTypeId : null;
                    split.agreementPaymentMethod = debtor ? debtor.debtorTypeName : null;
                });
            }
        });
        this.bindClientGrid();
    }

    public ngOnDestroy(): void {
        this.dateChangeSubscription?.unsubscribe();
        this.isFilterApplied = false;
        this.editService.selectedViewIndex = 1;
        this.editService.isActiveAndAll = 1;
        this.editService.resetData();
    }

    public numberOnly(event) {
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode != 46 && event.value > 1000) {
            return false;
        }

        return true;
    }

    //New Implementation Ends

    closeToolTip(anchor) {
        anchor.hide()
    }

    isDurationShort(dataItem) {
        const duration = moment(dataItem.originalShiftEnd).diff(dataItem.originalShiftStart, 'minutes');
        return duration < 40;
    }

    getDisplayNames(data: any[]): string {
        const displayedNames = data?.slice(0, 2).map(dataItem => dataItem.userFullName).join(', ');
        const remainingCount = data?.length - 2;
        return remainingCount > 0 ? `${displayedNames}, +${remainingCount}` : displayedNames;
    }

    getEventClientsTooltip(data: any[]): string {
        return data?.map(dataItem => dataItem.userFullName).join(', ');
    }

    openCancelShiftDialog(event) {
        const dialogRef = this.dialog.open(
            CancelShiftDialogComponent,
            {
                width: '48%',
                height: '100%',
                data: {
                    reasons: this.reasons,
                    eventScheduleId: null,
                    clientType: event.dataItem.clientType,
                    isBillableShift: event.dataItem.isBillableShift
                },
                position: { right: '0', top: '0' }
            }
        );

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                this.cancelShift(result, event.dataItem.id);
            }
        });
    }

    cancelShift(value, id) {
        const payload = this.prepareCancelShiftPayload(value, id);
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.cancelShiftFromView;
        this._dataService.add<any>(url, payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const error = data.isError;
                        if (!error) {
                            const msg = {
                                customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.CancelSuccessMessage,
                                title: this.languageFile.default.Shared.ToastrMessages.Title.Success,
                            };
                            this.notificationService.sucess(msg);
                            this.editService.getEventListDetails(this.filtrationCriterion);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    prepareCancelShiftPayload(data, id) {
        return {
            eventScheduleId: id,
            cancellationReasonId: parseInt(data.reason),
            payableToStaff: data.payable,
            chargeable: data.chargeable,
            otherReason: data.reason == "7" ? data.other : null, // Checking if Cancellation Reason is Other(Id 7 is for Other)
            resourceAmendmentBulkSubmissionDetails: null,
            clientAmendmentBulkSubmissionDetails: null
        }
    }

    togglePriceDescriptionExpand(description: string) {
        this.isPriceDescriptionExpanded[description] = !this.isPriceDescriptionExpanded[description];
    }

    backToTop() {
        this.editService.myEvents = [];
        this.editService.groupingData = [];
        this.resetPaging();
        this.filtrationCriterion["pageNo"] = this.currentPage;
        this.editService.getEventListDetails(this.filtrationCriterion);
        this.globalSharedService.triggerScrollTopEvent(true);
        const element = this.elementRef.nativeElement.querySelector('.k-scheduler-timeline-week-view .k-scheduler-pane:nth-child(2) .k-scheduler-content');
        element.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    toggleUnallocatedShifts(event: boolean) {
        this.isUnallocatedToggle = event;
        var filterCriteria = this.formFilterCliteria();
        this.formFiltercriteria(filterCriteria);
        this.editService.getEventListDetails(this.filtrationCriterion);
    }

    toggleBillableShiftsOnly(event: boolean) {
        this.isBillableShiftsOnlyToggle = event;
        var filterCriteria = this.formFilterCliteria();
        this.formFiltercriteria(filterCriteria);
        this.editService.getEventListDetails(this.filtrationCriterion);
    }

    loadInitialData() {
        const url = this.configs.rosterController + "GetRosterFiltrationDetails";
        var params: any = {
            dataExposureCriterion: { isClientReferencedDataOn: true, isResourceReferencedDataOn: true, isSubsidiaryReferencedDataOn: true, isCaseManagerReferencedDataOn: true },
            isActive: this.isActiveChecked
        };
        this._dataService.getAllByPost<any>(url, params)
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.isCaseManager = response.isCaseManager;
                            this.subsidiryList = response.subsidiaryDetails;
                            this.clientTypeList = response.clientTypeDetails.filter(val => val.clientTypeId !== 3);
                            this.clientList = response.clientDetails;
                            this.resourceList = response.resourceDetails;
                            this.caseManagerList = response.caseManagers;
                            this.shiftStatus = response.shiftStatus;
                            this.shiftStatus.push({ name: "Invoiced", value: EventScheduleFilterStatus.invoiced });
                            this.shiftStatus.push({ name: "Rejected", value: EventScheduleFilterStatus.rejected });
                            this.selectedDocumentType = response.DocumentTypeListDetails;
                            if (this.rosterViewType == RosterViewTypes.RosterByResources) { this.originalTotal = this.resourceList ? this.resourceList.length : 0 }
                            else if (this.rosterViewType == RosterViewTypes.RosterByClients) { this.originalTotal = this.clientList ? this.clientList.length : 0 }
                            else if (this.rosterViewType == RosterViewTypes.RosterBySubsidiaries) { this.originalTotal = this.subsidiryList ? this.subsidiryList.length : 0 }
                            this.isFilterDataLoaded = false;
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    isRecurrenceError() {
        return !this.notAllowedRecurrenceErrorIds.some(id => this.selectedEventDetails?.errorListIds?.includes(id));
    }

    public checkBroken(event: any, resource: any): boolean {
        if (this.rosterViewType === this.rosterViewTypes.RosterByResources) {
            const matched = event.dataItem.eventResources?.find(
                res => res.userResourceId === resource[0]?.userId
            );
            return matched?.isBroken === true;
        }
        return false;
    }

    public checkOvertime(event: any, resource: any): boolean {
        if (this.rosterViewType === this.rosterViewTypes.RosterByResources) {
            const matched = event.dataItem.eventResources?.find(
                res => res.userResourceId === resource[0]?.userId
            );
            return matched?.isOvertime === true || matched?.isOverTime === true;
        }
        return false;
    }

}