import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import moment from 'moment';
import { PermissionList } from '../../../../shared/models/PermissionList.model';
import { NgxPermissionsService } from 'ngx-permissions';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { ClientTypes, RosterBillablesTemplate, ShiftExpensesStatus } from '../../../../shared/constants/constant';
import { ResourceExpenseAttachmentAddDialogComponent } from './resource-amendment-request-dialog/resource-amendment-request-attachement-dialog.component';
import * as _lodash from 'lodash';
import { Constants } from '../../../../shared/constants/constant';
import { ResourceAmendmentDestinationDialogComponent } from './resourse-amendment-requet-destination-dialog/resourse-amendment-requet-destination-dialog.component';
import { process, State } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { DataStateChangeEvent, GridDataResult, SaveEvent } from '@progress/kendo-angular-grid';
import { RosterUtilityExtension } from '../roster-view/roster-utility-extension';
import { Observable, Subject, Subscription } from 'rxjs';
import { RegX } from 'src/shared/utilities/regex.common';

@Component({
    selector: 'resource-amendment-request',
    templateUrl: './resource-amendment-request.component.html',
    styleUrls: ['./resource-amendment-request.component.scss']
})

export class ResourceAmendmentRequestComponent extends RosterUtilityExtension implements OnInit, OnDestroy {

    public amendmentRequestformGroup: UntypedFormGroup;
    languageFile: any;
    public isViewMode = false;
    public amendmentRequestDetails: any;
    public isApproved: any = false;
    public amendmentRequestId: number;
    public eventScheduleResourceId: number;
    public isShiftApprovalAllowed: boolean;
    public shiftExpensesStatus = ShiftExpensesStatus;
    public shiftClients = [];
    public priceListItems = [];
    public currencySymbol = '$';
    public sleepoverRequests = [];
    public clientTypeId: number;
    public clientTypes = ClientTypes;
    public isManualClockOut = false;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    private editedRowIndex: number;
    public formGroup: UntypedFormGroup;
    public payrollDetails: any[] = [];
    public alteredPayRollDetails: any[] = [];;
    public payrollBreakdownTemplateId: number;
    public isOverride: boolean;
    public eventScheduleClientDetails: any;
    public readonly searchSubject = new Subject<any | undefined>();
    public dateChangeSubscription: Subscription;
    isCustomBillingTemplate: boolean;
    isRequestKmAutoCopy: boolean; 
    @Output() onAdd = new EventEmitter<any>();
    @Output() onApproved = new EventEmitter<string>();

    @Input() resourceAmendment: any;
    @Output("refreshDetails") refreshFun: EventEmitter<any> = new EventEmitter();

    @Input() isAdjustment: boolean;
    @Input() shiftCancellationDetails: any;
    @Input() adjustmentClientTypeId: number;
    @Input() adjustmentRequestId: number;
    @Input() adjustmentEventScheduleResourceId: number;
    @Input() shiftAdjustmentId: number;
    @Input() isContainerized: boolean;
    @Input() isOverrideViewMode: boolean;
    @Input() index: number = 0;
    @Input() isShiftCancelled: boolean = false;
    @Input() eventScheduleStatusId: number;
    @Input() resourcesDetail: any;
    @Input() eventStartDate: any;
    @Input() eventEndDate: any;
    dialogRef: any;

    public state: State;
    public destinationGridData: GridDataResult;
    public isPendingApprovalStatus: boolean = false;

    public statePayrollBreakdown: State;
    public payrollBreakdownGridData: GridDataResult;
    visibleExpence: boolean = false;
    isEnabled: boolean = false;
    payrollApprovedOrCancelledDateTime: any;

    constructor(private route: ActivatedRoute,
        private configs: Configuration,
        private blockUIService: UILoaderService,
        private router: Router,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService,
        private fb: UntypedFormBuilder,
        private permissionsService: NgxPermissionsService,
        private dialogComponent: MatDialog,
        private paginationService: PaginationConfigService,
    ) {
        super();
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.statePayrollBreakdown = _lodash.cloneDeep(this.paginationService.state);
        this.languageFile = configs.languageFileObject;
    }

    public ngOnInit(): void {
        this.eventScheduleResourceId = this.resourceAmendment.eventScheduleResourceId;
        this.isEnabled = this.resourceAmendment.isAllowAmendment == true ? (this.eventScheduleStatusId !== 49 ? true : false) : (this.resourceAmendment.isAllowSave == true ? true : false);
        this.amendmentRequestId = this.resourceAmendment.id ? this.resourceAmendment.id : 0;
        this.clientTypeId = this.resourceAmendment.clientTypeId;
        this.payrollDetails = this.resourceAmendment.eventScheduleResourcePayrollDetails;
        this.alteredPayRollDetails=this.resourceAmendment.eventScheduleResourcePayrollDetails;
        this.payrollBreakdownTemplateId = this.resourceAmendment.payrollTemplateId;
        this.isCustomBillingTemplate = this.resourceAmendment.isCustomBillingTemplate;
        this.isRequestKmAutoCopy=this.resourceAmendment.isRequestKmAutoCopyEnabled;

        this.retrieveLineItems();

        this.isShiftApprovalAllowed = this.permissionsService.getPermission(PermissionList.ShiftApproval) ? true : false;

        this.amendmentRequestformGroup = new UntypedFormGroup({});
        this.amendmentRequestformGroup = this.fb.group({
            id: this.amendmentRequestId,
            clientTypeId: this.clientTypeId,
            eventScheduleResourceId: this.eventScheduleResourceId,
            amendedStartDate: new UntypedFormControl({value: '', disabled: true}, null),
            amendedFinishDate: new UntypedFormControl({value: '', disabled: true}, null),
            actualStartDate: new UntypedFormControl('', Validators.required),
            actualFinishDate: new UntypedFormControl('', Validators.required),
            amendmentduration: new UntypedFormControl({value: '', disabled: true}),
            duration: new UntypedFormControl(),
            actualTravelDistance: new UntypedFormControl(),
            isMealBreak: new UntypedFormControl(false),
            mealBreakDuration: new UntypedFormControl(),
            isMoveOn: new UntypedFormControl(false),
            expenses: this.fb.array([]),
            resourceRequestedSleepoverForClients: this.fb.array([]),
            destinations: []
        });

        this.formatAmendmentRequestData(this.resourceAmendment);

        this.amendmentRequestformGroup.get('destinations').valueChanges.subscribe(value => {
            this.bindDestinationGrid(value);
        });

        this.amendmentRequestformGroup.get('actualTravelDistance').valueChanges.subscribe(value => {
            this.isBudgetExceeded();
        });

        this.setupDebouncedValidation();

        if (this.shiftCancellationDetails.cancelledBy && this.shiftCancellationDetails.cancelledDate) {
            this.amendmentRequestformGroup.disable();
        }

        var stillUtc = moment.utc(this.resourceAmendment.payrollApprovedOrCancelledDateTime).toDate();
        this.payrollApprovedOrCancelledDateTime = moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);

