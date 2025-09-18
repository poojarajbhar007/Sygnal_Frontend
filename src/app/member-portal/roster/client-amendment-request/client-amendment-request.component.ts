import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from "@angular/core";
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from "@angular/forms";
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from "@angular/router";
import { DataStateChangeEvent, GridComponent, GridDataResult, PagerSettings, SaveEvent } from "@progress/kendo-angular-grid";
import { process, State } from "@progress/kendo-data-query";
import * as _lodash from 'lodash';
import moment from 'moment';
import { NgxPermissionsService } from "ngx-permissions";
import { debounceTime, distinctUntilChanged, finalize } from "rxjs/operators";
import * as _ from 'underscore';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { ClientTypes, Constants, EventScheduleShiftTypes, ClientAmendmentStatus } from "../../../../shared/constants/constant";
import { UnitTypes, ShiftTypes, EventScheduleStatus, BillableShiftTypeCodes, ClientTypes as AllClientTypes } from "../roster-view/base-components/scheduler/constants";
import { PermissionList } from "../../../../shared/models/PermissionList.model";
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { DataService } from "../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../shared/services/global/pagination-config.service";
import { UILoaderService } from "../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../shared/utilities/configuration";
import { DebtorAddDialogComponent } from "../components/debtor-add-dialog/debtor-add-dialog.component";
import { LineItemAddDialogComponent } from '../components/line-item-add-dialog/line-item-add-dialog.component';
import { AgedCarePricingData, ICarePricingData, NDISPricingData, PrivatePricingData, TravelPricingData } from "../components/models/pricing-item-details.model";
import { EventScheduleAmendmentStatus, DefaultClientBillingSleepoverTemplates, DefaultClientBillingTemplates } from "../roster-view/base-components/scheduler/constants";
import { ShiftSplitDialogComponent } from '../roster-view/base-components/scheduler/shift-split-dialog/shift-split-dialog.component';
import { RosterUtilityExtension } from '../roster-view/roster-utility-extension';
import { Subject, Subscription } from "rxjs";
import { RegX } from "src/shared/utilities/regex.common";

@Component({
    selector: 'client-amendment-request',
    templateUrl: './client-amendment-request.component.html',
    styleUrls: ['./client-amendment-request.component.scss']
})

export class ClientAmendmentRequestComponent extends RosterUtilityExtension implements OnInit, OnDestroy {

    public amendmentRequestformGroup: UntypedFormGroup;
    public languageFile: any;
    public isViewMode: boolean = true;
    public isApproved: boolean = false;
    public amendmentRequestDetails: any;
    public amendmentRequestId: number;
    public eventScheduleClientId: number;
    public clientPriceGuideDetails: any[] = [];
    public gridData: GridDataResult;
    public travelLineItem: any[] = [];
    public state: State;
    public paginationConfig: PagerSettings;
    public formGroup: UntypedFormGroup;
    public offset = new Date().getTimezoneOffset();
    public isShiftApprovalAllowed: boolean;
    private stateName: string;
    private suburbName: string;
    public billingTemplates: any[];
    public clientBillingTemplates: any[];
    public sleepoverRequestedbyResources: any[];
    public travelDetails: any[];
    public isBillingBreakdownValid: boolean = true;
    private editedRowIndex: number;
    public shiftTypes = ShiftTypes;
    public clientTypeId: number;
    public clientTypes = ClientTypes;
    public eventScheduleStatus = EventScheduleStatus;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public isResetRequired = false;
    public units = UnitTypes;
    public clientBillingContacts = [];
    public totalTravelDistance: number;
    public selectedDebtor: any;
    public readonly searchSubject = new Subject<any | undefined>();
    public dateChangeSubscription: Subscription;
    public esClientStatusId: number;
    public isCustomBillingTemplate: boolean = false;
    public billableShiftTypeCodes = BillableShiftTypeCodes;
    public defaultBillingTemplate = {
        name: '----- Select Billing Template -----',
        value: null,
        isCustom: false
    };
    public defaultBillingContact = {
        name: '----- Select Billing Contact -----',
        id: null
    };
    public isAmended = false;
    public clientAmendmentStatus = ClientAmendmentStatus;
    clientApprovedOrCancelledDateTime: any;
    kMNotAllowedshowWarning: boolean = false;
    isDeletedTemplate: boolean = false;
    isPastShift: boolean = false;
    isPriceLineItemAdded: boolean = false;
    //used for client adjustment purposes
    @Input() shiftCancellationDetails: any;
    @Input() adjustmentRequestId: number;
    @Input() adjustmentEventScheduleClientId: number;
    @Input() adjustmentClientTypeId: number;
    @Input() shiftAdjustmentId: number;
    @Input() isAdjustment: boolean = true;
    @Input() isContainerized: boolean;
    @Input() isOverrideViewMode: boolean;
    @Input() clientAmendment: any;
    @Input() filteredClientBillingTemplates: any[];
    @Input() index: number;
    @Input() eventScheduleStatusId: number;
    @Output() onAdd = new EventEmitter<any>();
    @Output() onApprove = new EventEmitter<boolean>();
    @ViewChild(GridComponent) shiftGrid!: GridComponent;
    dialogRef: any;
    @Input() localAmendedFinishDate: any;
    @Input() localAmendedStartDate: any;
    @Input() amendedStartDate: any;
    @Input() amendedEndDate: any;
    @Input() clients: any;
    @Input() eventScheduleStart: any;
    @Input() eventScheduleEnd: any;
    @Input() actualTravelDistance: any;
    @Input() isAllowCompleteApproval: boolean = false;
    @Input() isSaved: any;
    @Input() isBillableShift: boolean = false;
    @Input() billableShiftTypeId: Number;


    constructor(private route: ActivatedRoute, private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private paginationService: PaginationConfigService,
        private _dataService: DataService, private notificationService: NotificationHandlerService,
        private fb: UntypedFormBuilder, private dialogComponent: MatDialog, private permissionsService: NgxPermissionsService
    ) {
        super()
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.languageFile = configs.languageFileObject;
    }

