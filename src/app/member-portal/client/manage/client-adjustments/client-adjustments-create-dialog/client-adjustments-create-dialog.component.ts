import { Component, OnInit, Inject, Output, EventEmitter } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, UntypedFormBuilder, AbstractControl, ValidatorFn } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import * as _ from 'underscore';
import { finalize } from 'rxjs/operators';
import moment from 'moment';
import { GridDataResult, PagerSettings, SaveEvent, CancelEvent as CancelEventGrid} from '@progress/kendo-angular-grid';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { process, State } from "@progress/kendo-data-query";
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ReferenceDataTypes, IReferenceData } from 'src/shared/models/reference-data.model';
import { AdjustmentSubType, ClientTypes, Constants, DcvSupplementLevel, EventScheduleShiftTypes, OxygenAndEnternalFeedingSupplementIds, SubsidySupplement } from 'src/shared/constants/constant';
import { LineItemAddDialogComponent } from 'src/app/member-portal/roster/components/line-item-add-dialog/line-item-add-dialog.component';
import { AgedCarePricingData, ICarePricingData, NDISPricingData, PrivatePricingData } from 'src/app/member-portal/roster/components/models/pricing-item-details.model';
import { RosterUtilityExtension } from 'src/app/member-portal/roster/roster-view/roster-utility-extension';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DatePipe } from '@angular/common';
import { ClientShiftAdjustmentSaveParams } from 'src/shared/models/client-adjustment';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';
import { UnitTypes, ShiftTypes } from 'src/app/member-portal/roster/roster-view/base-components/scheduler/constants';
import * as _lodash from "lodash";
import { RegX } from "src/shared/utilities/regex.common";

@Component({
    selector: 'app-client-adjustments-create-dialog',
    templateUrl: './client-adjustments-create-dialog.component.html',
    styleUrls: ['./client-adjustments-create-dialog.component.scss']
})

export class ClientAdjustmentsCreateDialogComponent extends RosterUtilityExtension implements OnInit {

    public gridData: GridDataResult;
    public paginationConfig: PagerSettings;
    public state: State;
    public clientPriceGuideDetails: any;
    public orginalPriceGuideDetails: any = [];
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public clientTypeId = this.dialogData.clientTypeId;
    public clientId = this.dialogData.clientId;
    public clientTypes = ClientTypes;
    public tabIndex = 0;
    public userUniqueId = 0;
    public isAgedCareActive = true;
    public isNDISActive = false;
    public isICareActive = false;
    public isPrivateActive = false;
    public shiftAdjustmentForm: UntypedFormGroup;
    public clientBillingForm: UntypedFormGroup;
     public shiftTypes = ShiftTypes;
    public isShowDiv = false;
    public languageFile: any;
    public clientBillingTemplates = [];
    public isDurationChecked = true;
    public isDeleteChecked = false;
    public isDeleteConfirmed = false;
    public clientBillingDetailsForm: UntypedFormGroup;
    private editedRowIndex: number;
    public formGroup: UntypedFormGroup;
    public amendmentRequestformGroup: UntypedFormGroup;
    public stateName: any;
    public suburbName: any;
    public clientDetails: any;
    public isDCVSupplementChecked: boolean = false;
    public isEACHDSupplementChecked: boolean = false;
    public isOxygenSupplementChecked: boolean = false;
    public isEnternalFeedingBolusSupplementChecked: boolean = false;
    public isEnternalFeedingNonBolusSupplementChecked: boolean = false;
    public billingAdjustmentImapactedAmount: number = 0;
    public billingAdjustmentType: number;
    public adjustmentSubType = AdjustmentSubType;
    public supplementGroupCode = SubsidySupplement;
    public dcvSupplementLevel = DcvSupplementLevel;
    public isCredit: boolean = false;
    public clientDcvSupplementId: number;
    public currentDate = new Date();
    public minDateValue = new Date();
    public maxDate: Date = moment(new Date().setHours(0,0,0,0)).utcOffset(0, false).toDate();
    public units = UnitTypes;

    public dacvDisabled: boolean = false;
    public eachdDisabled: boolean = false;
    public oefsDisabled: boolean = false;
    public isSaveDisabled = true;
    public payload: any = {};

    //======shift adjustment
    public ClientEvent: any;
    public shiftAddress: any;

    public orginalShiftStart: any;
    public orginalShiftEnd: any;
    public approvedShifts: any[] = [];
    public selectedShift: any;
    resourceName: string;

    previousBillingAmount = 0;
    newBillingAmount = 0;
    shiftImpactedAmount: number = 0;

    selectedClientBillingtemplate: any;

    description: string[] = [];

    isShiftUpdated = false;

    //======end shift adgustment

    public minDate = new Date();
    defaultSelectionItem = {
        title: "Select item ...",
        value: 0
    };
    defaultSubsidiary = {
        name: "Subsidiary",
        value: 0
    };
    subsidyLevelDefault = {
        name: "----- Select Client Level -----",
        value: 0
    };
    mmmClassificationDefault = {
        name: "----- Select MMM Classification -----",
        value: 0
    };
    ariaRatesDefault = {
        name: "----- Select ARIA Rates -----",
        value: 0
    };
    billingTemplateDefault = {
        name: "Select Billing Template Default",
        value: null
    };
    subsidyRMaxValue: number = 99999.99;
    subsidyRMinValue: number = -99999.99;
    itfRMaxValue: number = 99999.99;
    itfRMinValue: number = -99999.99;
    maxValueB: number = 1000000000;
    minValueB: number = -1000000000;
    public isSplitShiftsAvailable: boolean = false;
    @Output() isClientEdited: EventEmitter<boolean> = new EventEmitter<any>();

    constructor(
        public dialogRef: MatDialogRef<ClientAdjustmentsCreateDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public dialogData: any,
        public config: Configuration,
        private _dataService: DataService,
        private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService,
        private _paginationService: PaginationConfigService,
        private dialogComponent: MatDialog,
        public fb: UntypedFormBuilder,
        private datePipe: DatePipe,
        private globalSharedService: GlobalSharedService
    ) {
        super();
        this.state = _paginationService.state;
        this.paginationConfig = _paginationService.paginationConfig;
        this.languageFile = config.languageFileObject;
    }

    ngOnInit(): void {
        this.shiftAdjustmentForm = new UntypedFormGroup({
            shiftDate: new UntypedFormControl(null, [Validators.required]),
            shiftId: new UntypedFormControl(null, [Validators.required]),
            clientBillingtemplateId: new UntypedFormControl(null, [Validators.required]),
            reason: new UntypedFormControl(null, [Validators.required])
        });
        this.getReferenceData(this.dialogData);
        this.initializeFormControls();
        this.getClientAmendmentRequestDetails();


        this.minDate.setDate(this.minDate.getDate() - 30);
    }

    //Index 0 is Shift Adjutment
    //Index 1 is Billing Adjutment
    onTabClick(index: number) {
        const supplementDetails = this.clientDetails?.clientSupplementDetails;
        if (!supplementDetails?.length && index === 1 && this.clientTypeId === this.clientTypes.cdc) {
            this.notificationService.error("Please update your Supplement");
            this.tabIndex = 0;
        }
    }