        if (!this.isEnabled) {
            this.amendmentRequestformGroup.controls.actualStartDate.disable();
            this.amendmentRequestformGroup.controls.actualFinishDate.disable();
            this.amendmentRequestformGroup.controls.isMealBreak.disable();
            this.amendmentRequestformGroup.controls.duration.disable();
            this.amendmentRequestformGroup.controls.actualTravelDistance.disable();
        }
    }

    createExpenseFormGroups(expenses) {
        if (expenses !== undefined && expenses !== null && expenses.length > 0) {
            if (this.amendmentRequestformGroup.disabled) this.amendmentRequestformGroup.enable();
            const expenseFormArray = this.amendmentRequestformGroup.get('expenses') as UntypedFormArray;
            expenses.forEach((item, i) => { item.lineId = i + 1; expenseFormArray.push(this.newExpenseFormGroup(item)); });
            if (this.isViewMode) this.amendmentRequestformGroup.disable();
        }
    }

    newExpenseFormGroup(expense): UntypedFormGroup {

        const self = this;

        const formGroup = this.fb.group({
            id: expense.id,
            description: expense.description,
            value: { value: expense.value, disabled: expense.id > 0 ? true : false },
            amendmentDescription: expense.amendmentDescription,
            amendmentValue: expense.amendmentValue,
            isActive: expense.isActive,
            hccTStatusId: expense.hccTStatusId,
            status: expense.status,
            isTravelAdded: expense.isTravelAdded,
            isMobileExpenseRequest: expense.isMobileExpenseRequest ? true : false,
            isAmended: expense.isAmended,
            isEdit: false,
            blobUrl: expense.blobUrl,
            lineId: expense.lineId,
            eventScheduleResourceAllocationAmendmentTravelExpense: this.fb.array([]),
            eventScheduleResourceAllocationAmendmentAgedCareTravelExpense: this.fb.array([]),
            eventScheduleResourceAllocationAmendmentICareTravelExpense: this.fb.array([]),
            eventScheduleResourceAllocationAmendmentPrivateTravelExpense: this.fb.array([]),
            expenseAttachments: new UntypedFormControl([])
        });

        if (expense.isMobileExpenseRequest) {
            formGroup.controls.amendmentValue.setValidators([Validators.required, Validators.pattern(RegX.NINE_TWO_AMOUNT_PATTERN)]);
        }

        if (expense.id > 0) {
            formGroup.controls.isTravelAdded.disable();
        }

        if (expense.id === 0) {
            formGroup.get('value').setValidators([Validators.required, Validators.pattern(RegX.NINE_TWO_AMOUNT_PATTERN)]);
            formGroup.get('description').setValidators([Validators.required]);

        }

        formGroup.updateValueAndValidity();

        if (expense.isTravelAdded) {
            if (ClientTypes.ndis === this.clientTypeId) {
                const travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentTravelExpense') as UntypedFormArray;
                expense.eventScheduleResourceAllocationAmendmentTravelExpense.forEach(item => {
                    travelExpenseFormArray.push(this.newTravelExpenseFormGroup(item));
                });
            }
            else if (ClientTypes.cdc === this.clientTypeId) {
                const travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentAgedCareTravelExpense') as UntypedFormArray;
                expense.eventScheduleResourceAllocationAmendmentAgedCareTravelExpense.forEach(item => {
                    travelExpenseFormArray.push(this.newTravelExpenseFormGroup(item));
                });
            }
            else if (this.clientTypeId === ClientTypes.icare) {
                const travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentICareTravelExpense') as UntypedFormArray;
                expense.eventScheduleResourceAllocationAmendmentICareTravelExpense.forEach(item => {
                    travelExpenseFormArray.push(this.newTravelExpenseFormGroup(item));
                });
            }
            else if (this.clientTypeId === ClientTypes.private) {
                const travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentPrivateTravelExpense') as UntypedFormArray;
                expense.eventScheduleResourceAllocationAmendmentPrivateTravelExpense.forEach(item => {
                    travelExpenseFormArray.push(this.newTravelExpenseFormGroup(item));
                });
            }
        }

        formGroup.get('isTravelAdded').valueChanges.subscribe(val => {
            let travelExpenseFormArray = new UntypedFormArray([]);
            const travelExpense = { id: 0, hccTClientId: null, hccTPriceListHeaderId: null, quantity: null, isActive: true, unitPrice: null, createdDate: new Date() };
            if (ClientTypes.ndis === this.clientTypeId) {
                travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentTravelExpense') as UntypedFormArray;
                travelExpense['hccTPriceListHeaderTravelDetailsId'] = null;
            }
            else if (ClientTypes.cdc === this.clientTypeId) {
                travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentAgedCareTravelExpense') as UntypedFormArray;
                travelExpense['hccTPriceListHeaderAgedCareTravelDetailId'] = null;
            }
            else if (this.clientTypeId === ClientTypes.icare) {
                travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentICareTravelExpense') as UntypedFormArray;
                travelExpense['hccTPriceListHeaderICareTravelDetailId'] = null;
            }
            else if (this.clientTypeId === ClientTypes.private) {
                travelExpenseFormArray = formGroup.get('eventScheduleResourceAllocationAmendmentPrivateTravelExpense') as UntypedFormArray;
                travelExpense['hccTPriceListHeaderPrivateTravelDetailId'] = null;
            }
            if (val) {
                if (travelExpenseFormArray.length === 0) {
                    travelExpenseFormArray.push(self.newTravelExpenseFormGroup(travelExpense));
                }
            }
            else {
                if (travelExpenseFormArray.length > 0) {
                    while (travelExpenseFormArray.length !== 0) { travelExpenseFormArray.removeAt(0); }
                }
            }
        });

        return formGroup;
    }

    isFutureDate() {
        return moment(this.resourceAmendment.actualFinishDate) < moment(new Date());
    }

    newTravelExpenseFormGroup(travelExpense): UntypedFormGroup {

        if (travelExpense.total === undefined) {
            travelExpense.total = null;
            if (travelExpense.quantity !== undefined && travelExpense.quantity !== null && travelExpense.unitPrice !== undefined && travelExpense.unitPrice !== null) {
                travelExpense.total = travelExpense.quantity * travelExpense.unitPrice;
            }
        }

        const formGroup = this.fb.group({
            id: travelExpense.id,
            hccTEventScheduleClientsId: new UntypedFormControl(travelExpense.hccTEventScheduleClientsId, [Validators.required]),
            quantity: new UntypedFormControl(travelExpense.quantity, [Validators.required]),
            isActive: travelExpense.isActive,
            unitPrice: travelExpense.unitPrice,
            total: travelExpense.total,
            createdBy: travelExpense.createdBy,
            createdDate: travelExpense.createdDate
        });

        if (ClientTypes.ndis === this.clientTypeId) {
            formGroup.addControl('hccTPriceListHeaderTravelDetailsId', new UntypedFormControl(travelExpense.hccTPriceListHeaderTravelDetailsId, [Validators.required]));

            formGroup.get('hccTPriceListHeaderTravelDetailsId').valueChanges.subscribe(val => {
                const item = this.priceListItems.filter(function (a) { return a.itemId === val; });
                formGroup.get('unitPrice').setValue(item[0].unitPrice);
                const quantity = formGroup.get('quantity').value;
                if (item[0].unitPrice !== undefined && item[0].unitPrice !== null && quantity !== undefined && quantity !== null) {
                    const total = quantity * item[0].unitPrice;
                    formGroup.get('total').patchValue(total);
                }
            });
        }
        else if (ClientTypes.cdc === this.clientTypeId) {
            formGroup.addControl('hccTPriceListHeaderAgedCareTravelDetailId', new UntypedFormControl(travelExpense.hccTPriceListHeaderAgedCareTravelDetailId, [Validators.required]));

            formGroup.get('hccTPriceListHeaderAgedCareTravelDetailId').valueChanges.subscribe(val => {
                const item = this.priceListItems.filter(function (a) { return a.itemId === val; });
                formGroup.get('unitPrice').setValue(item[0].unitPrice);
                const quantity = formGroup.get('quantity').value;
                if (item[0].unitPrice !== undefined && item[0].unitPrice !== null && quantity !== undefined && quantity !== null) {
                    const total = quantity * item[0].unitPrice;
                    formGroup.get('total').patchValue(total);
                }
            });
        }
        else if (this.clientTypeId === ClientTypes.icare) {
            formGroup.addControl('hccTPriceListHeaderICareTravelDetailId', new UntypedFormControl(travelExpense.hccTPriceListHeaderICareTravelDetailId, [Validators.required]));
            formGroup.get('hccTPriceListHeaderICareTravelDetailId').valueChanges.subscribe(val => {
                const item = this.priceListItems.filter(function (a) { return a.itemId === val; });
                formGroup.get('unitPrice').setValue(item[0].unitPrice);
                const quantity = formGroup.get('quantity').value;
                if (item[0].unitPrice !== undefined && item[0].unitPrice !== null && quantity !== undefined && quantity !== null) {
                    const total = quantity * item[0].unitPrice;
                    formGroup.get('total').patchValue(total);
                }
            });
        }
        else if (this.clientTypeId === ClientTypes.private) {
            formGroup.addControl('hccTPriceListHeaderPrivateTravelDetailId', new UntypedFormControl(travelExpense.hccTPriceListHeaderPrivateTravelDetailId, [Validators.required]));
            formGroup.get('hccTPriceListHeaderPrivateTravelDetailId').valueChanges.subscribe(val => {
                const item = this.priceListItems.filter(function (a) { return a.itemId === val; });
                formGroup.get('unitPrice').setValue(item[0].unitPrice);
                const quantity = formGroup.get('quantity').value;
                if (item[0].unitPrice !== undefined && item[0].unitPrice !== null && quantity !== undefined && quantity !== null) {
                    const total = quantity * item[0].unitPrice;
                    formGroup.get('total').patchValue(total);
                }
            });
        }

        formGroup.get('quantity').valueChanges.subscribe(val => {
            const unitPrice = formGroup.get('unitPrice').value;
            if (unitPrice !== undefined && unitPrice !== null && val !== undefined && val !== null) {
                const total = val * unitPrice;
                formGroup.get('total').patchValue(total);
            }
        });
        return formGroup;
    }

    public retrieveLineItems() {
        if (this.clientTypeId === ClientTypes.ndis) this.retrieveNDISareLineItems();
        else if (this.clientTypeId === ClientTypes.cdc) this.retrieveAgedCareLineItems();
        else if (this.clientTypeId === ClientTypes.icare) this.retrieveICareLineItems();
        else if (this.clientTypeId === ClientTypes.private) this.retrievePrivateLineItems();
    }

    public retrieveNDISareLineItems() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetTravelPriceListItems';
        const params = { eventScheduleResourceAllocationAmendmentId: this.amendmentRequestId, eventScheduleResourceId: this.eventScheduleResourceId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            response.map(a => a.displayName = a.itemNumber);
                            this.priceListItems = response;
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

    public retrieveAgedCareLineItems() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetAgedCareTravelPriceListItems';
        const params = { eventScheduleResourceAllocationAmendmentId: this.amendmentRequestId, eventScheduleResourceId: this.eventScheduleResourceId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            response.map(a => a.displayName = a.itemName);
                            this.priceListItems = response;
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

    public retrieveICareLineItems() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetICareTravelPriceListItems';
        const params = { eventScheduleResourceAllocationAmendmentId: this.amendmentRequestId, eventScheduleResourceId: this.eventScheduleResourceId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            response.map(a => a.displayName = a.itemName);
                            this.priceListItems = response;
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

    public retrievePrivateLineItems() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetPrivateTravelPriceListItems';
        const params = { eventScheduleResourceAllocationAmendmentId: this.amendmentRequestId, eventScheduleResourceId: this.eventScheduleResourceId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            response.map(a => a.displayName = a.itemName);
                            this.priceListItems = response;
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

    mapLineItems(items: []) {
        if (ClientTypes.ndis === this.clientTypeId)
            this.priceListItems = items.map(a => a['displayName'] = a['itemNumber']);
        else if (ClientTypes.cdc === this.clientTypeId) this.priceListItems = items.map(a => a['displayName'] = a['itemName']);
    }

    formatAmendmentRequestData(data) {

        if (data.amendedStartDate !== null) {
            data.amendedStartDate = moment.utc(new Date(data.amendedStartDate).toISOString()).toDate();
        }
        if (data.amendedFinishDate !== null) {
            data.amendedFinishDate = moment.utc(new Date(data.amendedFinishDate).toISOString()).toDate();
        }

        if (data.actualStartDate !== null) {
            data.actualStartDate = moment.utc(new Date(data.actualStartDate).toISOString()).toDate();
        }
        if (data.actualFinishDate !== null) {
            data.actualFinishDate = moment.utc(new Date(data.actualFinishDate).toISOString()).toDate();
        }

        let scheduleDuration = this.getScheduleDuration(
            data.actualStartDate,
            data.actualFinishDate
        );

        this.amendmentRequestformGroup.get('actualStartDate').patchValue(data.actualStartDate);
        this.amendmentRequestformGroup.get('actualFinishDate').patchValue(data.actualFinishDate);
        this.amendmentRequestformGroup.get('amendedStartDate').patchValue(data.amendedStartDate);
        this.amendmentRequestformGroup.get('amendedFinishDate').patchValue(data.amendedFinishDate);
        if(data.actualTravelDistance != null && Number(data.actualTravelDistance) >= 0){
            this.amendmentRequestformGroup.get('actualTravelDistance').patchValue(data.actualTravelDistance);
        }else if(data.amendedTravelDistance && this.isRequestKmAutoCopy){
            this.amendmentRequestformGroup.get('actualTravelDistance').patchValue(data.amendedTravelDistance);
        }
        this.amendmentRequestformGroup.get('destinations').patchValue(data.destinations);
        this.amendmentRequestformGroup.get('isMealBreak').patchValue(data.isMealBreak);
        this.amendmentRequestformGroup.get('mealBreakDuration').patchValue(data.mealBreakDuration);
        this.amendmentRequestformGroup.get('isMoveOn').patchValue(data.isMoveOn);
        this.amendmentRequestformGroup.get('amendmentduration').patchValue((data.amendedStartDate == null && data.amendedFinishDate == null) ? 0 : this.getScheduleDuration(data.amendedStartDate, data.amendedFinishDate
        ));
        this.amendmentRequestformGroup.get('duration').patchValue(scheduleDuration);

        if ((!data.amendedTravelDistance && data.amendedTravelDistance > 0) || (!data.originalTravelDistance && data.originalTravelDistance > 0)) {
            this.amendmentRequestformGroup.get('actualTravelDistance').setValidators(Validators.required);
            this.amendmentRequestformGroup.get('actualTravelDistance').updateValueAndValidity();
        }

        this.isApproved = (data.resourceStatusId == 15 || data.resourceStatusId == 9) ? true : false;

        if (this.isApproved || this.eventScheduleStatusId === 49) {
            this.isViewMode = true;
        }
        this.shiftClients = data.shiftClients;

        this.createExpenseFormGroups(data.expenses);

        this.createSleepoverFormGroup(data.resourceRequestedSleepoverForClients);

        this.isManualClockOut = data.isManualClockOut;

        return data;
    }

    createSleepoverFormGroup(data: any) {
        if (data) {
            const sleepoverFormArray = this.amendmentRequestformGroup.get('resourceRequestedSleepoverForClients') as UntypedFormArray;
            data.forEach(item => {
                sleepoverFormArray.push(this.fb.group({
                    id: item.id,
                    eventScheduleClientId: item.eventScheduleClientId,
                    isAmendedSleepoverActive: item.isAmendedSleepoverActive,
                    isActualSleepoverActive: item.isActualSleepoverActive,
                    clientName: item.clientName,
                    amendedSleepoverLabel: item.amendedSleepoverLabel
                }));
            });
        }
    }

    showResourceAmendmentConfirmationDialog() {
        if (this.resourceAmendment.amendedTravelDistance && this.resourceAmendment.amendedTravelDistance > 0 && this.amendmentRequestformGroup.get('actualTravelDistance').value === null) {
            return this.notificationService.error(this.languageFile.App.Dashboard.Roster.ResourceAmendmentRequest.ApprovedKMValidationMsg);
        }
        if (!this.amendmentRequestformGroup.valid) {
            return this.notificationService.error(this.languageFile.default.Shared.CommonErrorMessage.InvalidForm);
        }
        this.getUserConfirmation(true);
    }

    onResourceAmendmentSave(resourceAmendment: any) {
        this.saveAmendmentRequestReviewedDetails(false);
    }

    getUserConfirmation(isApproved: boolean) {
        var isEventStartDateAmended = moment(new Date(this.amendmentRequestformGroup.get('actualStartDate').value)).format() !== moment(new Date(this.eventStartDate)).format();
        var isEventFinishDateAmended = moment(new Date(this.amendmentRequestformGroup.get('actualFinishDate').value)).format() !== moment(new Date(this.eventEndDate)).format();
        var isApprovedKMs = this.amendmentRequestformGroup.get('actualTravelDistance').value && this.amendmentRequestformGroup.get('actualTravelDistance').value > 0;
        var confirmationMessage;
        if ((isApproved) && ((this.shiftClients.length === 1) && (isEventStartDateAmended || isEventFinishDateAmended || isApprovedKMs))) {
            confirmationMessage = (isApprovedKMs && !isEventStartDateAmended && !isEventFinishDateAmended) ?
                                  this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.UserConfirmationMsgForKmApproval :
                                  this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.UserConfirmationMsgForCopyingPayrollAmendment;
        }
        else {
            confirmationMessage = this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.UserConfirmationMsg;
        }
        const modelObject = {
            message: confirmationMessage,
            buttonOne: "Yes",
            buttonTwo: "No",
        }
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "350px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.saveAmendmentRequestReviewedDetails(isApproved);
            }
        });
    }

    getUserConfirmationForClientAmendment() {

        this.getEventScheduleClientByShiftId().subscribe(
            data => {
                if (data.statusId != 21 && data.latestClientAmendmentId == null) { //do not show confirmation for client amendment if client amendment is already approved from grid or from client amendment screen. Amendment status changes only when approved from grid. Therefore client amendment is tracked by latestClientAmendmentId value
                    const modelObject = {
                        title: this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.ClientAmendmentConfirmationTitle,
                        message: this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.UserConfirmationMsgForClientAmendment,
                        buttonOne: "Yes",
                        buttonTwo: "No"
                    }
                    const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "380px", panelClass: "hcc-cd" });
                    dialogRef.afterClosed().toPromise().then((res) => {
                        if (res) {
                            const url = './dashboard/roster/client-amendment-request/' + 0 + '/' + Number(data.id) + '/' + this.clientTypeId;
                            const queryParams = { isViewMode: 'false' };
                            this.router.navigate([url], { queryParams });
                        } else {
                            this.isViewMode = true;
                        }
                    });
                }
            },
        );
    }

    bindSaveData(isApproved: boolean, saveData: any) {

        let saveObj = {};
        saveObj = saveData;
        saveObj['id'] = this.amendmentRequestId;
        saveObj['isApproved'] = isApproved;
        saveObj['isOverride'] = this.isManualClockOut;

        saveData['actualStartDate'] = moment(saveData['actualStartDate']).utcOffset(0, true).format();
        saveData['actualFinishDate'] = moment(saveData['actualFinishDate']).utcOffset(0, true).format();
        saveData['eventScheduleResourcePayrollDetails'] = this.isCustomBillingTemplate?this.alteredPayRollDetails:this.payrollDetails;
        saveData['eventSchedulePayrollTemplateId'] = this.payrollBreakdownTemplateId;

        saveData['eventScheduleResourceId'] = this.resourceAmendment.eventScheduleResourceId;
        let bulkDataObj = {};
        bulkDataObj['resourceAmendmentRequestDetails'] = [saveData];
        bulkDataObj['isResourceAdjustment'] = this.isAdjustment ? this.isAdjustment : false;
        return bulkDataObj;
    }

    saveAmendmentRequestReviewedDetails(isApproved: boolean) {

        isApproved = this.isAdjustment ? true : isApproved;
        if (this.validate(isApproved)) {
            const saveData = this.amendmentRequestformGroup.getRawValue();
            saveData['clientTypeId'] = saveData['clientTypeId'] ?? 6;
            if (saveData['actualFinishDate'] < saveData['actualStartDate']) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            }
            else if (!this.checkRosterDurationValidity(saveData['actualStartDate'], saveData['actualFinishDate'], 48)) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShftDurationExceedErrorMsg);
            }
            else {
                this.blockUIService.startBlockUILoader();
                const url = this.configs.rosterController + 'SaveResourceAmendmentReviewedDetails';
                const params = this.bindSaveData(isApproved, saveData);

                this._dataService.add<any>(url, params)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data !== null) {
                            if (!data.isError) {
                                const response = data.returnObject;
                                if (response) {

                                    if (!this.isAdjustment) {                                    
                                        if (!isApproved)
                                            this.notificationService.sucess();
                                        if (isApproved) {
                                            this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ApproveMessage, title: "" });
                                            this.isApproved = true;
                                            this.isViewMode = true;
                                            this.onApproved.emit("Approved");                                  
                                        }
                                        this.refreshFun.emit();
                                    }
                                    else {
                                        this.onAdd.emit(params);
                                    }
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
        }
        else { this.formValidation(this.amendmentRequestformGroup); }
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    validate(isApproved: boolean): boolean {
        if (isApproved && this.amendmentRequestformGroup.valid) {
            const data = this.amendmentRequestformGroup.getRawValue();
            if (data.expenses !== undefined && data.expenses !== null && data.expenses.length > 0) {
                const pending = data.expenses.filter(a => a.hccTStatusId === ShiftExpensesStatus.Pending);
                if (pending && pending.length > 0) {
                    this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ResourceAmendmentRequest.Expenses.ValidationMsg);
                    return false;
                }
            }

            if (data.isMealBreak && (data['mealBreakDuration'] === undefined || data['mealBreakDuration'] === null || data['mealBreakDuration'] === 0)) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ResourceAmendmentRequest.MealBreakErrorMsg);
                return false;
            }


        }
        return this.amendmentRequestformGroup.valid;
    }

    navigateBack() {
        this.router.navigate(['./dashboard/roster/roster-review-approval']);
    }

    changeFormStatus() {
        if (this.isViewMode) {
            this.amendmentRequestformGroup.disable();
        }
        else {
            this.amendmentRequestformGroup.enable();
            if (this.amendmentRequestDetails.amendedTravelDistance !== undefined && this.amendmentRequestDetails.amendedTravelDistance !== null && this.amendmentRequestDetails.amendedTravelDistance > 0) {
                this.amendmentRequestformGroup.get('actualTravelDistance').setValidators(Validators.required);
                this.amendmentRequestformGroup.get('actualTravelDistance').updateValueAndValidity();
            }

            const formArray = this.amendmentRequestformGroup.get('expenses') as UntypedFormArray;
            const disbledFormArray = formArray.controls.filter(a => a.get('hccTStatusId').value !== ShiftExpensesStatus.Pending);
            disbledFormArray.map(a => a.disable());
        }
    }

    enableEditFormGroup(formGroup: UntypedFormGroup) {
        formGroup.get('isEdit').patchValue(!formGroup.get('isEdit').value);
        formGroup.controls.isTravelAdded.enable();
        formGroup.updateValueAndValidity();

    }

    changeExpenseStatus(formGroup: UntypedFormGroup, statusId: number) {
        if (statusId !== ShiftExpensesStatus.Reject && formGroup.get('amendmentValue').value === null && formGroup.get('isMobileExpenseRequest').value) {
            return this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.RequiredApprovedExpenseAmount);
        }
        this.isPendingApprovalStatus = true;
        formGroup.get('hccTStatusId').patchValue(statusId);
        const status = (statusId === ShiftExpensesStatus.Approve) ? 'Pending Approval' : 'Pending Reject';
        formGroup.get('status').patchValue(status);
        formGroup.get('isEdit').patchValue(false);
        formGroup.get('isTravelAdded').disable();
        formGroup.get('amendmentValue').clearValidators();
        formGroup.get('amendmentValue').updateValueAndValidity();
        formGroup.get('isTravelAdded').updateValueAndValidity();
    }

    public download(blobURL: string) { if (blobURL !== undefined && blobURL !== null && !_.isEmpty(blobURL)) { window.open(blobURL, '_blank'); } }

    public addExpenses() {
        this.visibleExpence = true;
        const expenseFormArray = this.amendmentRequestformGroup.get('expenses') as UntypedFormArray;
        const expense = { id: 0, isActive: true, hccTStatusId: ShiftExpensesStatus.Pending, status: 'New Request', isTravelAdded: false, isAmended: false, lineId: expenseFormArray.length + 1 };
        expenseFormArray.insert(0, this.newExpenseFormGroup(expense));
    }

    public removeExpenses(index: number) {
        const expenseFormArray = this.amendmentRequestformGroup.get('expenses') as UntypedFormArray;
        expenseFormArray.removeAt(index)
    }

    removeExpenseConfirmation(index: number) {
        const modelObject = {
            message: this.languageFile.default.App.Dashboard.Roster.ResourceAmendmentRequest.Expenses.ExpenseRemoveConfirmationMsg, buttonOne: 'Yes', buttonTwo: 'No'
        }
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "350px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) { this.removeExpenses(index); }
        });
    }

    getAttachments(expense: UntypedFormGroup): [] {
        const attachments = expense.get('expenseAttachments').value;
        return attachments
    }

    attachemntDialog(expense: UntypedFormGroup, isAdd = true) {
        const dialogRef = this.dialogComponent.open(ResourceExpenseAttachmentAddDialogComponent, {
            data: { formGroup: _lodash.cloneDeep(expense), isAdd: isAdd }, width: '48%',
            height: '350px',
            panelClass: 'side-popup'
        });
        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                if (isAdd) {
                    const attachments = expense.get('expenseAttachments').value;
                    result.lineId = expense.get('lineId').value;
                    attachments.push(result);
                    expense.get('expenseAttachments').patchValue(attachments);
                }
                else expense.get('expenseAttachments').patchValue(result);
            }
        });
    }

    removeAttachment(expense: UntypedFormGroup, index: number) {
        const attachments = expense.get('expenseAttachments').value;
        attachments.splice(index, 1);
        expense.get('expenseAttachments').patchValue(attachments);
    }

    public addDestinations() { this.openDestinationDialog(); }

    public removeDestination(dataItem) {
        if (dataItem.id > 0) { dataItem.isActive = false; }
        else {
            let destinations = this.amendmentRequestformGroup.get('destinations').value;
            if (destinations.find(x => x == dataItem)) {
                destinations.splice(destinations.findIndex(x => x == dataItem), 1);
                this.amendmentRequestformGroup.get('destinations').setValue(destinations);
            }
        }
    }

    public undoRemoveDestination(dataItem) { dataItem.isActive = true; }

    public openDestinationDialog(dataItem = null) {
        const dialogRef = this.dialogComponent.open(ResourceAmendmentDestinationDialogComponent, { data: { amendmentRequestId: this.amendmentRequestId, clients: this.shiftClients, data: dataItem, isKmTravelExtended: this.amendmentRequestDetails.isKmTravelExtended, maxWidth: '400px' } });
        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                let destinations = this.amendmentRequestformGroup.get('destinations').value;
                let sumKm = 0;
                if (destinations !== undefined && destinations !== null) {
                    sumKm = destinations.reduce((accumulator, object) => { return accumulator + object.km; }, 0);
                }

                let actualKm = 0;

                if (this.amendmentRequestformGroup.get('actualTravelDistance').value !== undefined && this.amendmentRequestformGroup.get('actualTravelDistance').value !== null) {
                    actualKm = this.amendmentRequestformGroup.get('actualTravelDistance').value;
                }

                sumKm += (result.km - (dataItem !== null ? dataItem.km : 0));

                if (sumKm <= actualKm) { this.updateGridData(result, dataItem); }
                else { this.openConfirmationDialog(result, dataItem); }
            }
        });
    }

    bindDestinationGrid(destinations) {
        if (destinations !== undefined && destinations !== null) {
            this.destinationGridData = process(destinations, this.state);
        }
    }

    openConfirmationDialog(result, dataItem = null) {
        const modelObject = {
            message: this.languageFile.default.App.Dashboard.Roster.ResourceAmendmentRequest.KmExceedConfirmationMsg,
            buttonOne: 'Yes',
            buttonTwo: 'No'
        }
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: '330px', panelClass: 'hcc-cd' });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) { this.updateGridData(result, dataItem); }
        });
    }

    updateGridData(result, dataItem = null) {
        let destinations = this.amendmentRequestformGroup.get('destinations').value;
        if (dataItem == null) {
            if (!(destinations !== undefined && destinations !== null && destinations.length > 0)) {
                destinations = [];
            }

            destinations.push(result);
        }
        else {
            const index = destinations.findIndex(x => x == dataItem);
            destinations[index] = result;
        }
        this.amendmentRequestformGroup.get('destinations').setValue(destinations);
    }

    isBudgetExceeded(): boolean {

        if (!this.isEnabled) { return false; }

        const value = this.amendmentRequestformGroup.get('actualTravelDistance').value !== undefined && this.amendmentRequestformGroup.get('actualTravelDistance').value !== null ? this.amendmentRequestformGroup.get('actualTravelDistance').value : 0;
        const shiftkm = this.resourceAmendment.originalTravelDistance !== undefined && this.resourceAmendment.originalTravelDistance != null ? this.resourceAmendment.originalTravelDistance : 0;
        return (shiftkm < value);
    }

    close() {
        this.dialogRef.close();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.statePayrollBreakdown = state;
        this.payrollBreakdownGridData = process(this.payrollDetails, this.statePayrollBreakdown);
    }

    createFormGroup(dataItem) {
        const inputDates = this.getValidInputDates(dataItem);

        this.formGroup = new UntypedFormGroup({
        });

        this.formGroup.addControl('rosterStart', new UntypedFormControl(inputDates['rosterStart']));
        this.formGroup.addControl('rosterFinish', new UntypedFormControl(inputDates['rosterFinish']));

        if (!dataItem.isShiftStartEditable) {
            this.formGroup.get('rosterStart').disable();
        }
        if (!dataItem.isShiftEndEditable) {
            this.formGroup.get('rosterFinish').disable();
        }
        return this.formGroup;
    }

    private closeEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.formGroup = undefined;
    }

    public editHandler({ sender, rowIndex, dataItem }) {
        this.closeEditor(sender);
        this.createFormGroup(dataItem);

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.formGroup);
    }

    public cancelHandler({ sender, rowIndex }) {
        this.closeEditor(sender, rowIndex);
    }

    enableEdit(dataItem) {
        return !this.isViewMode;
    }

    public saveHandler({ sender, rowIndex, formGroup, isNew, dataItem }: SaveEvent) {

        let self = this;
        const formValues = formGroup.getRawValue();
        const formattedDates = this.getFormattedDisplayDates(formValues);
        const isRosterStartUpdated = formGroup.get('rosterStart')?.dirty;
        const isRosterFinishUpdated = formGroup.get('rosterFinish')?.dirty;

        const isInputsValid = this.validateRosterBoundaryInputs(formattedDates, rowIndex, isRosterStartUpdated, isRosterFinishUpdated, this.payrollDetails, dataItem['shiftTypeId'], 0);
        if (isInputsValid) {
            if (formValues['rosterStart'] && formValues['rosterFinish']) {
                formGroup.value['rosterStart'] = formattedDates['rosterStart'];
                formGroup.value['rosterFinish'] = formattedDates['rosterFinish'];
            }

            this.updateAdjacentShiftBoundary(formGroup.value, { rowIndex: rowIndex, dataItem: dataItem, updatedFields: { isRosterStartUpdated: isRosterStartUpdated, isRosterFininshUpdated: isRosterFinishUpdated }, clientBillingDetails: this.payrollDetails }, self.clientTypeId);

            this.assignValues(dataItem, formGroup.value);
            dataItem.billingAmount = self.calculateShiftBilling(dataItem, self.clientTypeId);
            sender.closeRow(rowIndex);
            this.refreshPayrollDetails();
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
        }
    }

    private refreshPayrollDetails() {
        _.each(this.payrollDetails, function (payrollItem) {
            payrollItem.id = 0;
        });
    }

    public assignValues(target: any, source: any): void {
        Object.assign(target, source);
    }

    onChange(data: any, dateType: number) {
        this.searchSubject.next({
            data: data,
            dateType: dateType
        });

        const formData = this.amendmentRequestformGroup.getRawValue();
        if (dateType == 1) {
            formData['actualStartDate'] = data;
        }
        else {
            formData['actualFinishDate'] = data;
        }
        formData['actualStartDate'] = new Date(formData['actualStartDate']);
        formData['actualFinishDate'] = new Date(formData['actualFinishDate']);
        this.getAlteredPayrollBreakdown(formData);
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
        const formData = this.amendmentRequestformGroup.getRawValue();
        if (dateType == 1) {
            formData['actualStartDate'] = data;
        }
        else {
            formData['actualFinishDate'] = data;
        }

        const start = moment(formData['actualStartDate']);
        const end = moment(formData['actualFinishDate']);
        const durationInMs = end.diff(start);
        const duration = moment.duration(durationInMs);
        const totalHours = Math.floor(duration.asHours());
        const minutes = duration.minutes();
        const totalDuration = totalHours.toString() + ':' + minutes.toString();

        this.amendmentRequestformGroup.get('duration').patchValue(totalDuration.toString());

        formData['actualStartDate'] = new Date(formData['actualStartDate']);
        formData['actualFinishDate'] = new Date(formData['actualFinishDate']);

        this.getAlteredPayrollBreakdown(formData);
    }

    private getAlteredPayrollBreakdown(formData: any) {

        if (formData['actualFinishDate'] < formData['actualStartDate']) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            this.clearBillingData();
        }
        else if (formData['actualStartDate'].valueOf() == formData['actualFinishDate'].valueOf()) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            this.clearBillingData();
        }
        else if (!this.checkRosterDurationValidity(formData['actualStartDate'], formData['actualFinishDate'], 48)) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShftDurationExceedErrorMsg);
            this.clearBillingData();
        }
        else {
            if (!this.isCustomBillingTemplate) {
                const startDate = moment(formData['actualStartDate']).utcOffset(0, true).format();
                const finishDate = moment(formData['actualFinishDate']).utcOffset(0, true).format();
                this.blockUIService.startBlockUILoader();
                const url = this.configs.rosterController + 'GetAlteredPriceGuideList';
                const params = {
                    clientAmendmentRequestDetails: { clientAmendmentPriceGuideDetails: null }
                    , startDate: startDate
                    , finishDate: finishDate
                    , clientTypeId: this.clientTypeId
                    , eventClients: [{ id: +1, clientBillingtemplateId: +this.resourceAmendment?.payrollTemplateId }]
                };
                this._dataService.getAllByPost<any>(url, params)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data != null) {
                            if (!data.isError) {
                                const response = data.returnObject;
                                if (!_.isEmpty(response)) {
                                    if (!_.isEmpty(response.eventValidClients)) {
                                        if (response.eventValidClients && response.eventValidClients.length > 0) {
                                            this.payrollDetails = response.eventValidClients[0].clientBillingDetails;
                                        }
                                    }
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
            } else {
                this.populateAlteredPayrollDetail(formData);             
            }
        }
    }
    populateAlteredPayrollDetail(formData: any){
        this.alteredPayRollDetails = [];
        this.payrollDetails.forEach((item, index) => {
            var tmpBrakdownItem = this.payRollDetailsItemValidation(index, item, formData);
            if (tmpBrakdownItem) {
                this.alteredPayRollDetails.push(tmpBrakdownItem);
            }
        });

    }

    payRollDetailsItemValidation(index: number, item: any, formData: any) {
        var tmpActualStartDate = moment(formData['actualStartDate']).utcOffset(0, true);
        var tmpActualFinishDate = moment(formData['actualFinishDate']).utcOffset(0, true);

        if ((index == 0 && tmpActualStartDate < moment(item['rosterStart'])) || (moment(item['rosterFinish']) > tmpActualStartDate && moment(item['rosterStart']) < tmpActualStartDate)) {
            item['rosterStart'] = tmpActualStartDate.toISOString();
        }
        if ((index == this.payrollDetails.length - 1 && tmpActualFinishDate > moment(item['rosterFinish'])) || (tmpActualFinishDate > moment(item['rosterStart']) && moment(item['rosterFinish']) > tmpActualFinishDate)) {
            item['rosterFinish'] = tmpActualFinishDate.toISOString();
        }
        if (moment(item['rosterStart']) >= tmpActualStartDate && moment(item['rosterFinish']) <= tmpActualFinishDate) {
            return item;
        }
    }

    clearBillingData() {
        this.payrollDetails = [];
        this.payrollBreakdownGridData = process(this.payrollDetails, this.statePayrollBreakdown);
    }

    sleepoverTriggerEvent(data: any) {
        let sleepoverRequests = this.amendmentRequestformGroup.get('resourceRequestedSleepoverForClients') as UntypedFormArray;

        let activeSleepovers = _.filter(
            sleepoverRequests.getRawValue(), function (sleepoverRequest) {
                return sleepoverRequest.isActualSleepoverActive == true;
            }, this);

        const formData = this.amendmentRequestformGroup.getRawValue();

        if (activeSleepovers && activeSleepovers.length > 0) {
            this.payrollBreakdownTemplateId = RosterBillablesTemplate.PayrollWithSleepover;
        }
        else {
            this.payrollBreakdownTemplateId = RosterBillablesTemplate.PayrollWithoutSleepover;
        }
        //adjust payroll breakdown
        this.getAlteredPayrollBreakdown(formData);
    }

    public getEventScheduleClientByShiftId(): Observable<any> {
        const resultSubject = new Subject<any>();

        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetEventScheduleClientByShiftId';
        const params = { id: this.amendmentRequestDetails.eventScheduleId };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.eventScheduleClientDetails = response;
                            resultSubject.next(response);
                        }
                    } else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            }, error => {
                console.log('error');
                this.notificationService.error(null);
            });

        return resultSubject.asObservable();
    }

    public numberOnly(event) {
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode != 46) {
            return false;
        }
        return true;
    }

    public ngOnDestroy(): void {
        this.dateChangeSubscription?.unsubscribe();
    }
}