    public ngOnInit(): void {
        this.clientTypeId = this.clientAmendment?.clientTypeId;
        this.amendmentRequestformGroup = new UntypedFormGroup({});
        this.initializeForm();
        this.getReferenceData();

        this.isShiftApprovalAllowed = this.permissionsService.getPermission(PermissionList.ShiftApproval) ? true : false;
        this.isViewMode = !this.clientAmendment?.isAllowAmendment || this.eventScheduleStatusId === 49;
        this.changeFormStatus();

        this.esClientStatusId = this.clientAmendment?.clientStatusId;

        this.retrieveClientContacts();
        this.setupDebouncedValidation();

        if (this.shiftCancellationDetails.cancelledBy && this.shiftCancellationDetails.cancelledDate) {
            this.amendmentRequestformGroup.disable();
        }

        if ((this.amendedStartDate.length === 1 || this.amendedEndDate.length === 1) && this.clientAmendment.isAllowSave && this.clientAmendment.isAllowAmendment && this.clients.length === 1) {
            if (moment(new Date(this.eventScheduleStart)).format() != moment(new Date(this.amendedStartDate)).format() || moment(this.eventScheduleEnd).format() != moment(new Date(this.amendedEndDate)).format()) {
                if (moment(new Date(this.localAmendedStartDate)).format() == moment(new Date(this.eventScheduleStart)).format() && moment(this.localAmendedFinishDate).format() == moment(new Date(this.eventScheduleEnd)).format()) {
                    this.isAmended = true;
                    if (this.amendedStartDate)
                        this.clientAmendment.localAmendedStartDate = new Date(this.amendedStartDate);
                    if (this.amendedEndDate)
                        this.clientAmendment.localAmendedFinishDate = new Date(this.amendedEndDate);
                    const formData = this.amendmentRequestformGroup.getRawValue();
                    formData['localAmendedStartDate'] = new Date(this.amendedStartDate);
                    formData['localAmendedFinishDate'] = new Date(this.amendedEndDate);
                    this.getAlteredPriceGuideList(formData);
                    this.amendmentRequestformGroup.patchValue({
                        localAmendedStartDate: moment.utc(new Date(this.clientAmendment?.localAmendedStartDate).toISOString()).toDate(),
                        localAmendedFinishDate: moment.utc(new Date(this.clientAmendment?.localAmendedFinishDate).toISOString()).toDate(),
                    });
                }
            }
        }
        else if ((this.amendedStartDate.length > 1 || this.amendedEndDate.length > 1 || this.clients.length > 1) && (this.index === 0 && !this.isSaved) && this.clientAmendment.clientStatusId != 21 && this.clientAmendment.clientStatusId != 53) {
            var isAmended = false;
            this.amendedEndDate.forEach(element => {
                if (moment(new Date(element)).format() != moment(new Date(this.eventScheduleEnd)).format()) {
                    isAmended = true;
                }
            });
            this.amendedStartDate.forEach(element => {
                if (moment(new Date(element)).format() != moment(new Date(this.eventScheduleStart)).format()) {
                    isAmended = true;
                }
            });
            var IsTravelDistanceAmended = false;
            this.actualTravelDistance.forEach(element => {
                if (element > 0) {
                    IsTravelDistanceAmended = true;
                }
            });
            if (isAmended || IsTravelDistanceAmended) {
                const modelObject = {
                    title: "Reminder",
                    message: this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.ReminderForAmendment,
                    buttonOne: "Okay"
                }
                this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "350px", panelClass: "client-amendment-reminder" });
            }
        }

        var stillUtc = moment.utc(this.clientAmendment.clientApprovedOrCancelledDateTime).toDate();
        this.clientApprovedOrCancelledDateTime = moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
    }

    // New Implementation Starts
    initializeForm() {
        this.amendmentRequestformGroup = this.fb.group({
            localAmendedStartDate: new UntypedFormControl('', Validators.required),
            localAmendedFinishDate: new UntypedFormControl('', Validators.required),
            amendmentComment: new UntypedFormControl(''),
            clientBillingtemplateId: new UntypedFormControl('', Validators.required),
            clientTypeId: this.clientTypeId,
            stateName: new UntypedFormControl(''),
            suburbName: new UntypedFormControl(''),
            subsidiaryId: new UntypedFormControl(''),
            debtor: new UntypedFormControl('', Validators.required),
            travelDistance: new UntypedFormControl('')
        });
    }

    public numberOnly(event) {
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode != 46) {
            return false;
        }
        return true;
    }

    setClientAmendmentDetails() {
        if (this.clientTypeId === this.clientTypes.ndis) {
            this.clientPriceGuideDetails = this.clientAmendment?.clientAmendmentPriceGuideDetails ?
                this.clientAmendment?.clientAmendmentPriceGuideDetails : [];
        }
        else if (this.clientTypeId === this.clientTypes.cdc) {
            this.clientPriceGuideDetails = this.clientAmendment?.clientAmendmentAgedCarePriceGuideDetails ?
                this.clientAmendment.clientAmendmentAgedCarePriceGuideDetails : [];
        }
        else if (this.clientTypeId === this.clientTypes.icare) {
            this.clientPriceGuideDetails = this.clientAmendment?.clientAmendmentICarePriceGuideDetails ?
                this.clientAmendment.clientAmendmentICarePriceGuideDetails : [];
        }
        else if (this.clientTypeId === this.clientTypes.private) {
            this.clientPriceGuideDetails = this.clientAmendment?.clientAmendmentPrivatePriceGuideDetails ?
                this.clientAmendment.clientAmendmentPrivatePriceGuideDetails : [];
        }
        if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation|| this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
            let travelItem = this.clientPriceGuideDetails.filter(val => val.shiftTypeId == this.shiftTypes.travel);
            if (travelItem && travelItem.length > 0) {
                this.travelLineItem.push(travelItem[0]);
                this.amendmentRequestformGroup.get('travelDistance').setValue(travelItem[0].travelDistance);

            }
            this.clientPriceGuideDetails = this.clientPriceGuideDetails.filter(val => val.shiftTypeId !== this.shiftTypes.travel);
        }

        this.gridData = process(this.clientPriceGuideDetails, this.state);
        this.isResetRequired = this.clientAmendment?.isErrorneous;
        this.eventScheduleClientId = this.clientAmendment?.eventScheduleClientId;
        this.amendmentRequestId = this.clientAmendment?.id;
        this.stateName = this.clientAmendment?.stateName;
        this.suburbName = this.clientAmendment?.suburbName;
        let tmpShiftEndDate = moment.utc(new Date(this.clientAmendment?.localAmendedStartDate).toISOString()).toDate();
        let currentDate = moment();
        this.isPastShift = currentDate.isAfter(tmpShiftEndDate);
        if (this.clientAmendment?.clientBillingtemplateId && this.clientBillingTemplates?.length > 0) {
            let data = this.billingTemplates.find(val => Number(val.value) === Number(this.clientAmendment?.clientBillingtemplateId));
            this.isCustomBillingTemplate = (data && data.order == 1);
            this.isDeletedTemplate = (data && data.groupCode == 0);
            if (!this.isDeletedTemplate || (this.isDeletedTemplate && this.isPastShift && (this.isAllowCompleteApproval || this.eventScheduleStatusId == this.eventScheduleStatus?.approved || this.eventScheduleStatusId == this.eventScheduleStatus.cancelled))) {
                if (data) {
                    this.defaultBillingTemplate.name = data.name;
                    this.defaultBillingTemplate.value = data.value;
                    this.defaultBillingTemplate.isCustom = this.isCustomBillingTemplate;
                    this.clientBillingTemplates = this.clientBillingTemplates.filter(val => val.value !== this.defaultBillingTemplate.value);
                }
            } else {
                this.amendmentRequestformGroup.get('clientBillingtemplateId').setValue(null);
                this.clientAmendment.clientBillingtemplateId = null;
                this.clearBillingData();
            }
            this.clientBillingTemplates = this.clientBillingTemplates.sort((a, b) => Number(a.value) - (Number(b.value)));
        }

        this.amendmentRequestformGroup.patchValue({
            localAmendedStartDate: moment.utc(new Date(this.clientAmendment?.localAmendedStartDate).toISOString()).toDate(),
            localAmendedFinishDate: moment.utc(new Date(this.clientAmendment?.localAmendedFinishDate).toISOString()).toDate(),
            stateName: this.clientAmendment?.stateName && this.clientAmendment?.stateName != "" ? this.clientAmendment.stateName : null,
            suburbName: this.clientAmendment?.suburbName && this.clientAmendment?.suburbName != "" ? this.clientAmendment.suburbName : null,
            amendmentComment: this.clientAmendment?.amendmentComment && this.clientAmendment?.amendmentComment != "" ? this.clientAmendment.amendmentComment : null,
            clientBillingtemplateId: this.clientAmendment?.clientBillingtemplateId ? this.clientAmendment.clientBillingtemplateId : null,
            clientTypeId: this.clientAmendment?.clientTypeId ? this.clientAmendment.clientTypeId : null,
            subsidiaryId: this.clientAmendment?.subsidiaryId ? this.clientAmendment.subsidiaryId : null,
            debtor: this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.KM && this.travelLineItem.length > 0 ? this.travelLineItem[0].debtorId : this.clientPriceGuideDetails && this.clientPriceGuideDetails.length > 0 ? this.clientPriceGuideDetails[0]?.debtorId : null,
            approvedKM: this.clientAmendment?.totalTravelDistance ? this.clientAmendment.totalTravelDistance : null,
        });
        this.amendmentRequestDetails = this.formatAmendmentRequestData(this.clientAmendment);
        if (this.clientPriceGuideDetails[0]?.splitShiftDetails?.length > 0) {
            this.shiftGrid?.expandRow(0);
        }
        this.updateGridTravelDistance();
    }

    public updateGridTravelDistance(): void {
        this.isPriceLineItemAdded = false;
        const data = this.gridData.data;
        if (this.clients.length === 1 && this.actualTravelDistanceHasValue()) {
            this.kMNotAllowedshowWarning = true;
            const totalTravelDistance = this.actualTravelDistance.reduce((sum, distance) => sum + distance, 0);
            this.iterateGridData(data, totalTravelDistance);
        } else {
            this.iterateGridData(data, 0);
        }
    }

    private iterateGridData(data: any, totalTravelDistance: number) {
        for (const dataItem of data) {
            if (this.updateTravelDistanceForItem(dataItem, totalTravelDistance)) {
                this.kMNotAllowedshowWarning = false;
                break;
            }
        }
    }

    public actualTravelDistanceHasValue(): boolean {
        return this.actualTravelDistance.length > 0 && this.actualTravelDistance.some(el => el !== null);
    }

    private updateTravelDistanceForItem(dataItem: any, totalTravelDistance: number): boolean {
        if (dataItem.splitShiftDetails && dataItem.splitShiftDetails.length > 0) {
            for (const splitDetail of dataItem.splitShiftDetails) {
                if (splitDetail.itemNumber || splitDetail.lineItemId) {
                    this.isPriceLineItemAdded = true;
                }
                if ((splitDetail.isAddTravel || splitDetail.travelDistance) && totalTravelDistance > 0) {
                    if (Number(splitDetail.travelDistance) == 0 && this.clientAmendment.approvedTravelDistance !== 0) {
                        splitDetail.travelDistance = totalTravelDistance;
                    }
                    return true;
                }
            }
        } else {
            if (dataItem.itemNumber || dataItem.lineItemId) {
                this.isPriceLineItemAdded = true;
            }
            if ((dataItem.isAddTravel || dataItem.travelDistance) && totalTravelDistance > 0) {
                if (Number(dataItem.travelDistance) == 0 && this.clientAmendment.approvedTravelDistance !== 0) {
                    dataItem.travelDistance = totalTravelDistance;
                }
                return true;
            }
        }
        return false;
    }

    retrieveClientContacts() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.rosterController + 'GetDebtorsByClientId';
        const params = { clientId: this.clientAmendment.clientId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if (this.esClientStatusId === ClientAmendmentStatus.Pending) {
                            this.clientBillingContacts = data.returnObject?.filter(x => x.isActive);
                            data.returnObject?.filter(x => x.isActive);
                            const debtorId = this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.KM && this.travelLineItem.length > 0 ? this.travelLineItem[0].debtorId : this.clientPriceGuideDetails[0]?.debtorId ?
                                this.clientPriceGuideDetails[0]?.debtorId : (this.clientPriceGuideDetails[0]?.splitShiftDetails.length > 0 ?
                                    this.clientPriceGuideDetails[0]?.splitShiftDetails[0].debtorId : null);
                            this.amendmentRequestformGroup.get('debtor').setValue(debtorId);
                            this.selectedDebtor = this.clientBillingContacts.find(val => val.id === debtorId);
                        }
                        else {
                            this.clientBillingContacts = data.returnObject;
                            data.returnObject?.filter(x => !x.isActive).map(x => x.name = x.name + " (" + "Inactive" + ")");
                            const debtorId = this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.KM && this.travelLineItem.length > 0 ? this.travelLineItem[0].debtorId : this.clientPriceGuideDetails[0]?.debtorId ?
                                this.clientPriceGuideDetails[0]?.debtorId : (this.clientPriceGuideDetails[0]?.splitShiftDetails.length > 0 ?
                                    this.clientPriceGuideDetails[0]?.splitShiftDetails[0].debtorId : null);
                            this.amendmentRequestformGroup.get('debtor').setValue(debtorId);
                            this.selectedDebtor = this.clientBillingContacts.find(val => val.id === debtorId);
                        }
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    retrieveTravelDetails() {
        if (!this.travelDetails) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configs.rosterController + this.configs.shiftAllocatedResourceAmendmentTravelDetailsByClient;
            const params = { eventScheduleClientId: this.eventScheduleClientId };
            this._dataService.getAllByGet<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.travelDetails = data.returnObject;
                            this.totalTravel(this.travelDetails);
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
    }

    totalTravel(data) {
        let totalTravel = 0;
        for (let j = 0; j < data.length; j++) {
            if (data[j].travelKm && Number(data[j].travelKm) > 0) {
                totalTravel += data[j].travelKm;
            }
        }
        this.totalTravelDistance = totalTravel;
    }

    selectBillingTemplate(value) {
        this.clientAmendment.clientBillingtemplateId = value;
        let tmpBillingTemplate = _.where(this.clientBillingTemplates, {
            value: this.clientAmendment.clientBillingtemplateId.toString(),
        });
        this.isCustomBillingTemplate = (this.defaultBillingTemplate && this.defaultBillingTemplate.value && this.defaultBillingTemplate.value.toString() == this.clientAmendment.clientBillingtemplateId.toString() && this.defaultBillingTemplate.isCustom) || (tmpBillingTemplate && tmpBillingTemplate.length > 0 && tmpBillingTemplate[0].order == 1);
        let formData = this.amendmentRequestformGroup.getRawValue();
        this.getAlteredPriceGuideList(formData);
    }

    changeDebtor(value) {
        const selectedDebtor = this.clientBillingContacts.find(el => el.id === value);
        this.selectedDebtor = selectedDebtor;
        if (selectedDebtor) {
            this.clientPriceGuideDetails.forEach(el => {
                el.debtor = selectedDebtor.name;
                el.debtorId = selectedDebtor.id;
                el.agreementPaymentMethodId = selectedDebtor.debtorTypeId;
                el.agreementPaymentMethod = selectedDebtor.debtorTypeName;

                if (el.splitShiftDetails) {
                    el.splitShiftDetails.forEach(val => {
                        val.debtor = selectedDebtor.name;
                        val.debtorId = selectedDebtor.id;
                        val.agreementPaymentMethodId = selectedDebtor.debtorTypeId;
                        val.agreementPaymentMethod = selectedDebtor.debtorTypeName;
                    });
                }
            });
            if(this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation|| this.billableShiftTypeId === this.billableShiftTypeCodes.Service)){
                this.travelLineItem[0].debtorId = selectedDebtor.id;
                this.travelLineItem[0].agreementPaymentMethodId = selectedDebtor.debtorTypeId;
            }
        }
    }

    public getScheduleDuration() {
        let start = this.amendmentRequestformGroup.controls.localAmendedStartDate.value;
        let end = this.amendmentRequestformGroup.controls.localAmendedFinishDate.value;
        if (start && end) {
            let now = moment(start);
            let end1 = moment(end);
            let duration = moment.duration(end1.diff(now));
            let formattedDuration = (duration.asMilliseconds() / 3600000).toFixed(2);
            return formattedDuration + 'H';
        }
        else
            return '';
    }

    // New Implementation Ends

    getBillingTitle(): string {
        let title = '';
        switch (this.clientTypeId) {
            case ClientTypes.ndis:
                title = this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.NDISPriceGuideSubTitle;
                break;
            case ClientTypes.cdc:
                title = this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.AgedCare.AgedCarePriceGuideSubTitle;
                break;
            case ClientTypes.icare:
                title = this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.ICare.ICarePriceGuideSubTitle;
                break;
            case ClientTypes.private:
                title = this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.Private.PrivatePriceGuideSubTitle;
                break;
        }
        return title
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
        const formData = this.amendmentRequestformGroup.getRawValue();
        if (dateType == 1) {
            formData['localAmendedStartDate'] = data;
        } else {
            formData['localAmendedFinishDate'] = data;
        }
        formData['localAmendedStartDate'] = new Date(formData['localAmendedStartDate']);
        formData['localAmendedFinishDate'] = new Date(formData['localAmendedFinishDate']);
        this.validateSleepoverShift(new Date(formData['localAmendedStartDate']), new Date(formData['localAmendedFinishDate']));
        this.getAlteredPriceGuideList(formData);
    }

    validateSleepoverShift(start, end) {
        const startDate = moment(start);
        const endDate = moment(end);

        const comparisonDateTime = moment(startDate).set({ hour: 22, minute: 0, second: 0, millisecond: 0 });
        const isEndAfterTenPM = endDate.isAfter(comparisonDateTime);
        let defaultBillingTemp = (DefaultClientBillingTemplates[this.clientAmendment?.clientTypeId]).toString();
        if (isEndAfterTenPM) {
            defaultBillingTemp = DefaultClientBillingSleepoverTemplates[this.clientAmendment?.clientTypeId];
        }
        this.amendmentRequestformGroup.controls.clientBillingtemplateId.setValue(defaultBillingTemp);
        this.selectBillingTemplate(defaultBillingTemp);
    }

    clearBillingData() {
        this.clientPriceGuideDetails = [];
        this.gridData = process(this.clientPriceGuideDetails, this.state);
    }

    private getAlteredPriceGuideList(formData: any) {
        formData['clientAmendmentPriceGuideDetails'] = this.clientPriceGuideDetails;
        if (formData['localAmendedFinishDate'] < formData['localAmendedStartDate']) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            this.clearBillingData();
        }
        else if (formData['localAmendedStartDate'].valueOf() == formData['localAmendedFinishDate'].valueOf()) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            this.clearBillingData();
        }
        else if (!this.checkRosterDurationValidity(formData['localAmendedStartDate'], formData['localAmendedFinishDate'], 48)) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShftDurationExceedErrorMsg);
            this.clearBillingData();
        }
        else {
            const startDate = moment(formData['localAmendedStartDate']).utcOffset(0, true).format();//adjustDateTimeForTimeOffset(new Date(formData['amendedStartDate']), currentUtcOffset);
            const finishDate = moment(formData['localAmendedFinishDate']).utcOffset(0, true).format(); //adjustDateTimeForTimeOffset(new Date(formData['amendedFinishDate']), currentUtcOffset);
            this.blockUIService.startBlockUILoader();
            const url = this.configs.rosterController + 'GetAlteredPriceGuideList';
            const params = {
                clientAmendmentRequestDetails: { clientAmendmentPriceGuideDetails: null }
                , startDate: startDate
                , finishDate: finishDate
                , clientTypeId: this.clientTypeId
                , stateName: this.stateName
                , suburbName: this.suburbName
                , eventClients: [{ id: +this.eventScheduleClientId, clientBillingtemplateId: +formData['clientBillingtemplateId'], userId: this.amendmentRequestDetails.clientId }] //this.amendmentRequestDetails.clientId
                , subsidiaryId: this.amendmentRequestDetails.subsidiaryId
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
                                        this.isResetRequired = false;
                                        this.clientPriceGuideDetails = response.eventValidClients[0].clientBillingDetails;
                                        this.gridData = process(this.clientPriceGuideDetails, this.state);
                                        this.amendmentRequestformGroup.controls.debtor.setValue(null);
                                        this.selectedDebtor = null;
                                        this.updateGridTravelDistance();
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
        }
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.clientPriceGuideDetails, this.state);
    }

    formatAmendmentRequestData(data) {
        data.amendedStartDate = moment.utc(new Date(data.localAmendedStartDate).toISOString()).toDate();
        data.amendedFinishDate = moment.utc(new Date(data.localAmendedFinishDate).toISOString()).toDate();
        data['actualEventScheduleStart'] = moment.utc(new Date(data.amendedStartDate).toISOString()).toDate();
        data['actualEventScheduleEnd'] = moment.utc(new Date(data.amendedFinishDate).toISOString()).toDate();
        data.localAmendedStartDate = moment.utc(new Date(data.localAmendedStartDate).toISOString()).toDate();
        data.localAmendedFinishDate = moment.utc(new Date(data.localAmendedFinishDate).toISOString()).toDate();
        this.isResetRequired = data.isErrorneous;
        return data;
    }

    bindInitialData(data: any) {
        data['amendedStartDate'] = moment.utc(data.amendedStartDate).toDate();
        data['amendedFinishDate'] = moment.utc(data.amendedFinishDate).toDate();
        data['actualEventScheduleStart'] = moment.utc(new Date(data.amendedStartDate).toISOString()).toDate();
        data['actualEventScheduleEnd'] = moment.utc(new Date(data.amendedFinishDate).toISOString()).toDate();
        data['clientBillingtemplateId'] = data['clientBillingtemplateId'] + '';
        data['stateName'] = this.stateName;
        data['suburbName'] = this.suburbName;
        this.amendmentRequestformGroup.patchValue(data);

        if ((data.statusId == 19 || data.statusId == 21) && (!this.isAdjustment || (this.isAdjustment && this.shiftAdjustmentId != 0))) {
            this.isApproved = true;
        }
    }

    onBillingTemplateChange(data: any) {
        let formData = this.amendmentRequestformGroup.getRawValue();
        this.getAlteredPriceGuideList(formData);
    }

    getReferenceData() {
        const referenceData = this.clientAmendment?.referenceData;
        this.billingTemplates = _.where(referenceData, { typeId: ReferenceDataTypes.EVENTSCHEDULE_CLIENT_BILLING_TEMPLATES }) as IReferenceData[];
        this.clientBillingTemplates = _.where(this.billingTemplates, { filterId: this.clientAmendment.clientTypeId, groupCode: 1 });// as Partial<IReferenceData>);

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
        this.setClientAmendmentDetails();
    }

    bindSaveData(isApproved: boolean, saveData: any) {
        this.clientPriceGuideDetails.map(val => {
            if (val?.splitShiftDetails?.length > 0) {
                this.calculateBillingAmountOfSplits(val);
                if (this.isCustomBillingTemplate && val.parentShiftId == null) {
                    val.shiftTypeId = null;
                }
            }
            if (this.isCustomBillingTemplate && val.shiftTypeId == 0) {
                val.shiftTypeId = null;
            }
        });
        if (this.isBillableShift) {
            if (!(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation|| this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
                if (this.billableShiftTypeId == BillableShiftTypeCodes.KM) {
                    this.clientPriceGuideDetails = [];
                }
                this.travelLineItem[0]["travelDistance"] = Number(this.amendmentRequestformGroup?.get('travelDistance')?.value);
                this.travelLineItem[0]["billingAmount"] = this.travelLineItem[0].baseRate * this.amendmentRequestformGroup?.get('travelDistance')?.value;
                this.clientPriceGuideDetails.push(this.travelLineItem[0]);
            }
        }
        let saveObj = {};
        if (this.clientTypes.ndis === this.clientTypeId) {
            saveData['clientAmendmentPriceGuideDetails'] = this.clientPriceGuideDetails;
        }
        else if (this.clientTypes.cdc === this.clientTypeId) {
            saveData['clientAmendmentAgedCarePriceGuideDetails'] = this.clientPriceGuideDetails;
        }
        else if (this.clientTypeId === this.clientTypes.icare) {
            saveData['clientAmendmentICarePriceGuideDetails'] = this.clientPriceGuideDetails;
        }
        else if (this.clientTypeId === this.clientTypes.private) {
            saveData['clientAmendmentPrivatePriceGuideDetails'] = this.clientPriceGuideDetails;
        }
        saveData['id'] = this.amendmentRequestId;
        saveObj['isApproved'] = isApproved;
        saveData['statusId'] = isApproved ? EventScheduleAmendmentStatus.clientAmendmentApprove : EventScheduleAmendmentStatus.clientAmendmentPending;
        saveData['clientBillingtemplateId'] = this.isBillableShift && this.billableShiftTypeId == this.billableShiftTypeCodes.KM ? null : this.clientAmendment.clientBillingtemplateId;

        saveData['localAmendedStartDate'] = moment(saveData['localAmendedStartDate']).utcOffset(0, true).format();
        saveData['localAmendedFinishDate'] = moment(saveData['localAmendedFinishDate']).utcOffset(0, true).format();

        saveObj['clientAmendmentRequestDetails'] = saveData;
        saveObj['eventScheduleClientId'] = this.eventScheduleClientId;
        saveObj['clientTypeId'] = this.clientTypeId;

        let bulkDataSaveObj = {};
        bulkDataSaveObj['eventScheduleClientAmendmentSaveDetails'] = [saveObj];
        bulkDataSaveObj['clientTypeId'] = this.clientTypeId;
        bulkDataSaveObj['subsidiaryId'] = this.clientAmendment?.subsidiaryId;
        bulkDataSaveObj['isClientAdjustment'] = false;
        bulkDataSaveObj['isCustomBillingTemplate'] = this.isCustomBillingTemplate;
        return bulkDataSaveObj;
    }

    checkIfPriceGuideIsValid(isApproved: boolean): boolean {
        if (isApproved) {
            let travelLineItemAssigned: boolean = false;
            if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation|| this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
                const unassignedTravelLineItem = _.filter(this.travelLineItem, function (billingItem) {
                    return !(billingItem.lineItemId > 0)
                });
                travelLineItemAssigned = !(unassignedTravelLineItem && unassignedTravelLineItem.length > 0) && this.amendmentRequestformGroup?.get('travelDistance').valid
                if (this.billableShiftTypeId == this.billableShiftTypeCodes.KM) {
                    return travelLineItemAssigned;
                }else if(!travelLineItemAssigned){
                    return false;
                }
            }
            const unassignedLineItems = _.filter(this.clientPriceGuideDetails, function (billingItem) {
                //check split items
                if (billingItem.splitShiftDetails && billingItem.splitShiftDetails.length > 0) {
                    const unassignedSplits = _.filter(billingItem.splitShiftDetails, function (splitShift) {
                        return !(splitShift.lineItemId > 0);
                    });

                    if (unassignedSplits && unassignedSplits.length > 0) {
                        return unassignedSplits;
                    }
                }
                else {
                    return !(billingItem.lineItemId > 0);
                }
            });
            return !(unassignedLineItems && unassignedLineItems.length > 0)
        }
        return true;
    }

    checkDebtorAssigned(isApproved: boolean): boolean {
        if (isApproved) {
            const unassignedLineItems = _.filter(this.clientPriceGuideDetails, function (billingItem) {
                //check split items
                if (billingItem.splitShiftDetails && billingItem.splitShiftDetails.length > 0) {
                    const unassignedSplits = _.filter(billingItem.splitShiftDetails, function (splitShift) {
                        return !(splitShift.debtorId > 0);
                    });

                    if (unassignedSplits && unassignedSplits.length > 0) {
                        return unassignedSplits;
                    }
                }
                else {
                    return !(billingItem.debtorId > 0);
                }
            });

            if (unassignedLineItems && unassignedLineItems.length > 0) {
                return false;
            }
            return true;
        }
        return true;
    }

    getUserConfirmation(isApproved: boolean) {
        if (!this.isResetRequired) {
            const modelObject = {
                message: this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.UserConfirmationMsg,
                buttonOne: "Yes",
                buttonTwo: "No"
            }
            const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "350px", panelClass: "hcc-cd" });
            dialogRef.afterClosed().toPromise().then((res) => {
                if (res) {
                    const saveData = this.amendmentRequestformGroup.getRawValue();
                    this.validateClientAmendmentDetails(isApproved);
                }
            });
        }
        else { this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.ErrorMessages.PublicHoliday); }
    }

    validateClientAmendmentDetails(isApproved: boolean) {
        this.amendmentRequestformGroup.markAllAsTouched();
        if (!this.isResetRequired) {
            this.isBillingBreakdownValid = true;
            const isPriceGuideValid = this.checkIfPriceGuideIsValid(isApproved);
            const saveData = this.amendmentRequestformGroup.getRawValue();
            if (!isPriceGuideValid) {
                if (this.amendmentRequestformGroup?.get('travelDistance').invalid) {
                    this.amendmentRequestformGroup.get("travelDistance").updateValueAndValidity();
                    if (this.amendmentRequestformGroup.get('travelDistance')?.errors?.required) {
                        this.notificationService.error(this.languageFile.Shared.CommonErrorMessage.FillAllHeader);
                    } else if (this.amendmentRequestformGroup.get('travelDistance')?.errors?.min) {
                        this.notificationService.error(this.languageFile.Shared.CommonErrorMessage.MinValueGreaterThanZero);
                    } else if (this.amendmentRequestformGroup.get('travelDistance')?.errors?.max) {
                        this.notificationService.error(this.languageFile.Shared.CommonErrorMessage.MaxValue1000);
                    }
                }else{
                   this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.UnassignedLineItemErrorMsg);
                }
            } else if (!this.checkDebtorAssigned(isApproved)) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.DebtorUnassignedLineItemErrorMsg);
            } else if (isApproved && !this.checkTravelAddedValidaty()) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.TravelAddedLineItemErrorMsg);
            } else if (!this.checkRosterDurationValidity(saveData['amendedStartDate'], saveData['amendedFinishDate'], 48)) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShftDurationExceedErrorMsg);
            } else {
                if (this.amendmentRequestformGroup.valid) {
                    if (saveData['localAmendedFinishDate'] < saveData['localAmendedStartDate']) {
                        this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
                    } else {
                        this.saveAmendmentRequestReviewedDetails(isApproved, saveData);
                    }
                }
            }
        }
        else { this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ClientAmendmentRequest.ErrorMessages.PublicHoliday); }
    }

    saveAmendmentRequestReviewedDetails(isApproved: boolean, saveData: any) {
        const payload = this.bindSaveData(isApproved, saveData);
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "SaveClientAmendmentDetails";
        this._dataService.add<any>(url, payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (response) {
                            if (!(this.amendmentRequestId > 0)) {
                                this.amendmentRequestId = response[0]?.clientAmendmentRequestDetails.id;
                            }

                            this.amendmentRequestDetails.isErrorneous = false;

                            if (isApproved) {
                                this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ApproveMessage, title: "" });
                                this.isViewMode = true;
                                this.isApproved = true;
                                this.changeFormStatus();
                            }
                            else {
                                this.notificationService.sucess();
                            }
                            this.onApprove.emit(true);
                        }
                    }
                    else {
                        this.isBillingBreakdownValid = data.returnObject?.isClientBillingBreakdownValid;
                        this.notificationService.error(data.messages[0]?.description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    checkTravelAddedValidaty(): boolean {
        let returnValue = true;
        if (this.amendmentRequestDetails?.totalTravelDistance > 0) {
            returnValue = false;
            _.filter(this.clientPriceGuideDetails, function (billingItem) {
                if (!returnValue) {
                    returnValue = (billingItem.isAddTravel === true);
                    if (billingItem.splitShiftDetails !== undefined && billingItem.splitShiftDetails !== null && billingItem.splitShiftDetails.length > 0) {
                        _.filter(billingItem.splitShiftDetails, function (childrenItem) {
                            if (!returnValue) {
                                returnValue = (childrenItem.isAddTravel === true);
                                if (returnValue) return;
                            }
                            else return;
                        });
                    }

                }
                if (returnValue) return;
            });
            return returnValue;
        }
        return returnValue;
    }

    removeLineItem(data: any) {
        this.clientPriceGuideDetails = _.reject(this.clientPriceGuideDetails, function (d) { return d.lineItemId === data.lineItemId; });
        this.gridData = process(this.clientPriceGuideDetails, this.state);
    }

    addPricingGuide(dataItem) {
        const clientType = this.clientAmendment.clientTypeId
        const dialogRef = this.dialogComponent.open(
            LineItemAddDialogComponent,
            {
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            }
        );
        dialogRef.componentInstance.clientId = this.clientAmendment.clientId;
        dialogRef.componentInstance.shiftTypeId = dataItem.shiftTypeId;
        dialogRef.componentInstance.debtorId = dataItem.debtorId ? dataItem.debtorId : this.selectedDebtor?.id;
        dialogRef.componentInstance.debtor = dataItem.debtor ? dataItem.debtor : this.selectedDebtor?.name;
        dialogRef.componentInstance.agreementPaymentMethodId = dataItem.agreementPaymentMethodId;
        dialogRef.componentInstance.agreementPaymentMethod = dataItem.agreementPaymentMethod;
        dialogRef.componentInstance.eventScheduleClientId = dataItem?.eventScheduleClientId ? dataItem?.eventScheduleClientId : this.clientAmendment?.eventScheduleClientId;
        dialogRef.componentInstance.clientTypeId = this.clientAmendment?.clientTypeId;
        dialogRef.componentInstance.subsidiary = this.clientAmendment?.subsidiaryId;
        dialogRef.componentInstance.isCustomBillingTemplate = this.isCustomBillingTemplate;
        dialogRef.componentInstance.existingLineItems = [dataItem];
        let start = moment.utc(new Date(dataItem.rosterStart).toISOString()).format('YYYY-MM-DD HH:mm:ss');
        let end = moment.utc(new Date(dataItem.rosterFinish).toISOString()).format('YYYY-MM-DD HH:mm:ss');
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

        dialogRef.componentInstance.onAdd.subscribe((result) => {

            if (result) {
                let lineItem = null;
                if (Number(clientType) === AllClientTypes.NDIS) {
                    lineItem = <NDISPricingData>result[0];
                } else if (Number(clientType) === AllClientTypes.AgedCare) {
                    lineItem = <AgedCarePricingData>result[0];
                } else if (Number(clientType) === AllClientTypes.ICare) {
                    lineItem = <ICarePricingData>result[0];
                } else if (Number(clientType) === AllClientTypes.Private) {
                    lineItem = <PrivatePricingData>result[0];
                }
                Object.assign(dataItem, lineItem);
                dataItem["shiftTypeName"] = lineItem.shiftType;
                if (lineItem.debtorId) {
                    dataItem.agreementPaymentMethodId = lineItem.agreementPaymentMethodId;
                } else {
                    dataItem.agreementPaymentMethodId = null;
                }
                dataItem.isHaveConflict = false;
                if (dataItem) {
                    const breakDownDuration = this.calculateShiftDuration(dataItem);
                    dataItem["lineItemId"] = result[0]?.lineItemId;
                    dataItem["unitId"] = result[0]?.unitId;
                    dataItem["rate"] = result[0]?.baseRate;
                    dataItem["quantity"] = result[0]?.unitId === UnitTypes.Hour ? breakDownDuration : 1;
                    dataItem["billedAmount"] = result[0]?.unitId === UnitTypes.Hour ? result[0].baseRate * dataItem["quantity"] : result[0].baseRate;
                    dataItem["billingAmount"] = result[0]?.unitId === UnitTypes.Hour ? result[0].baseRate * dataItem["quantity"] : result[0].baseRate;
                    dataItem["travelDistance"] = result[0]?.isAddTravel ? 0 : null;
                }
                this.updateGridTravelDistance();
            }
        });
    }

    addTravelPricingGuide(data: any) {
        const dialogRef = this.dialogComponent.open(
            LineItemAddDialogComponent,
            {
                width: '50%',
                height: '100%',
                panelClass: 'lineitem-dialog-content',
                position: { right: '0', top: '0' }
            }

        );
        let tmpDebtorId = data.debtorId
        dialogRef.componentInstance.clientId = this.clientAmendment.clientId;
        dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
        dialogRef.componentInstance.debtorId = data.debtorId ? data.debtorId : this.selectedDebtor?.id;
        dialogRef.componentInstance.debtor = data.debtor ? data.debtor : this.selectedDebtor?.name;
        dialogRef.componentInstance.agreementPaymentMethodId = data.agreementPaymentMethodId;
        dialogRef.componentInstance.agreementPaymentMethod = data.agreementPaymentMethod;
        dialogRef.componentInstance.eventScheduleClientId = data?.eventScheduleClientId ? data?.eventScheduleClientId : this.clientAmendment?.eventScheduleClientId;
        dialogRef.componentInstance.clientTypeId = this.clientAmendment?.clientTypeId;
        dialogRef.componentInstance.subsidiary = this.clientAmendment?.subsidiaryId;
        dialogRef.componentInstance.isCustomBillingTemplate = this.isCustomBillingTemplate;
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

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                let lineItem = <TravelPricingData>result[0];
                Object.assign(data, lineItem);
                data.isHaveConflict = false;
                if (data) {
                    data["quantity"] = result[0]?.unitId === UnitTypes.Hour ? this.calculateShiftDuration(data) : 1;
                    data["lineItemId"] = result[0]?.lineItemId;
                    data["debtorId"] = tmpDebtorId;
                    data["unitId"] = result[0]?.unitId;
                    data["shiftTypeId"] = this.shiftTypes.travel;
                    data["billedAmount"] = result[0]?.baseRate * this.amendmentRequestformGroup?.get('travelDistance')?.value;
                    data["billingAmount"] = result[0]?.baseRate * this.amendmentRequestformGroup?.get('travelDistance')?.value;
                }
            }
        });
    }

    addDebtor(dataItem) {

        const isDebtorAutoPicked = false;//(dataItem.agreementHeaderPricingDetailId !== undefined && dataItem.agreementHeaderPricingDetailId !== null && dataItem.agreementHeaderPricingDetailId > 0);

        const dialogRef = this.dialogComponent.open(DebtorAddDialogComponent, { data: { 'clientId': this.amendmentRequestDetails.clientId, 'clientTypeId': this.clientTypeId, 'debtorId': dataItem.debtorId, 'agreementPaymentMethodId': dataItem.agreementPaymentMethodId, 'isDebtorAutoPicked': isDebtorAutoPicked }, maxWidth: '800px' });

        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                const lineItem = result;
                dataItem.debtorId = lineItem.debtorId;
                dataItem.agreementPaymentMethodId = lineItem.agreementPaymentMethodId;
                dataItem.debtor = lineItem.name;
            }
        });
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/roster/client-amendment-request/' + this.amendmentRequestId + '/' + this.eventScheduleClientId + '/' + this.clientTypeId]);
    }

    navigateBack() {
        this.router.navigate(['./dashboard/roster/roster-review-approval']);
    }

    public calculateBillingAmountOfSplits(parentItem: any) {
        const self = this;
        if (parentItem.splitShiftDetails && parentItem.splitShiftDetails.length > 0) {
            let totalAmount = 0;
            let totalKm = 0;
            let quantity = 0;
            _.each(parentItem.splitShiftDetails, function (split) {
                totalAmount += self.calculateShiftBilling(split, self.clientTypeId);
                if (split.isAddTravel && split.travelDistance !== undefined) {
                    totalKm += split.travelDistance;
                }
                quantity += split.quantity;
            });
            parentItem.billingAmount = totalAmount;
            parentItem.quantity = quantity;
            if (totalKm > 0) parentItem.travelDistance = totalKm;
            return totalAmount;
        }
        else {
            return parentItem.billingAmount;
        }
    }

    public assignValues(target: any, source: any): void {
        Object.assign(target, source);
    }

    createFormGroup(dataItem, isSplitShifts: boolean) {
        const inputDates = this.getValidInputDates(dataItem);
        const isQuantityDisabled = dataItem.splitShiftDetails && dataItem.splitShiftDetails.length > 0 ? true : false;

        this.formGroup = new UntypedFormGroup({});

        if (!isSplitShifts) {
            this.formGroup.addControl('rosterStart', new UntypedFormControl(inputDates['rosterStart']));
            this.formGroup.addControl('rosterFinish', new UntypedFormControl(inputDates['rosterFinish']));

            if (!dataItem.isShiftStartEditable) {
                this.formGroup.get('rosterStart').disable();
            }
            if (!dataItem.isShiftEndEditable) {
                this.formGroup.get('rosterFinish').disable();
            }
        }

        if (dataItem.travelDistance || dataItem.isAddTravel) {
            this.formGroup.addControl('travelDistance', new UntypedFormControl(dataItem.travelDistance, [Validators.required, Validators.pattern(RegX.NINE_TWO_AMOUNT_PATTERN)]));
        }
        return this.formGroup;
    }

    private closeEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.formGroup = undefined;
    }

    public editHandler({ sender, rowIndex, dataItem }, isSplitShifts: boolean) {
        this.closeEditor(sender);
        this.createFormGroup(dataItem, isSplitShifts);

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.formGroup);
    }

    public cancelHandler({ sender, rowIndex }) {
        this.closeEditor(sender, rowIndex);
    }

    public saveHandler({ sender, rowIndex, formGroup, isNew, dataItem }: SaveEvent, parentItem: any) {

        if (formGroup.valid) {
            let self = this;
            const formValues = formGroup.getRawValue();
            const formattedDates = this.getFormattedDisplayDates(formValues);
            const isRosterStartUpdated = formGroup.get('rosterStart')?.dirty;
            const isRosterFinishUpdated = formGroup.get('rosterFinish')?.dirty;

            const isInputsValid = this.validateRosterBoundaryInputs(formattedDates, rowIndex, isRosterStartUpdated, isRosterFinishUpdated, this.clientPriceGuideDetails, dataItem["shiftTypeId"], this.clientTypeId);
            if (isInputsValid) {
                if (formValues['rosterStart'] && formValues['rosterFinish']) {
                    formGroup.value['rosterStart'] = formattedDates['rosterStart'];
                    formGroup.value['rosterFinish'] = formattedDates['rosterFinish'];
                }
                const isSuccessful = this.injectSleepoverShift(dataItem, formGroup.value, rowIndex);
                if (isSuccessful) {
                    this.updateAdjacentShiftBoundary(formGroup.value, { rowIndex: rowIndex, dataItem: dataItem, updatedFields: { isRosterStartUpdated: isRosterStartUpdated, isRosterFininshUpdated: isRosterFinishUpdated }, clientBillingDetails: this.clientPriceGuideDetails }, self.clientTypeId);

                    this.assignValues(dataItem, formGroup.value);
                    dataItem.billingAmount = self.calculateShiftBilling(dataItem, self.clientTypeId);
                    //access parent item when click on splits
                    if (parentItem) {
                        this.calculateBillingAmountOfSplits(parentItem);
                    }
                    else {
                        if (isRosterStartUpdated || isRosterFinishUpdated) {
                            dataItem.splitShiftDetails = [];
                            this.clearSplitDetailsOfBoundaryUpdatedRows(rowIndex, isRosterStartUpdated, isRosterFinishUpdated, this.clientPriceGuideDetails);
                        }
                    }
                    sender.closeRow(rowIndex);
                }
            }
            else {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            }
        } else {
            this.notificationService.error(null);
        }

    }

    injectSleepoverShift(data: any, formData: any, rowIndex: number) {
        const followingRowIndex = rowIndex + 1;
        const followingRow = this.clientPriceGuideDetails[followingRowIndex];

        if ((data['shiftTypeId'] == EventScheduleShiftTypes.Sleepover && followingRow && followingRow['shiftTypeId'] == EventScheduleShiftTypes.WeekDayDayTime)) {
            const isInputsValid = this.validateBoundariesForSleepoverInputs(formData, rowIndex, this.clientPriceGuideDetails, this.clientTypeId);
            if (isInputsValid) {
                const qty = this.calculateShiftDuration({ rosterFinish: followingRow['rosterStart'], rosterStart: formData['rosterFinish'] });
                if (qty > 0) {
                    const newBillingItem = {
                        agreementHeaderPricingDetailId: null, agreementPaymentMethod: null, agreementPaymentMethodId: null, baseRate: null, billingAmount: 0
                        , debtor: null, debtorId: null, eventScheduleClientId: data['eventScheduleClientId'], id: 0, isAddTravel: null, isInvoiced: null, isShiftEndEditable: false, isShiftStartEditable: true, itemDescription: null
                        , itemNumber: null, lineItemId: 0, noOfResources: 1, priceListPriceHeaderDetailId: null, quantity: qty, rosterFinish: followingRow['rosterStart'], rosterStart: formData['rosterFinish'], shiftTypeId: 3
                        , shiftTypeName: this.languageFile.default.App.Dashboard.Roster.WeekdayNightShiftLabel, splitShiftDetails: [], statusId: 0, userId: data['userId']
                    };

                    this.clientPriceGuideDetails.splice(followingRowIndex, 0, newBillingItem);
                    this.gridData = process(this.clientPriceGuideDetails, this.state);
                }
            }
            else {
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
                return false;
            }
        }
        return true;
    }

    changeFormStatus() {
        if (this.isViewMode) {
            this.amendmentRequestformGroup.disable();
        }
        else {
            this.amendmentRequestformGroup.enable()
        }

        if (this.isBillableShift && !(this.billableShiftTypeId === this.billableShiftTypeCodes.Accommodation|| this.billableShiftTypeId === this.billableShiftTypeCodes.Service)) {
            this.amendmentRequestformGroup.get('travelDistance')
                .setValidators([Validators.required, Validators.max(1000), Validators.min(0.01)]);
        } else {
            this.amendmentRequestformGroup.get('travelDistance').clearValidators();
        }
    }

    conditionalSegmentWiseQuantityTemplateDisplay(dataItem: any) {
        return dataItem.eventScheduleSlotWiseQuantityDetails?.length > 0;
    }

    enableEdit(dataItem) {
        return !this.isViewMode && (dataItem.splitShiftDetails == null || dataItem.splitShiftDetails.length == 0);
    }

    public conditionalSplitShiftTemplateDisplay(dataItem: any) {
        return dataItem.splitShiftDetails?.length > 0;
    }

    public openShiftSplitDialog(data: any) {
        const dialogRef = this.dialogComponent.open(ShiftSplitDialogComponent, {
            data: {}, width: '800px'
        });
        dialogRef.componentInstance.clientId = data.userId;
        dialogRef.componentInstance.eventScheduleClientId = data.eventScheduleClientId;
        dialogRef.componentInstance.rosterStart = data['rosterStart'];
        dialogRef.componentInstance.rosterFinish = data['rosterFinish'];
        dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
        dialogRef.componentInstance.debtor = data.debtor;
        dialogRef.componentInstance.debtorId = data.debtorId;
        dialogRef.componentInstance.agreementPaymentMethodId = data.agreementPaymentMethodId;
        dialogRef.componentInstance.agreementPaymentMethod = data.agreementPaymentMethod;
        dialogRef.componentInstance.splitShiftDetails = _lodash.cloneDeep(data.splitShiftDetails);

        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
            result.map(a => {
                a.agedCarePriceDetailId = null,
                    a.agreementHeaderPricingDetailId = null,
                    a.baseRate = 0,
                    a.billingAmount = 0,
                    a.billingDetailId = data.billingDetailId,
                    a.comment = null,
                    a.debtor = '',
                    a.debtorId = null,
                    a.id = 0,
                    a.isAddTravel = null,
                    a.isShiftEndEditable = false,
                    a.isShiftStartEditable = false,
                    a.itemDescription = "",
                    a.itemNumber = "",
                    a.lineItemId = null,
                    a.lineItemName = "",
                    a.ndisBilling = 0,
                    a.numberOfResources = 0,
                    a.parentShiftId = null,
                    a.priceListPriceHeaderDetailId = null,
                    a.rosterFinish = new Date(a.rosterFinish),
                    a.rosterFinishInUTC = null,
                    a.rosterStart = new Date(a.rosterStart),
                    a.rosterStartInUTC = null,
                    a.shiftTypeName = data.shiftTypeName,
                    a.splitShiftDetails = [],
                    a.unitId = 0
            });

            data.splitShiftDetails = result;
            data.billingAmount = 0;
            data.agreementHeaderPricingDetailId = null;
            data.priceListPriceHeaderDetailId = null;
            data.agedCarePriceDetailId = null;
            data.iCarePriceDetailId = null;
            data.debtor = null;
            data.debtorId = null;
            data.agreementPaymentMethodId = null;
            data.agreementPaymentMethod = null;
            data.itemDescription = "";
            data.itemNumber = "";
            data.lineItemId = null;
            data.lineItemName = "";
            data.isAddTravel = null;
            data.unitId = 0;
            data.baseRate = 0;

            this.shiftGrid.expandRow(0);
        });
    }

    resetBilling() {
        const formData = this.amendmentRequestformGroup.getRawValue();
        formData['amendedStartDate'] = new Date(formData['amendedStartDate']);
        formData['amendedFinishDate'] = new Date(formData['amendedFinishDate']);
        this.getAlteredPriceGuideList(formData);
    }

    close() {

        this.dialogRef.close();
    }

    public ngOnDestroy(): void {
        this.dateChangeSubscription?.unsubscribe();
    }
}