    initializeFormControls() {
        if (this.clientTypeId === ClientTypes.cdc) {
            this.clientBillingForm = new UntypedFormGroup({
                managementFee: new UntypedFormControl(null, [Validators.required, Validators.max(100), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
                managementFeeEffectiveDate: new UntypedFormControl(null),
                clientLevel: new UntypedFormControl(null),
                clientLevelEffectiveDate: new UntypedFormControl(null),
                dcvSupplement: new UntypedFormControl(false),
                dcvSupplementEffectiveDate: new UntypedFormControl(null),
                dcvSupplementRefundEffectiveDate: new UntypedFormControl(null),
                eachad: new UntypedFormControl(false),
                eachadEffectiveDate: new UntypedFormControl(null),
                eachadRefundEffectiveDate: new UntypedFormControl(null),
                oxygenSupplement: new UntypedFormControl(false),
                enternalFeedingBolusSupplement: new UntypedFormControl(false),
                enternalFeedingNonBolusSupplement: new UntypedFormControl(false),
                oaefSupplementsEffectiveDate: new UntypedFormControl(null),
                oaefSupplementsRefundEffectiveDate: new UntypedFormControl(null),
                mmmClassification: new UntypedFormControl(null),
                hcvSupplementsEffectiveDate: new UntypedFormControl(null),
                ariaRates: new UntypedFormControl(null),
                ariaScoreEffectiveDate: new UntypedFormControl(null),
                governmentFunds: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValueB), Validators.min(this.minValueB), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
                providerFunds: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValueB), Validators.min(this.minValueB), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
                itfDeductions: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValueB), Validators.pattern(/^\d+(\.\d{1,2})?$/), this.validateMaxValue.bind(this)]),
                itfDeductionsEffectiveDate: new UntypedFormControl(null, [Validators.required]),
                subsidyReduction: new UntypedFormControl(null, [Validators.max(this.subsidyRMaxValue), Validators.min(this.subsidyRMinValue), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
                subsidyReductionEffectiveDate: new UntypedFormControl(null, [this.conditionalSubsidyValidator]),
                itfReduction: new UntypedFormControl(null, [Validators.max(this.itfRMaxValue), Validators.min(this.itfRMinValue), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
                itfReductionEffectiveDate: new UntypedFormControl(null, [this.conditionalItfValidator]),
                reason: new UntypedFormControl(null, [Validators.required])
            });
        } else {
            this.clientBillingForm = new UntypedFormGroup({
                governmentFunds: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValueB), Validators.min(this.minValueB), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
                providerFunds: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValueB), Validators.min(this.minValueB), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)])
            });
        }

        this.amendmentRequestformGroup = this.fb.group({
            localAmendedStartDate: new UntypedFormControl('', Validators.required),
            localAmendedFinishDate: new UntypedFormControl('', Validators.required),
            amendmentComment: new UntypedFormControl(''),
            clientBillingtemplateId: new UntypedFormControl(''),
            clientTypeId: this.clientTypeId,
            stateName: new UntypedFormControl(''),
            suburbName: new UntypedFormControl(''),
            subsidiaryId: new UntypedFormControl('')
        });
    }

    toggleDisplayDiv() {
        this.isShowDiv = !this.isShowDiv;
    }

    getReferenceData(data: any) {

        const referenceData = data.referenceDataList;
        const billingTemplates = _.where(referenceData.clientBillingTemplates, { typeId: ReferenceDataTypes.EVENTSCHEDULE_CLIENT_BILLING_TEMPLATES }) as IReferenceData[];
        this.clientBillingTemplates = _.where(billingTemplates, { filterId: this.clientTypeId } as Partial<IReferenceData>);
    }
    validateMaxValue(control: UntypedFormControl) {
        const inputValue = parseFloat(control.value);
        if (!isNaN(inputValue) && inputValue > this.clientDetails.totalSubsidyAmount) {
            return { greaterThanMaxValue: this.clientDetails.totalSubsidyAmount };
        }
        return null;
    }
    public getClientAmendmentRequestDetails() {
        this.blockUIService.startBlockUILoader();
        let url: string;
        switch (this.clientTypeId) {
            case (ClientTypes.ndis): {
                url = this.config.clientController + this.config.ndisClient;
                break;
            }
            case (ClientTypes.private): {
                url = this.config.clientController + this.config.privateClient;
                break;
            }
            case (ClientTypes.cdc): {
                url = this.config.clientController + this.config.ageCareClient;
                break;
            }
            case (ClientTypes.icare): {
                url = this.config.clientController + this.config.iCareClient;
                break;
            }
        }

        var params: any = {
            id: this.clientId,
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe((data) => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientDetails = data.returnObject;
                        this.setClientBillingDetails();
                        this.clientBillingForm.get('itfDeductions').updateValueAndValidity();
                        this.clientBillingForm.get('subsidyReduction').updateValueAndValidity();
                        this.clientBillingForm.get('itfReduction').updateValueAndValidity();
                    }
                    else {
                        this.notificationService.error(null)
                    }
                }
                else {
                    this.notificationService.error(null)
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    //=================Shift Adjustment============================

    onShiftDateChange(value: Date): void {

        this.clearValues('dateSelected');
        this.getApprovedShifts();
    }


    onShiftSelected(data: any) {

        this.clearValues('shiftSelected');
        this.getShiftDeatils(data);
    }


    //Get Approved shifts for the selected date
    public getApprovedShifts() {
        this.blockUIService.startBlockUILoader();
        const url: string = this.config.clientAdjustmentController + this.config.getApprovedShifts;

        var params: any = {
            clientId: this.clientId,
            dateOfShift: moment(this.shiftAdjustmentForm.controls['shiftDate'].value).utcOffset(0, true).format()
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe((data) => {
                if (data != null) {
                    if (!data.isError) {

                        this.approvedShifts = data.returnObject;
                    }
                    else {
                        this.notificationService.error(null)
                    }
                }
                else {
                    this.notificationService.error(null)
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    //Get Selected shift details
    getShiftDeatils(
        shiftid: number
    ) {
        this.blockUIService.startBlockUILoader();
        const url = this.config.rosterController + this.config.getEventsAllResourceClientsDetailsByShiftId;

        var params: any = { id: shiftid };
        this._dataService
            .getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            //Bind grid data
                            const response = data.returnObject;
                            if (!_.isEmpty(response)) {
                                this.ClientEvent = response.clientAmendments.find(r => r.clientId == this.clientId);
                                this.selectedShift = this.ClientEvent;
                                this.stateName = this.selectedShift?.stateName;
                                this.suburbName = this.selectedShift?.suburbName;
                                let resources = [];
                                response.resourceAmendments.map((r) => {
                                    r.shiftClients.map((elm) => {
                                        if(elm.value === this.selectedShift.eventScheduleClientId){
                                            resources.push(r.resource)
                                        }
                                    })
                                });
                                this.resourceName = resources.map(r => r).join(', ');

                                // set billing template default value 
                                this.billingTemplateDefault = this.clientBillingTemplates.find(r => r.value == this.ClientEvent.clientBillingtemplateId);
                                if(this.billingTemplateDefault.value){
                                    this.shiftAdjustmentForm.controls.clientBillingtemplateId.setValue(this.billingTemplateDefault.value);
                                }

                                this.clientPriceGuideDetails = this.ClientEvent.clientAmendmentAgedCarePriceGuideDetails.length > 0 ? this.ClientEvent.clientAmendmentAgedCarePriceGuideDetails :
                                    (this.ClientEvent.clientAmendmentPriceGuideDetails.length > 0 ? this.ClientEvent.clientAmendmentPriceGuideDetails : this.ClientEvent.clientAmendmentICarePriceGuideDetails.length > 0 ?
                                        this.ClientEvent.clientAmendmentICarePriceGuideDetails : this.ClientEvent.clientAmendmentPrivatePriceGuideDetails);

                                const priseDetails = this.clientPriceGuideDetails;

                                if (this.clientPriceGuideDetails) {
                                    this.orginalPriceGuideDetails = priseDetails.map(value => ({
                                        shiftTypeId: value.shiftTypeId,
                                        rosterStart: value.rosterStart,
                                        rosterFinish: value.rosterFinish,
                                        itemNumber: value.itemNumber
                                    }))

                                    this.isSplitShiftsAvailable = this.clientPriceGuideDetails.some(obj => obj.splitShiftDetails[0]);
                                    this.orginalShiftStart = moment(this.clientPriceGuideDetails[0].rosterStart);
                                    this.orginalShiftEnd = moment(this.clientPriceGuideDetails[this.clientPriceGuideDetails.length - 1].rosterFinish);
                                    this.previousBillingAmount = this.calculateBillingAmounts(this.clientPriceGuideDetails);

                                    this.gridData = process(this.clientPriceGuideDetails, this.state);
                                }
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

    clearValues(level: string) {

        if (level == 'dateSelected') {

            this.shiftAdjustmentForm.controls['shiftId'].reset();
            this.approvedShifts = [];
            this.selectedShift = null;
            this.clientPriceGuideDetails = [];
            this.gridData = process(this.clientPriceGuideDetails, this.state);
        }
        else if (level == 'shiftSelected' || level == 'shiftRadioSelected') {

            // this.formGroup.controls['rosterStart'].reset();

        }

        this.isShiftUpdated = false;
        this.previousBillingAmount = 0;
        this.newBillingAmount = 0;
        this.shiftImpactedAmount = 0;
        this.isCredit = false;
        this.isDeleteChecked = false;
        this.isDeleteConfirmed = false;
    }

    //calculate impacted ammount in shift adjustment
    calculateImpactedAmount() {
        this.newBillingAmount = this.calculateBillingAmounts(this.gridData.data);

        this.shiftImpactedAmount = Math.abs(this.newBillingAmount - this.previousBillingAmount);

        if (this.newBillingAmount < this.previousBillingAmount) {
            this.isCredit = true;
        }
    }

    public calculateBillingAmounts(array) {
        let amount = 0;
        array.map((item) => {
            if (item.splitShiftDetails && item.splitShiftDetails.length > 0) {
                item.splitShiftDetails.map((elm) => {
                    amount += elm.billingAmount;
                })
            } else {
                amount += item.billingAmount;
            }
        })
        return amount;
    }

    injectSleepoverShift(data: any, formData: any, rowIndex: number) {
        const followingRowIndex = rowIndex;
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

    public manipulateSplitDetailsArray(value){
        value.map(item => item.lineItemName = item.itemName);
        return value;
    }

    saveShiftAdjustment(adjustmentType: string) {

        if (!this.shiftAdjustmentForm.controls['reason'].value) {

            this.notificationService.error('Please add a reson for the adjustment');
            return false;

        }
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.config.clientAdjustmentController + this.config.saveShiftAdjustment;

        let adjustmentHeader: ClientShiftAdjustmentSaveParams = new ClientShiftAdjustmentSaveParams();

        adjustmentHeader.clientId = this.clientId;
        adjustmentHeader.eventScheduleId = this.selectedShift.eventScheduleId;
        adjustmentHeader.shiftAdjustmentType = adjustmentType;
        adjustmentHeader.description = this.generateShiftAdjustmentDescription();
        adjustmentHeader.amount = Math.abs(this.shiftImpactedAmount);
        adjustmentHeader.isCredit = this.isCredit;
        adjustmentHeader.isActive = true;
        adjustmentHeader.reason = this.shiftAdjustmentForm.controls['reason'].value;
        adjustmentHeader.clientShiftAdjustmentDetails = this.gridData.data.map(value => ({
            shiftTypeId: value.shiftTypeId,
            agreementHeaderPricingDetailId: value.agreementHeaderPricingDetailId,
            priceListPriceHeaderDetailId: value.priceListPriceHeaderDetailId,
            itemNumber: value.itemNumber ? value.itemNumber : value.itemName, //If there is no change in line item add lineItemName(Icare, Agcare)
            rosterStart: value.rosterStart,
            rosterFinish: value.rosterFinish,
            quantity: value.quantity,
            unitAmount: value.billingAmount,
            isActive: true,
            splitShiftDetails: (value.splitShiftDetails && value.splitShiftDetails.length > 0) ? this.manipulateSplitDetailsArray(value.splitShiftDetails) : []
        }))

        this._dataService.add<any>(actionUrl, adjustmentHeader)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {

                if (data != null) {
                    if (!data.isError) {

                        this.notificationService.sucess(null);
                        this.dialogRef.close(true);
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });

    }

    deleteShift() {

        const isInputsValid = this.validateDelete();
        if (isInputsValid) {

            if (this.isShiftUpdated) {
                this.getShiftDeatils(this.selectedShift.eventScheduleId);
            }

            this.shiftImpactedAmount = Math.abs(this.previousBillingAmount);
            this.description = [];
            this.description.push("Shift deleted");
            this.isCredit = true;
        }
    }

    validateDelete() {

        if (this.selectedShift == null || !this.selectedShift.eventScheduleId) {
            this.notificationService.error('Please select a shift');

            return false;
        }

        return true;
    }

    validateShfitAdjustmentCreation() {

        if (this.selectedShift == null || !this.selectedShift.eventScheduleId) {

            this.notificationService.error('Please select a shift');
            return false;

        } else if (!this.isShiftUpdated) {

            this.notificationService.error('No changes');
            return false;
        } else if (!this.shiftAdjustmentForm.controls['reason'].value) {

            this.notificationService.error('Please add a reson for the adjustment');
            return false;
        }

        //check line items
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

        if (unassignedLineItems && unassignedLineItems.length > 0) {
            this.notificationService.error('Please add line items');
            return false;
        }
        return true;

    }

    generateShiftAdjustmentDescription() {

        //get shift start and end date
        let prevDuration = moment.duration(this.orginalShiftEnd.diff(this.orginalShiftStart));
        let prevDurationInHours = prevDuration.asHours();

        //get new dates        
        let newshiftStart = moment(this.gridData.data[0].rosterStart);
        let newshiftEnd = moment(this.gridData.data[this.gridData.data.length - 1].rosterFinish);
        let newDuration = moment.duration(newshiftEnd.diff(newshiftStart));
        let newDurationInHours = newDuration.asHours();

        //
        let durationB = moment.duration({ hours: newDuration.hours(), minutes: newDuration.minutes() });

        if (prevDurationInHours != newDurationInHours) {

            this.description = [];
            this.description.push("Shift duration updated from " + prevDurationInHours + "h to " + newDurationInHours + "h");
        }
        else if (prevDurationInHours == newDurationInHours) {

            var rosterStart = new Date(this.gridData.data[0].rosterStart);
            var utcStartDate = moment.utc(rosterStart).format();

            let timeDiffPrevAndNew = moment.duration(this.orginalShiftStart.diff(newshiftStart));
            let timeDiffPrevAndNewInHours = timeDiffPrevAndNew.asHours();

            if (timeDiffPrevAndNewInHours != 0) {

                this.description = [];
                this.description.push("Shift start and end dates were updated without affecting the shift duration");
            }
        }

        return this.description.join(', ');
    }

    //==================End ShiftAdjustment==============================

    //=================Billing Adjustment================================

    setClientBillingDetails() {
        this.clientBillingForm.patchValue({
            managementFee: this.clientDetails.managementFeePercentage,
            managementFeeEffectiveDate: new Date(this.clientDetails.managementFeeEffectiveDate),
            cdcNumber: this.clientDetails.cdcNumber,
            governmentFunds: this.clientDetails.governmentFunds,
            providerFunds: this.clientDetails.providerFunds.toFixed(2),
            itfDeductions: this.clientDetails.itfDeductions,
            itfDeductionsEffectiveDate: this.clientDetails.itfDeductionsEffectiveDate ? new Date(this.clientDetails.itfDeductionsEffectiveDate) : null,
            subsidyReduction: this.clientDetails.subsidyReduction? this.clientDetails.subsidyReduction : null,
            subsidyReductionEffectiveDate: this.clientDetails.subsidyReductionEffectiveDate ?  new Date(this.clientDetails.subsidyReductionEffectiveDate) : this.clientDetails.subsidyReduction? new Date(this.minDate): null,
            itfReduction: this.clientDetails.itfReduction? this.clientDetails.itfReduction : null,
            itfReductionEffectiveDate: this.clientDetails.itfReductionEffectiveDate ?  new Date(this.clientDetails.itfReductionEffectiveDate) : this.clientDetails.itfReduction? new Date(this.minDate): null
        });
        this.clientDetails.clientSupplementDetails.forEach(detail => {
            if (detail.subsidySupplementGroupCode === SubsidySupplement.HomeCareSubsidyRatesLevel) {
                let subsidyRatesLevel = this.dialogData.referenceDataList.homeCareSubsidyRatesLevel.filter(data => data.value === detail.subsidySupplementId);
                this.subsidyLevelDefault = subsidyRatesLevel[0];
                this.clientBillingForm.controls.clientLevel.setValue(detail.subsidySupplementId.toString());
                this.clientBillingForm.controls.clientLevelEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.DementiaCognitionAndVeteransSupplement) {
                this.isDCVSupplementChecked = detail.value === "1" ? true : false;
                this.clientBillingForm.controls.dcvSupplementEffectiveDate.setValue(new Date(detail.effectiveDate));
                this.clientBillingForm.controls.dcvSupplementRefundEffectiveDate.setValue(null);
                this.clientDcvSupplementId = detail.subsidySupplementId
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.EACHDTopUpSupplement) {
                this.isEACHDSupplementChecked = detail.value === "1" ? true : false;
                this.clientBillingForm.controls.eachadEffectiveDate.setValue(new Date(detail.effectiveDate));
                this.clientBillingForm.controls.eachadRefundEffectiveDate.setValue(null);
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.OxygenAndEnternalFeedingSupplements) {
                if (detail.subsidySupplementId === OxygenAndEnternalFeedingSupplementIds.Oxygen) {
                    this.isOxygenSupplementChecked = detail.value === "1" ? true : false;
                } else if (detail.subsidySupplementId === OxygenAndEnternalFeedingSupplementIds.EnternalFeedingBolusSupplement) {
                    this.isEnternalFeedingBolusSupplementChecked = detail.value === "1" ? true : false;
                } else if (detail.subsidySupplementId === OxygenAndEnternalFeedingSupplementIds.EnternalFeedingNonBolusSupplement) {
                    this.isEnternalFeedingNonBolusSupplementChecked = detail.value === "1" ? true : false;
                }
                this.clientBillingForm.controls.oaefSupplementsEffectiveDate.setValue(new Date(detail.effectiveDate));
                this.clientBillingForm.controls.oaefSupplementsRefundEffectiveDate.setValue(null);
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.HomeCareViabilitySupplement) {
                let homeCareViabilitySupplement = this.dialogData.referenceDataList.homeCareViabilitySupplement.filter(data => data.value === detail.subsidySupplementId);
                this.mmmClassificationDefault = homeCareViabilitySupplement[0];
                this.clientBillingForm.controls.mmmClassification.setValue(detail.subsidySupplementId.toString());
                this.clientBillingForm.controls.hcvSupplementsEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.ARIARates) {
                let ariaRates = this.dialogData.referenceDataList.ariaRates.filter(data => data.value === detail.subsidySupplementId);
                this.ariaRatesDefault = ariaRates[0];
                this.clientBillingForm.controls.ariaRates.setValue(detail.subsidySupplementId.toString());
                this.clientBillingForm.controls.ariaScoreEffectiveDate.setValue(new Date(detail.effectiveDate));
            }
        });
    }

    onhcvSupplementddlChange(value, adjustmentSubType: number, supplementGroupCode) {
        if (this.clientBillingForm.get('hcvSupplementsEffectiveDate').value) {
            this.onAnyItemChange(value, adjustmentSubType, supplementGroupCode)
        }
    }

    onariaSupplementddlChange(value, adjustmentSubType: number, supplementGroupCode) {
        if (this.clientBillingForm.get('ariaScoreEffectiveDate').value) {
            this.onAnyItemChange(value, adjustmentSubType, supplementGroupCode)
        }
    }

    maxDateValidator(maxDate: Date): ValidatorFn {
        return (control: AbstractControl): { [key: string]: any } | null => {
          const value = control.value;
          if (value && new Date(value) > maxDate) {
            return { 'maxDate': { maxDate: maxDate.toLocaleDateString() } };
          }
          return null;
        };
    }

    minDateValidator(minDate: Date): ValidatorFn {
        return (control: AbstractControl): { [key: string]: any } | null => {
          const value = control.value;
          if (value && new Date(value) < minDate) {
            return { 'minDate': { minDate: minDate.toLocaleDateString() } };
          }
          return null;
        };
    }

    onAnyItemChange(value, adjustmentSubType: number, supplementGroupCode, controlName?: string) {

        this.clientBillingForm.get('managementFee')?.markAsTouched;
        this.clientBillingForm.get('governmentFunds')?.markAsTouched;
        this.clientBillingForm.get('providerFunds')?.markAsTouched;
        this.clientBillingForm.get('itfDeductions')?.markAsTouched;
        this.clientBillingForm.get('itfDeductionsEffectiveDate')?.markAsTouched;
        this.clientBillingForm.get('subsidyReduction')?.markAsTouched;
        this.clientBillingForm.get('subsidyReductionEffectiveDate')?.markAsTouched;
        this.clientBillingForm.get('itfReduction')?.markAsTouched;
        this.clientBillingForm.get('itfReductionEffectiveDate')?.markAsTouched;

        if(controlName){
            this.clientBillingForm.get(controlName).setValidators(this.maxDateValidator(this.maxDate)), this.maxDateValidator(this.maxDate)
            this.clientBillingForm.get(controlName).updateValueAndValidity();
        }

        this.blockUIService.startBlockUILoader();
        this.disableBillingAdjustmentFields(adjustmentSubType);
        this.billingAdjustmentType = adjustmentSubType;
        const url = this.config.clientAdjustmentController + this.config.ClientBillingAdjustmentAsync;
        this.setupBillingPayload();
        this._dataService.add<any>(url, this.payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    this.blockUIService.stopBlockUILoader();
                    if (!data.isError) {
                        this.billingAdjustmentImapactedAmount = data.returnObject;
                        this.billingAdjustmentImapactedAmount < 0 ? this.isCredit = false : this.isCredit = true;
                    } else {
                        this.isSaveDisabled = true
                        data?.messages[0]?.description ? this.notificationService.error(data?.messages[0]?.description) : this.notificationService.error(null);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });

    }

    onGovtFundChange(value, adjustmentSubType) {
        this.billingAdjustmentType = adjustmentSubType;
        this.disableBillingAdjustmentFields(adjustmentSubType);
        this.billingAdjustmentImapactedAmount = value - this.clientDetails.governmentFunds;
    }

    onProviderFundChange(value, adjustmentSubType) {
        this.billingAdjustmentType = adjustmentSubType;
        this.disableBillingAdjustmentFields(adjustmentSubType);
        this.billingAdjustmentImapactedAmount = value - this.clientDetails.providerFunds;
    }

    // disable other fields based on selection
    disableBillingAdjustmentFields(id: number) {
        this.clientBillingForm.disable();
        if(this.clientBillingForm.controls?.reason){
            this.clientBillingForm.controls.reason.enable();
        }
        this.dacvDisabled = true;
        this.eachdDisabled = true;
        this.oefsDisabled = true;
        switch (id) {
            case AdjustmentSubType.ManagementFee:
                this.clientBillingForm.controls.managementFee.enable();
                this.clientBillingForm.controls.managementFeeEffectiveDate.enable();
                break;
            case AdjustmentSubType.HomeCareSubsidyLevel:
                this.clientBillingForm.controls.clientLevel.enable();
                this.clientBillingForm.controls.clientLevelEffectiveDate.enable();
                break;
            case AdjustmentSubType.DementiaAndCognition:
                this.dacvDisabled = false;
                this.clientBillingForm.controls.dcvSupplementEffectiveDate.enable();
                this.clientBillingForm.controls.dcvSupplementRefundEffectiveDate.enable();
                break;
            case AdjustmentSubType.EACHD:
                this.eachdDisabled = false;
                this.clientBillingForm.controls.eachadEffectiveDate.enable();
                this.clientBillingForm.controls.eachadRefundEffectiveDate.enable();
                break;
            case AdjustmentSubType.OxygenAndEnteral:
                this.oefsDisabled = false;
                this.clientBillingForm.controls.oaefSupplementsEffectiveDate.enable();
                this.clientBillingForm.controls.oaefSupplementsRefundEffectiveDate.enable();
                break;
            case AdjustmentSubType.HomeCareViability:
                this.clientBillingForm.controls.mmmClassification.enable();
                this.clientBillingForm.controls.hcvSupplementsEffectiveDate.enable();
                break;
            case AdjustmentSubType.Aria:
                this.clientBillingForm.controls.ariaRates.enable();
                this.clientBillingForm.controls.ariaScoreEffectiveDate.enable();
                break;
            case AdjustmentSubType.GovtFund:
                this.clientBillingForm.controls.governmentFunds.enable();
                break;
            case AdjustmentSubType.ProviderFund:
                this.clientBillingForm.controls.providerFunds.enable();
                break;
            case AdjustmentSubType.ITFDeductions:
                this.clientBillingForm.controls.itfDeductions.enable();
                this.clientBillingForm.controls.itfDeductionsEffectiveDate.enable();
                break;
            case AdjustmentSubType.SubsidyReduction:
                this.clientBillingForm.controls.subsidyReduction.enable();
                this.clientBillingForm.controls.subsidyReductionEffectiveDate.enable();
                break;
            case AdjustmentSubType.ITFReduction:
                this.clientBillingForm.controls.itfReduction.enable();
                this.clientBillingForm.controls.itfReductionEffectiveDate.enable();
                break;
        }
        this.isSaveDisabled = false;
    }

    setupBillingPayload() {
        if (this.clientTypeId === this.clientTypes.cdc) {
            this.payload = {
                clientId: this.clientId,
                billingAdjustmentType: this.billingAdjustmentType,
                amount: this.billingAdjustmentImapactedAmount,
                isActive: true,
                isCredit: this.billingAdjustmentImapactedAmount < 0 ? false : true,
                managementFeePercentage: this.clientBillingForm.get('managementFee').value,
                managementFeeEffectiveDate: moment(this.clientBillingForm.get('managementFeeEffectiveDate').value).utcOffset(0, true).format(),
                governmentFunds: this.clientBillingForm.get('governmentFunds').value,
                providerFunds: this.clientBillingForm.get('providerFunds').value,
                itfDeductions: this.clientBillingForm.get('itfDeductions').value,
                itfDeductionsEffectiveDate: this.clientBillingForm.get('itfDeductionsEffectiveDate').value ? moment(this.clientBillingForm.get('itfDeductionsEffectiveDate').value).utcOffset(0, true).format() : null,
                subsidyReduction: (this.clientBillingForm.get('subsidyReduction').value >= 0 && this.clientBillingForm.get('subsidyReductionEffectiveDate').value) ? this.clientBillingForm.get('subsidyReduction').value: null,
                subsidyReductionEffectiveDate: ((this.clientBillingForm.get('subsidyReduction').value >= 0) && this.clientBillingForm.get('subsidyReductionEffectiveDate').value)? moment(this.clientBillingForm.get('subsidyReductionEffectiveDate').value).utcOffset(0, true).format(): null,
                itfReduction: (this.clientBillingForm.get('itfReduction').value >= 0 && this.clientBillingForm.get('itfReductionEffectiveDate').value) ? this.clientBillingForm.get('itfReduction').value: null,
                itfReductionEffectiveDate: ((this.clientBillingForm.get('itfReduction').value >= 0) && this.clientBillingForm.get('itfReductionEffectiveDate').value)? moment(this.clientBillingForm.get('itfReductionEffectiveDate').value).utcOffset(0, true).format(): null,
                reason: this.clientBillingForm.controls['reason'].value,
                clientSupplementDetails: []
            };

            if (this.clientBillingForm.get('clientLevelEffectiveDate').value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.HomeCareSubsidyRatesLevel,
                    subsidySupplementId: this.clientBillingForm.controls.clientLevel.value,
                    value: "1",
                    effectiveDate: moment(this.clientBillingForm.get('clientLevelEffectiveDate').value).utcOffset(0, true).format()
                });
            }
            if (this.clientBillingForm.get('dcvSupplementEffectiveDate').value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.DementiaCognitionAndVeteransSupplement,
                    subsidySupplementId: this.setDcvSupplementLevel(),
                    value: this.isDCVSupplementChecked ? "1" : "0",
                    effectiveDate: moment(this.clientBillingForm.get('dcvSupplementEffectiveDate').value).utcOffset(0, true).format(),
                    refundEffectiveDate: this.clientBillingForm.get('dcvSupplementRefundEffectiveDate').value ? moment(this.clientBillingForm.get('dcvSupplementRefundEffectiveDate').value).utcOffset(0, true).format() : null
                });
            }
            if (this.clientBillingForm.get('eachadEffectiveDate').value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.EACHDTopUpSupplement,
                    subsidySupplementId: 9,
                    value: this.isEACHDSupplementChecked ? "1" : "0",
                    effectiveDate: moment(this.clientBillingForm.get('eachadEffectiveDate').value).utcOffset(0, true).format(),
                    refundEffectiveDate: this.clientBillingForm.get('eachadRefundEffectiveDate').value ? moment(this.clientBillingForm.get('eachadRefundEffectiveDate').value).utcOffset(0, true).format() : null
                });
            }
            if (this.clientBillingForm.get('oaefSupplementsEffectiveDate').value) {
                if (this.isOxygenSupplementChecked) {
                    this.payload.clientSupplementDetails.push({
                        subsidySupplementGroupCode: SubsidySupplement.OxygenAndEnternalFeedingSupplements,
                        subsidySupplementId: OxygenAndEnternalFeedingSupplementIds.Oxygen,
                        value: "1",
                        effectiveDate: moment(this.clientBillingForm.get('oaefSupplementsEffectiveDate').value).utcOffset(0, true).format(),
                        refundEffectiveDate: this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value ? moment(this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value).utcOffset(0, true).format() : null,
                    });
                } else {
                    this.payload.clientSupplementDetails.push({
                        subsidySupplementGroupCode: SubsidySupplement.OxygenAndEnternalFeedingSupplements,
                        subsidySupplementId: OxygenAndEnternalFeedingSupplementIds.Oxygen,
                        value: "0",
                        effectiveDate: moment(this.clientBillingForm.get('oaefSupplementsEffectiveDate').value).utcOffset(0, true).format(),
                        refundEffectiveDate: this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value ? moment(this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value).utcOffset(0, true).format() : null
                    });
                }
                if (this.isEnternalFeedingBolusSupplementChecked) {
                    this.payload.clientSupplementDetails.push({
                        subsidySupplementGroupCode: SubsidySupplement.OxygenAndEnternalFeedingSupplements,
                        subsidySupplementId: OxygenAndEnternalFeedingSupplementIds.EnternalFeedingBolusSupplement,
                        value: "1",
                        effectiveDate: moment(this.clientBillingForm.get('oaefSupplementsEffectiveDate').value).utcOffset(0, true).format(),
                        refundEffectiveDate: this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value ? moment(this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value).utcOffset(0, true).format() : null
                    });
                } else {
                    this.payload.clientSupplementDetails.push({
                        subsidySupplementGroupCode: SubsidySupplement.OxygenAndEnternalFeedingSupplements,
                        subsidySupplementId: OxygenAndEnternalFeedingSupplementIds.EnternalFeedingBolusSupplement,
                        value: "0",
                        effectiveDate: moment(this.clientBillingForm.get('oaefSupplementsEffectiveDate').value).utcOffset(0, true).format(),
                        refundEffectiveDate: this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value ? moment(this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value).utcOffset(0, true).format() : null
                    });
                }
                if (this.isEnternalFeedingNonBolusSupplementChecked) {
                    this.payload.clientSupplementDetails.push({
                        subsidySupplementGroupCode: SubsidySupplement.OxygenAndEnternalFeedingSupplements,
                        subsidySupplementId: OxygenAndEnternalFeedingSupplementIds.EnternalFeedingNonBolusSupplement,
                        value: "1",
                        effectiveDate: moment(this.clientBillingForm.get('oaefSupplementsEffectiveDate').value).utcOffset(0, true).format(),
                        refundEffectiveDate: this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value ? moment(this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value).utcOffset(0, true).format() : null
                    });
                } else {
                    this.payload.clientSupplementDetails.push({
                        subsidySupplementGroupCode: SubsidySupplement.OxygenAndEnternalFeedingSupplements,
                        subsidySupplementId: OxygenAndEnternalFeedingSupplementIds.EnternalFeedingNonBolusSupplement,
                        value: "0",
                        effectiveDate: moment(this.clientBillingForm.get('oaefSupplementsEffectiveDate').value).utcOffset(0, true).format(),
                        refundEffectiveDate: this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value ? moment(this.clientBillingForm.get('oaefSupplementsRefundEffectiveDate').value).utcOffset(0, true).format() : null
                    });
                }
            }

            if (this.clientBillingForm.get('hcvSupplementsEffectiveDate').value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.HomeCareViabilitySupplement,
                    subsidySupplementId: this.clientBillingForm.controls.mmmClassification.value,
                    value: "1",
                    effectiveDate: moment(this.clientBillingForm.get('hcvSupplementsEffectiveDate').value).utcOffset(0, true).format()
                });
            }
            if (this.clientBillingForm.get('ariaScoreEffectiveDate').value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.ARIARates,
                    subsidySupplementId: this.clientBillingForm.controls.ariaRates.value,
                    value: "1",
                    effectiveDate: moment(this.clientBillingForm.get('ariaScoreEffectiveDate').value).utcOffset(0, true).format()
                });
            }
        }
        else {
            this.payload = {
                clientId: this.clientId,
                billingAdjustmentType: this.billingAdjustmentType,
                amount: this.billingAdjustmentImapactedAmount,
                isActive: true,
                isCredit: this.billingAdjustmentImapactedAmount < 0 ? false : true,
                governmentFunds: this.clientBillingForm.get('governmentFunds').value,
            };
        }
    }
    
    setDcvSupplementLevel() {
        if (this.clientBillingForm.controls.clientLevel.value) {
            switch (this.clientBillingForm.controls.clientLevel.value) {
                case "1":
                    return this.dcvSupplementLevel.Level1
                case "2":
                    return this.dcvSupplementLevel.Level2
                case "3":
                    return this.dcvSupplementLevel.Level3
                case "4":
                    return this.dcvSupplementLevel.Level4
            }
        }
        return this.dcvSupplementLevel;
    }

    saveBillingAdjustment() {
        if (this.clientBillingForm.valid)
            this.billingAdjustmentConfirmation();
        else {
            this.clientBillingForm.markAllAsTouched();
            if(this.clientBillingForm?.controls?.governmentFunds?.invalid || this.clientBillingForm?.controls?.providerFunds?.invalid)
            this.isShowDiv = true;
        }
    }

    billingAdjustmentConfirmation() {
        let message = "Are you sure you want to save this Adjustment?";

        let dollarUS2 = Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            useGrouping: true,
        });
        if (this.billingAdjustmentImapactedAmount > 0) {
            message = message + " You will be credited " + dollarUS2.format(Math.abs(this.billingAdjustmentImapactedAmount)) + " to client funds.";

        } else if (this.billingAdjustmentImapactedAmount < 0) {
            message = message + " You will be debited " + dollarUS2.format(Math.abs(this.billingAdjustmentImapactedAmount)) + " from client funds.";
        }

        this.showBillingConfirmationDialog(message, false);
    }

    showBillingConfirmationDialog(message: string, isDeletion: boolean) {
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, {
            data: {
                message: message,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {

            if (result === true) {
                this.blockUIService.startBlockUILoader();
                const url = this.config.clientAdjustmentController + this.config.saveBillingAdjustment;
                this.setupBillingPayload();
                this._dataService.add<any>(url, this.payload)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data != null) {
                            this.blockUIService.stopBlockUILoader();
                            if (!data.isError) {
                                this.notificationService.sucess();
                                this.globalSharedService.initClientEdited(true);
                                this.isClientEdited.emit(true);
                                this.dialogRef.close(true);
                            } else {
                                data?.messages[0]?.description ? this.notificationService.error(data?.messages[0]?.description) : this.notificationService.error(null);
                            }
                        }
                    },
                        error => () => {
                            console.log('error');
                            this.notificationService.error(null);
                        });
            }
        });
    }

    dcvToggle(event, adjustmentSubType: number, supplementGroupCode) {
        if (event.checked) {
            this.clientBillingForm.controls.dcvSupplement.setValue(true);
            this.isDCVSupplementChecked = true;
        } else {
            this.clientBillingForm.controls.dcvSupplement.setValue(false);
            this.isDCVSupplementChecked = false;
        }
        if (this.clientBillingForm.get('dcvSupplementEffectiveDate').value) {
            this.onAnyItemChange(null, adjustmentSubType, supplementGroupCode);
        }
    }

    eachdToggle(event, adjustmentSubType: number, supplementGroupCode) {
        if (event.checked) {
            this.clientBillingForm.controls.eachad.setValue(true);
            this.isEACHDSupplementChecked = true;

        } else {
            this.clientBillingForm.controls.eachad.setValue(false);
            this.isEACHDSupplementChecked = false;
        }
        if (this.clientBillingForm.get('eachadEffectiveDate').value) {
            this.onAnyItemChange(null, adjustmentSubType, supplementGroupCode);
        }
    }

    oxygenSupplementToggle(event, adjustmentSubType: number, supplementGroupCode) {
        this.clientBillingForm.controls.oxygenSupplement.setValue(event.checked ? true : false);
        if (event.checked) {
            this.isOxygenSupplementChecked = true;
        } else {
            this.isOxygenSupplementChecked = false;
        }
        if (this.clientBillingForm.get('oaefSupplementsEffectiveDate').value) {
            this.onAnyItemChange(null, adjustmentSubType, supplementGroupCode);
        }
    }

    enternalFeedingBolusToggle(event, adjustmentSubType: number, supplementGroupCode) {
        this.clientBillingForm.controls.enternalFeedingBolusSupplement.setValue(event.checked ? true : false);
        if (event.checked) {
            this.isEnternalFeedingBolusSupplementChecked = true;
        } else {
            this.isEnternalFeedingBolusSupplementChecked = false;
        }
        if (this.clientBillingForm.get('oaefSupplementsEffectiveDate').value) {
            this.onAnyItemChange(null, adjustmentSubType, supplementGroupCode);
        }
    }

    enternalFeedingNonBolusToggle(event, adjustmentSubType: number, supplementGroupCode) {
        this.clientBillingForm.controls.enternalFeedingNonBolusSupplement.setValue(event.checked ? true : false);
        if (event.checked) {
            this.isEnternalFeedingNonBolusSupplementChecked = true;
        } else {
            this.isEnternalFeedingNonBolusSupplementChecked = false;
        }
        if (this.clientBillingForm.get('oaefSupplementsEffectiveDate').value) {
            this.onAnyItemChange(null, adjustmentSubType, supplementGroupCode);
        }
    }

    //=================End Billing Adjustment================================

    public editHandler({ sender, rowIndex, dataItem }) {
        this.closeEditor(sender);
        this.createFormGroup(dataItem);

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.formGroup);
    }

    private closeEditorGrid(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
    }

    public cancelHandler({ sender, rowIndex }: CancelEventGrid) {
        this.closeEditorGrid(sender, rowIndex);
    }

    addPricingGuide(data: any) {

        const startDate = moment(data.rosterStart).utcOffset(0, true).format();
        const endDate = moment(data.rosterFinish).utcOffset(0, true).format();
        let prevItemNumber = data.itemNumber ? data.itemNumber : data.lineItemName;

        const dialogRef = this.dialogComponent.open(LineItemAddDialogComponent, {
            maxWidth: '1000px'
        });
        let tmpShiftTypeId = data.shiftTypeId;
        dialogRef.componentInstance.clientId = this.clientId;
        dialogRef.componentInstance.eventScheduleClientId = data.eventScheduleClientId;
        dialogRef.componentInstance.shiftTypeId = tmpShiftTypeId;
        dialogRef.componentInstance.subsidiary = data.subsidiaryId ? data.subsidiaryId : this.selectedShift.subsidiaryId;
        dialogRef.componentInstance.existingLineItems = [{ lineItemId: data.lineItemId }];
        dialogRef.componentInstance.clientTypeId = this.clientTypeId;
        dialogRef.componentInstance.startDate = startDate;
        dialogRef.componentInstance.endDate = endDate;

        dialogRef.afterClosed().subscribe(result => {

        });

        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {

            if (result !== undefined) {
                if (data) {

                    this.isShiftUpdated = true;

                    let lineItem = null;
                    if (this.clientTypeId === ClientTypes.ndis) {
                        lineItem = <NDISPricingData>result[0];
                    }
                    else if (this.clientTypeId === ClientTypes.cdc) {
                        lineItem = <AgedCarePricingData>result[0];
                        data.itemNumber = lineItem.lineItemName;
                    }
                    else if (this.clientTypeId === ClientTypes.icare) {
                        lineItem = <ICarePricingData>result[0];
                        data.itemNumber = lineItem.lineItemName;
                    }
                    else if (this.clientTypeId === ClientTypes.private) {
                        lineItem = <PrivatePricingData>result[0];
                        data.itemNumber = lineItem.lineItemName;
                    }
                    lineItem.shiftTypeId = tmpShiftTypeId;

                    Object.assign(data, lineItem);

                    data.billingAmount = this.calculateShiftBilling(data, this.clientTypeId);

                    if (lineItem.debtorId) {
                        data.debtorId = lineItem.debtorId;
                        data.agreementPaymentMethodId = lineItem.agreementPaymentMethodId;
                    }
                    else {
                        data.debtorId = null;
                        data.agreementPaymentMethodId = null;
                    }

                    if (!prevItemNumber) {

                        //get preveious item from orginal list
                        let prevItem = this.orginalPriceGuideDetails.find(r => r.shiftTypeId == data.shiftTypeId);

                        if (prevItem) {
                            prevItemNumber = prevItem.itemNumber;
                        }
                    }

                    this.description.push("Line item updated from " + prevItemNumber + " to " + data.itemNumber);
                }
                else {
                    result.forEach(function (value) {
                        value['numberOfResources'] = 1;
                    });
                    this.clientPriceGuideDetails.push(...result);
                    this.gridData = process(this.clientPriceGuideDetails, this.state);
                }
            }

            this.calculateImpactedAmount();
        });
    }

    public conditionalSplitShiftTemplateDisplay(dataItem: any) {
        return dataItem.splitShiftDetails?.length > 0;
    }

    createFormGroup(dataItem) {
        const inputDates = this.getValidInputDates(dataItem);

        this.formGroup = new UntypedFormGroup({});
        this.formGroup.addControl('rosterStart', new UntypedFormControl(inputDates['rosterStart']));
        this.formGroup.addControl('rosterFinish', new UntypedFormControl(inputDates['rosterFinish']));
        this.formGroup.addControl('quantity', new UntypedFormControl({ value: dataItem.shiftTypeId === this.shiftTypes.travel?  dataItem.travelDistance : dataItem.quantity, disabled: true }, Validators.min(0)));

        if (!dataItem.isShiftStartEditable || this.isSplitShiftsAvailable) {
            this.formGroup.get('rosterStart').disable();
        }
        if (!dataItem.isShiftEndEditable || this.isSplitShiftsAvailable) {
            this.formGroup.get('rosterFinish').disable();
        }

        if (dataItem.shiftTypeId !== this.shiftTypes.travel && (dataItem.travelDistance || dataItem.isAddTravel)) {
            this.formGroup.addControl('travelDistance', new UntypedFormControl(dataItem.travelDistance, [Validators.required, Validators.pattern(RegX.NINE_TWO_AMOUNT_PATTERN)]));
        }
        return this.formGroup;
    }

    private closeEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.formGroup = undefined;
    }

    public assignValues(target: any, source: any): void {
        Object.assign(target, source);
    }

    public calculateBillingAmountOfSplits(parentItem: any) {
        const self = this;
        if (parentItem.splitShiftDetails && parentItem.splitShiftDetails.length > 0) {
            let totalAmount = 0;
            let totalKm = 0;
            _.each(parentItem.splitShiftDetails, function (split) {
                totalAmount += self.calculateShiftBilling(split, self.clientTypeId);
                if (split.isAddTravel && split.travelDistance !== undefined) {
                    totalKm += split.travelDistance;
                }

            });
            parentItem.billingAmount = totalAmount;
            if (totalKm > 0) parentItem.travelDistance = totalKm;
            return totalAmount;
        }
        else {
            return parentItem.billingAmount;
        }
    }

    public saveHandler({ sender, rowIndex, formGroup, isNew, dataItem }: SaveEvent, parentItem: any) {

        let self = this;
        const formValues = formGroup.getRawValue();
        const formattedDates = this.getFormattedDisplayDates(formValues);
        const isRosterStartUpdated = formGroup.get('rosterStart')?.dirty;
        const isRosterFinishUpdated = formGroup.get('rosterFinish')?.dirty;

        let [valid, message] = this.validateBoundaryInputs(formattedDates, rowIndex, isRosterStartUpdated, isRosterFinishUpdated, this.clientPriceGuideDetails, dataItem["shiftTypeId"], this.clientTypeId);

        var isInputsValid = valid;

        if (isInputsValid) {
            if (formValues['rosterStart'] && formValues['rosterFinish']) {
                formGroup.value['rosterStart'] = formattedDates['rosterStart'];
                formGroup.value['rosterFinish'] = formattedDates['rosterFinish'];
            }

            const isSuccessful = this.injectSleepoverShift(dataItem, formGroup.value, rowIndex);

            if (isSuccessful) {
                this.updateAdjacentShiftBoundary(formGroup.value, { rowIndex: rowIndex, dataItem: dataItem, updatedFields: { isRosterStartUpdated: isRosterStartUpdated, isRosterFininshUpdated: isRosterFinishUpdated }, clientBillingDetails: this.clientPriceGuideDetails }, this.clientTypeId);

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

                this.isShiftUpdated = true;
                this.calculateImpactedAmount();
                sender.closeRow(rowIndex);

            }
        }
        else {
            sender.closeRow(rowIndex);
            this.notificationService.error(message);
        }
    }

    validateBoundaryInputs(data: any, rowIndex,
        isRosterStartUpdated,
        isRosterFinishUpdated,
        clientBillingDetails: any, shiftTypeId: any, clientTypeId: number): [boolean, string] {

        const currentValues = this.orginalPriceGuideDetails.find(r => r.shiftTypeId == shiftTypeId);


        const valid = true;

        if (isRosterFinishUpdated) {

            if (data['rosterFinish'] < data['rosterStart']) {
                return [
                    false,
                    "Roaster finish date can not be less than to the start date"
                ];
            }

            // if (data['rosterFinish'] > this.selectedShift.actualEnd) {
            //     return false;
            // }

            if (currentValues) {
                //Only a maximum of four hours can be changed.
                let prevEnd = moment(currentValues.rosterFinish);
                let newEnd = moment(data['rosterFinish']);
                let timeGap = moment.duration(newEnd.diff(prevEnd));
                let timeGapInHours = timeGap.asHours();

                if (Math.abs(timeGapInHours) > 4) {

                    return [
                        false,
                        "Adjusted quantity should not exceed 4 hours"
                    ];
                }
            }

            const followingRowIndex = rowIndex + 1;
            const maxBoundaryAllowed = moment(new Date(data['rosterFinish']).setHours(7, 0, 0, 0)).utcOffset(0, true).format();

            const followingRow = clientBillingDetails[followingRowIndex];

            if (clientTypeId == ClientTypes.ndis && shiftTypeId == EventScheduleShiftTypes.Sleepover) {
                if (data['rosterFinish'] > maxBoundaryAllowed) {
                    return [
                        false,
                        "Invalid Roster Finish date"
                    ];
                }
            }
            else {
                if (followingRow && (data['rosterFinish'] > followingRow['rosterFinish'])) {
                    return [
                        false,
                        "Invalid Roster finish date"
                    ];
                }
            }
        }
        if (isRosterStartUpdated) {
            //check if larger than roster finish
            if (data['rosterFinish'] < data['rosterStart']) {
                return [
                    false,
                    "Roaster finish date can not be less than to the start date"
                ];
            }

            // if (data['rosterStart'] < this.selectedShift.actualStart) {
            //     return false;
            // }

            if (currentValues) {
                //Only a maximum of four hours can be changed.
                let prevStart = moment(currentValues.rosterStart);
                let newStart = moment(data['rosterStart']);
                let timeGap = moment.duration(newStart.diff(prevStart));
                let timeGapInHours = timeGap.asHours();

                if (Math.abs(timeGapInHours) > 4) {
                    return [
                        false,
                        "Adjusted quantity should not exceed 4 hours"
                    ];
                }
            }

            const precedingRowIndex = rowIndex - 1;
            const precedingRow = clientBillingDetails[precedingRowIndex];
            if (precedingRow && (data['rosterStart'] < precedingRow['rosterStart'])) {
                return [
                    false,
                    "Invalid Roster start date"
                ];
            }
        }
        return [
            true,
            ""
        ];
    }

    toggleRadioBtns(event) {

        if (event.value === "del") {
            const isInputsValid = this.validateDelete();

            if (isInputsValid) {
                this.isDeleteChecked = true;
                let message = "To continue, click the confirm button, and the entire shift will be deleted";
                this.showConfirmationDialog(message, true);
            }
        } else {

            this.isDeleteChecked = false;
            this.isDeleteConfirmed = false;
            this.clearValues('shiftRadioSelected');
        }
    }

    showConfirmationDialog(message: string, isDeletion: boolean) {
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, {
            data: {
                message: message,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {

            if (result === true) {

                if (this.isDeleteChecked) {
                    this.isDeleteConfirmed = true;
                    this.deleteShift();
                } else {
                    this.saveShiftAdjustment('DurationPricePoint');
                }
            } else {
                if (this.isDeleteChecked) {
                    this.isDeleteChecked = false;
                }
            }

        });
    }

    onBillingTemplateChange(data: any) {

        if (data == 0) {
            this.getShiftDeatils(this.selectedShift.eventScheduleId);
        } else {

            this.isShiftUpdated = true;
            this.newBillingAmount = 0;
            this.shiftImpactedAmount = 0;
            let formData = this.amendmentRequestformGroup.getRawValue();
            this.getAlteredPriceGuideList(formData);
        }
    }

    clearBillingData() {
        this.clientPriceGuideDetails = [];
        this.gridData = process(this.clientPriceGuideDetails, this.state);
    }

    private getAlteredPriceGuideList(formData: any) {

        const startDate = moment(this.selectedShift.actualEventScheduleStart).utcOffset(0, true).format();
        const finishDate = moment(this.selectedShift.actualEventScheduleEnd).utcOffset(0, true).format(); 

        this.blockUIService.startBlockUILoader();
        const url = this.config.rosterController + this.config.getAlteredPriceGuideList;
        const params = {
            clientAmendmentRequestDetails: { clientAmendmentPriceGuideDetails: null }
            , startDate: startDate
            , finishDate: finishDate
            , clientTypeId: this.clientTypeId
            , stateName: this.stateName
            , suburbName: this.suburbName
            , eventClients: [{ id: this.ClientEvent.eventScheduleClientId, clientBillingtemplateId: this.ClientEvent.clientBillingtemplateId, userId: this.ClientEvent.clientId }]
            , IsAlreadyAssigned: true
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
                                    this.clientPriceGuideDetails = response.eventValidClients[0].clientBillingDetails;
                                    this.gridData = process(this.clientPriceGuideDetails, this.state);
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
        // }
    }

    onShiftAdjustmentSubmit() {

        //Delete entire shift
        if (this.isDeleteChecked && this.isDeleteConfirmed) {

            this.saveShiftAdjustment('Delete');

        } else { // DurationPricepoint adjustment

            const isValid = this.validateShfitAdjustmentCreation();


            if (isValid) {
                let message = "Are you  want to add this Adjustment?";

                let dollarUS2 = Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    useGrouping: true,
                });

                if (this.isCredit) {
                    message = message + " You will be credited " + dollarUS2.format(Math.abs(this.shiftImpactedAmount)) + " to client funds.";

                } else if (!this.isCredit && this.shiftImpactedAmount > 0) {
                    message = message + " You will be debited " + dollarUS2.format(Math.abs(this.shiftImpactedAmount)) + " to client funds.";

                }

                this.showConfirmationDialog(message, false);
            }
        }
    }
    resetClientBillingForm() {
        this.billingAdjustmentImapactedAmount = 0;
        this.clientBillingForm.enable();
        this.dacvDisabled = false;
        this.eachdDisabled = false;
        this.oefsDisabled = false;
        this.isSaveDisabled = true;
        this.getClientAmendmentRequestDetails();
    }

    resetShiftAdjustmentForm() {

        this.shiftAdjustmentForm.reset();
        this.previousBillingAmount = 0;
        this.newBillingAmount = 0;
        this.shiftImpactedAmount = 0;
        this.isCredit = false;
        this.isDeleteChecked = false;
        this.isDeleteConfirmed = false;
        this.isShiftUpdated = false;
        this.selectedShift = null;
        this.approvedShifts = [];
        this.clientPriceGuideDetails = [];
        this.gridData = process(this.clientPriceGuideDetails, this.state);
    }

    public numberOnly(event) {
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode !== 46) {
            return false;
        }
        return true;
    }

    conditionalSubsidyValidator(control: UntypedFormControl): { [key: string]: any } | null {
        const dependentControlValue = control.parent?.get('subsidyReduction')?.value;
        if (dependentControlValue) {
          return Validators.required(control);
        }
        if (dependentControlValue == 0) {
            return Validators.required(control);
        }
        return null;
    }

    conditionalItfValidator(control: UntypedFormControl): { [key: string]: any } | null {
        const dependentControlValue = control.parent?.get('itfReduction')?.value;
        if (dependentControlValue) {
          return Validators.required(control);
        }
        if (dependentControlValue == 0) {
            return Validators.required(control);
        }
        return null;
    }
}