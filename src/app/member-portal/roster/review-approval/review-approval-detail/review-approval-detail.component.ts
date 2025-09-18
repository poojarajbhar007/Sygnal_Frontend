import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import * as _ from 'underscore';
import { GridDataResult, CancelEvent as CancelEventGrid, SaveEvent as GridSaveEvent } from '@progress/kendo-angular-grid';
import { TabStripComponent, TabStripScrollableSettings } from '@progress/kendo-angular-layout';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { NgxPermissionsService } from "ngx-permissions";
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import moment from 'moment';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { Constants } from 'src/shared/constants/constant';
import { LineItemAddDialogComponent } from '../../components/line-item-add-dialog/line-item-add-dialog.component';
import { ClientTypes, EventScheduleStatus } from '../../roster-view/base-components/scheduler/constants';
import { AgedCarePricingData, ICarePricingData, NDISPricingData, PrivatePricingData } from '../../components/models/pricing-item-details.model';
import { ShiftPublishConfirmationDialogComponent } from '../../roster-view/base-components/scheduler/shift-publish-confirmation-dialog/shift-publish-confirmation-dialog.component';
import { ResourceAmendmentRequestComponent } from '../../resource-amendment-request/resource-amendment-request.component';
import { PermissionList } from "src/shared/models/PermissionList.model";
import { CancelShiftDialogComponent } from './cancel-shift-dialog/cancel-shift-dialog.component';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';


export class DynamicForm {

    eventScheduleResourceId: number;
    form: UntypedFormGroup;
}

export class DynamicClientForm {

    eventScheduleClientId: number;
    clientForm: UntypedFormGroup;
}

@Component({
    selector: 'app-review-approval-detail',
    templateUrl: './review-approval-detail.component.html',
    styleUrls: ['./review-approval-detail.component.scss']
})

export class ReviewApprovalDetailComponent implements OnInit {

    @ViewChild(ResourceAmendmentRequestComponent) resourceAmendmentRequestComponent: ResourceAmendmentRequestComponent;
    @ViewChild('tabstrip') public tabstrip: TabStripComponent;
    public settings: TabStripScrollableSettings = {
        prevButtonIcon: 'fa fa-arrow-circle-left', // FontAwesome icon
        nextButtonIcon: 'fa fa-arrow-circle-right' // Kendo UI icon
    };
    public tabstripWidth = "";
    public panelOpenState: boolean = true;
    public billingContacts = [];
    public gridData: any[] = [];
    public shiftId: number;
    public headerDetails: any;
    public resourceAmendments: any[];
    public clientAmendments: any[];
    public filteredClientBillingTemplates: any[];
    public clients = [];
    public resources = [];
    public clientImageUrl: string = "../../../../assets/images/default-user.jpg";
    public resourceImageUrl: string = "../../../../assets/images/default-user.jpg";
    public shiftManagerImageUrl: string = "../../../../assets/images/default-user.jpg";
    public payrollFormArray: DynamicForm[] = [];
    public languageFile: any;
    public amendmentRequestId: number = 0;
    public payrollDetails: any[] = [];
    public resourceAmendment: any;
    public payrollBreakdownTemplateId: number;
    private mapUrlBase = 'https://www.google.com/maps/search/?api=1&query=';
    public visible: boolean = false;
    public ReadMore: boolean = true;
    public clientFormArray: DynamicClientForm[] = [];
    public clientBillingTemplates: any[];
    public clientBillingContacts: any[];
    public editMode: boolean = false;
    public clientAmendmentObject: any;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public isBillableShift: boolean =false;
    public billableShiftTypeId: Number;
    public isAllowToProceedClientBillingApproval = false;
    public showProceedClientBillingApprovalButton = true;
    public isAllowCompleteApproval = false;
    public selectedShiftsToBeApproved: any[] = [];
    public selectedResourcesToBeApproved: any[] = [];
    public selectedClientsToBeApproved: any[] = [];
    public selectedLineItemsToBeApproved: any[] = [];
    public isShiftApprovalAllowed: boolean = true;
    public eventScheduleStatus = EventScheduleStatus;
    public clientTypes = ClientTypes;
    public isShiftCancelled: boolean = false;
    public eventScheduleId: number = 0;
    public cancellationReason: any;
    public reasons = [];
    public shiftApprovedOrCancelledDateTIme: any;
    public shiftApprovedOrCancelledBy: any;
    
    public localAmendedStartDate : any;
    public localAmendedFinishDate : any;
    public amendedStartDate:any[] = [];
    public amendedEndDate:any[] = [];
    public eventScheduleStart : any;
    public eventScheduleEnd : any;
    public actualTravelDistance:any[] =[];
    public isSaved : boolean = false;
    isApprovedResourceAmmendment: boolean=false;

    constructor(private route: ActivatedRoute,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public formBuilder: UntypedFormBuilder,
        private dialog: MatDialog,
        private cancelShiftDialog: MatDialog,
        private rosterDialogComponent: MatDialog,
        private router: Router,
        private permissionsService: NgxPermissionsService
    ) {
        this.shiftId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.reasons = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CANCELLATION_REASON }) as IReferenceData[];
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.getRosterApprovalHeaderDetailsByShiftId();
        this.isShiftApprovalAllowed = this.permissionsService.getPermission(PermissionList.ShiftApproval) ? true : false;
    }

    public getRosterApprovalHeaderDetailsByShiftId(isShiftCancelled: boolean = false) {
        this.blockUIService.startBlockUILoader();
        const url: string = this.configs.rosterController + this.configs.getRosterApprovalHeaderDetailsByShiftId;
        var id: number = this.shiftId;
        this.dataService.getAllByGet<any>(url, { id })
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {

                        this.getEventsAllResourceClientsDetailsByShiftId(isShiftCancelled);
                        this.headerDetails = data.returnObject;

                        if (this.headerDetails?.clients != null && this.headerDetails?.clients.length > 0) {
                            this.clients = this.headerDetails.clients.map(r => r.firstName + ' ' + r.lastName);
                            this.clientImageUrl = this.headerDetails.clients[0].imageUrl ? this.headerDetails.clients[0].imageUrl : this.clientImageUrl;
                        }

                        if (this.headerDetails?.resources != null && this.headerDetails?.resources.length > 0) {
                            this.resources = this.headerDetails.resources.map(r => r.firstName + ' ' + r.lastName);
                            this.resourceImageUrl = this.headerDetails.resources[0].imageUrl ? this.headerDetails.resources[0].imageUrl : this.resourceImageUrl;
                        }
                        this.shiftManagerImageUrl = this.headerDetails?.shifManager?.imageUrl ? this.headerDetails.shifManager.imageUrl : this.shiftManagerImageUrl;

                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            })
    }

    public getEventsAllResourceClientsDetailsByShiftId(isShiftCancelled:boolean) {
        this.blockUIService.startBlockUILoader();
        const url: string = this.configs.rosterController + this.configs.getEventsAllResourceClientsDetailsByShiftId;
        var id: number = this.shiftId;
        this.dataService.getAllByGet<any>(url, { id })
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if (isShiftCancelled) {
                            this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ShiftCancelledSucessFully.replace('{0}', moment(this.headerDetails?.eventScheduleStartDate).format(Constants.TIME_FMT_AM_PM)).replace('{1}', moment(this.headerDetails?.eventScheduleStartDate).format(Constants.DATE_FILTER_FMT)).replace('{2}', data.returnObject.cancelledShiftDetails.cancelledBy).replace('{3}', data.returnObject.cancelledShiftDetails.reason), title: this.languageFile.default.Shared.ToastrMessages.Title.SuccessfullyCancelled });
                        }
                        this.resourceAmendments = data.returnObject.resourceAmendments;
                        this.isBillableShift= data.returnObject.isBillableShift;
                        this.billableShiftTypeId = data.returnObject.billableShiftTypeId;
                        this.setAmendedData();
                        var stillUtc = moment.utc(data.returnObject.shiftApprovedOrCancelledDateTIme).toDate();
                        this.shiftApprovedOrCancelledDateTIme = moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
                        this.shiftApprovedOrCancelledBy = data.returnObject.shiftApprovedOrCancelledBy;
                        // ShiftResourceAllocationApprove => 9                      
                        // ResourceAmendmentApprove => 15
                        // ManualClockedOut => 28
                        var approvedResources = this.resourceAmendments.filter(r =>                         
                               r.resourceStatusId == 9
                            || r.resourceStatusId == 15
                            || r.resourceStatusId == 28
                            || r.resourceStatusId == 50
                             || r.resourceStatusId == 51);

                        if (approvedResources.length == this.resourceAmendments.length) {
                            this.isAllowToProceedClientBillingApproval = true;
                        }

                        if (this.headerDetails.eventScheduleStatusId === 13) {
                            this.showProceedClientBillingApprovalButton = false;

                        }

                        if (data?.returnObject?.clientAmendments?.length > 0) {
                            let boolVals = [];
                            data.returnObject.clientAmendments.forEach(element => {
                                let priceGuideDetail = null;
                                if (ClientTypes.NDIS === element.clientTypeId) {
                                    priceGuideDetail = element.clientAmendmentPriceGuideDetails
                                }
                                else if (ClientTypes.AgedCare === element.clientTypeId) {
                                    priceGuideDetail = element.clientAmendmentAgedCarePriceGuideDetails;
                                }
                                else if (ClientTypes.ICare === element.clientTypeId) {
                                    priceGuideDetail = element.clientAmendmentICarePriceGuideDetails;
                                }
                                else if (ClientTypes.Private === element.clientTypeId) {
                                    priceGuideDetail = element?.clientAmendmentPrivatePriceGuideDetails;
                                }
                                if(priceGuideDetail?.every(val => val.id > 0) && element?.clientStatusId === 21) {
                                    boolVals.push(true);
                                }
                            });
                            if(boolVals.length > 0 && boolVals.every(val => val === true)) {
                                this.isAllowCompleteApproval = true;
                            } else {
                                this.isAllowCompleteApproval = false;
                            }
                        }
                        this.generateFormList();
                        this.eventScheduleId = data.returnObject.eventScheduleId;
                        this.cancellationReason = {
                            reason: data.returnObject?.cancelledShiftDetails?.reason ? data.returnObject.cancelledShiftDetails.reason : null,
                            cancelledBy: data.returnObject?.cancelledShiftDetails?.cancelledBy ? data.returnObject.cancelledShiftDetails.cancelledBy : null,
                            cancelledDate: data.returnObject?.cancelledShiftDetails?.cancelledDate ? moment.utc(data.returnObject.cancelledShiftDetails.cancelledDate).local().format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT) : null,
                            cancelledTime: data.returnObject?.cancelledShiftDetails?.cancelledDate ? moment.utc(data.returnObject.cancelledShiftDetails.cancelledDate).local().format(Constants.TIME_FMT_AM_PM) : null
                        };
                        this.clientAmendments = data.returnObject.clientAmendments;
                        this.filteredClientBillingTemplates=data.returnObject.subsidiaryBillingTemplates;
                        this.eventScheduleEnd = this.clientAmendments[0].actualEventScheduleEnd;
                        this.eventScheduleStart = this.clientAmendments[0].actualEventScheduleStart;
                        if (this.clientAmendments.length == 1) {
                            this.localAmendedFinishDate = this.clientAmendments[0].localAmendedFinishDate;
                            this.localAmendedStartDate = this.clientAmendments[0].localAmendedStartDate;
                        }
                        this.clientBillingTemplates = data.returnObject.clientAmendments[0]?.referenceData;
                        this.clientAmendments.forEach(x => {
                            if (x.clientApprovedOrCancelledBy?.length > 0) {
                                this.isSaved = true
                            }
                        });
                        this.generateFormList();
                        if (this.clientAmendments.length > 0) {
                            this.generateClientFormList(this.clientAmendments);
                            this.retrieveClientContacts(data.returnObject.clientAmendments[0]?.clientId);
                        }
                        // var sds = 1;
                        if((this.isApprovedResourceAmmendment && this.isAllowToProceedClientBillingApproval && this.showProceedClientBillingApprovalButton) || data.returnObject.isBillableShift){
                            this.proceedClientBillingApproval();
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            })
    }

    clientAmendmentSaved() {
        this.getRosterApprovalHeaderDetailsByShiftId();
    }

    generateFormList() {

        this.resourceAmendments.forEach(r => {

            var form = this.formBuilder.group({});
            form.addControl("start", new UntypedFormControl(moment
                .utc(new Date(r.actualEventScheduleStartDate).toISOString())
                .toDate(), Validators.required));
            form.addControl("end", new UntypedFormControl(moment
                .utc(new Date(r.actualEventScheduleEndDate).toISOString())
                .toDate(), Validators.required));

            let scheduleDuration = this.getScheduleDuration(
                r.actualEventScheduleStartDate,
                r.actualEventScheduleEndDate
            );

            form.addControl('duration', new UntypedFormControl(scheduleDuration, Validators.required));
            form.addControl("approvedkm", new UntypedFormControl(r.actualTravelDistance, Validators.required));
            form.addControl("isMealBreak", new UntypedFormControl(r.isMealBreak));
            form.addControl("mealBreakDuration", new UntypedFormControl(r.mealBreakDuration));


            this.payrollFormArray.push({
                eventScheduleResourceId: r.eventScheduleResourceId,
                form: form

            })

            r.clientTypeId = this.headerDetails?.clientTypeId;

            r.isOverride = moment(r.actualEventScheduleEndDate).format(Constants.DATE_TIME_FMT_OVERRIDE) > moment().format(Constants.DATE_TIME_FMT_OVERRIDE) ? false : true;

            // ShiftResourceAllocationReview => 4,
            // ShiftResourceAllocationApprove => 9       
            // ResourceAmendmentApprove => 15
            // ManualClockedOut => 28
            r.isApproved = (
                r.resourceStatusId == 4
                || r.resourceStatusId == 9
                || r.resourceStatusId == 15
                || r.resourceStatusId == 28) ? true : false;
            r.isManualClockOut = r.isManualClockOut;

        });
    }

    getForm(eventScheduleResourceId: number) {

        return this.payrollFormArray.find(r => r.eventScheduleResourceId == eventScheduleResourceId).form;
    }

    getFormControl(eventScheduleResourceId: number, control: string) {

        return this.payrollFormArray.find(r => r.eventScheduleResourceId == eventScheduleResourceId).form.controls[control];
    }

    onDateChange(eventScheduleResourceId: number): void {

        var form = this.payrollFormArray.find(r => r.eventScheduleResourceId == eventScheduleResourceId).form;

        let scheduleDuration = this.getScheduleDuration(
            form.get("start").value,
            form.get("end").value
        );

        form.get("duration").patchValue(scheduleDuration);

    }

    getScheduleDuration(start: any, end: any) {
        if (start && end) {
            let now = moment(start);
            let end1 = moment(end);
            let duration = moment.duration(end1.diff(now));
            let formattedDuration = Math.floor(duration.asHours()) + moment.utc(duration.asMilliseconds()).format(":mm");
            return formattedDuration;
        }
        else
            return '';
    }

    previousTab() {
        this.tabstrip.selectTab(0);
    }

    showResourceAmendmentConfirmationDialog() {
        this.resourceAmendmentRequestComponent.getUserConfirmation(true);
    }

    onResourceAmendmentSave(resourceAmendment: any) {
        this.resourceAmendmentRequestComponent.saveAmendmentRequestReviewedDetails(false);
    }

    bindResourceAmendmentSaveData(isApproved: boolean, isOverride: boolean, saveData: any) {

        let resourceAmendmentRequest = {};

        resourceAmendmentRequest['id'] = "0";
        resourceAmendmentRequest['clientTypeId'] = this.headerDetails.clientTypeId;
        resourceAmendmentRequest['eventScheduleResourceId'] = this.resourceAmendment.eventScheduleResourceId;
        resourceAmendmentRequest['actualStartDate'] = moment(saveData['start']).utcOffset(0, true).format();
        resourceAmendmentRequest['actualFinishDate'] = moment(saveData['end']).utcOffset(0, true).format();
        resourceAmendmentRequest['actualFinishDate'] = moment(saveData['end']).utcOffset(0, true).format();
        resourceAmendmentRequest['actualTravelDistance'] = saveData['approvedkm'];
        resourceAmendmentRequest['isMealBreak'] = saveData['isMealBreak'];
        resourceAmendmentRequest['mealBreakDuration'] = saveData['mealBreakDuration'];
        resourceAmendmentRequest['isMoveOn'] = false;
        resourceAmendmentRequest['expenses'] = [];
        resourceAmendmentRequest['resourceRequestedSleepoverForClients'] = [];
        resourceAmendmentRequest['destinations'] = [];
        resourceAmendmentRequest['isApproved'] = isApproved;
        resourceAmendmentRequest['isOverride'] = isOverride;
        resourceAmendmentRequest['eventScheduleResourcePayrollDetails'] = this.resourceAmendment.eventScheduleResourcePayrollDetails;;
        resourceAmendmentRequest['eventSchedulePayrollTemplateId'] = this.resourceAmendment.payrollTemplateId;

        let resourceAmendmentBulkSubmissionDetails = {};

        resourceAmendmentBulkSubmissionDetails['isResourceAdjustment'] = false;
        resourceAmendmentBulkSubmissionDetails['resourceAmendmentRequestDetails'] = [resourceAmendmentRequest];

        let bulkDataObj = {};

        bulkDataObj['eventSchedulesResources'] = [this.resourceAmendment.eventScheduleResourceId];
        bulkDataObj['resourceAmendmentBulkSubmissionDetails'] = resourceAmendmentBulkSubmissionDetails;

        return bulkDataObj;
    }

    saveResourceAmendment(isApproved: boolean, isOverride: boolean, form: UntypedFormGroup) {

        const saveData = form.getRawValue();
        if (saveData['end'] < saveData['start']) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
        }
        else {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.rosterController + 'EventScheduleResourceBulkApprove';
            const params = this.bindResourceAmendmentSaveData(isApproved, isOverride, saveData);
            this.dataService.add<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const error = data.isError;
                            if (!error) {
                                this.getRosterApprovalHeaderDetailsByShiftId();
                                if (isApproved) {
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ApproveMessage, title: "" });
                                } else {
                                    this.notificationService.sucess();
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

    refreshDetails() {
        this.getRosterApprovalHeaderDetailsByShiftId();
    }

    validateResourceAmendment(form: UntypedFormGroup): boolean {

        if (form.get("end").value < form.get("start").value) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            return false;
        }

        if (form.get("isMealBreak").value && (form.get("mealBreakDuration").value === undefined || form.get("mealBreakDuration").value === null || form.get("mealBreakDuration").value === 0)) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ResourceAmendmentRequest.MealBreakErrorMsg);
            return false;
        }
        return form.valid;
    }

    editShift() {
    }

    viewLocation(address: string) {

        window.open(this.mapUrlBase + address, "_blank");
    }

    getUserConfirmationForComplete() {

        const params = this.bindData();

        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: `Are you sure you want to complete?`,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result === true) {

                this.validateBeforeCompletApproval(params);
            }
        });

    }

    bindData() {
        let shifts = [];
        let resources = [];
        let clients = [];
        let lineItems = [];

        shifts.push(this.shiftId);

        _.each(this.resourceAmendments, function (resource) {
            resources.push(resource.eventScheduleResourceId);
        })

        //-- need to check in Billing
        _.each(this.selectedClientsToBeApproved, function (client) {
            clients.push(client.eventScheduleClientId);
        })
        _.each(this.selectedLineItemsToBeApproved, function (lineItem) {
            lineItems.push({ eventScheduleClientAmendedBillingId: lineItem.eventScheduleClientAmendedBillingId, eventScheduleClientBillingId: lineItem.eventScheduleClientBillingId });
        })
        //-----------------
        return { eventSchedules: shifts, eventSchedulesResources: resources, eventSchedulesClients: clients, evenScheduleBillingItems: lineItems };
    }

    validateBeforeCompletApproval(requestPayload: any) {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'IsEventSchedulesApprovalApproved';
        this.dataService.getAllByPost<any>(url, requestPayload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (response.isConflictFree) {
                            this.approveShifts(requestPayload);
                        }
                        else {
                            if (response.isApprovalBeAllowed) {
                                const dialogRef = this.rosterDialogComponent.open(ShiftPublishConfirmationDialogComponent, { disableClose: true, width: "430px", panelClass: "hcc-cd" });
                                dialogRef.componentInstance.statement1 = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ResourceConflictWarning;
                                dialogRef.componentInstance.statement2 = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ResourceConflictProceedMsg;
                                dialogRef.afterClosed().toPromise().then((res) => {
                                    if (res) {
                                        this.approveShifts(requestPayload);
                                    }
                                });
                            }
                            else {
                                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.EventScheduleApprovalTerminationMsg);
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

    approveShifts(requestPayload: any) {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'EventScheduleBulkApprove';

        let request = {};
        request['eventSchedules'] = requestPayload.eventSchedules;

        this.dataService.add<any>(url, request)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ApproveMessage, title: "" });
                        this.router.navigate(['./dashboard/roster/roster-review-approval']);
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

    onTabSelect(event) {
        this.setAmendedData();
    }

    proceedClientBillingApproval() {
        this.setAmendedData();
    }

    resourceAmmendmentApproved(event){
        this.isApprovedResourceAmmendment=true;
    }

    onclick() {
        this.ReadMore = !this.ReadMore; //not equal to condition
        this.visible = !this.visible
    }

    generateClientFormList(clientAmendments: any) {
        clientAmendments?.forEach(c => {

            var clientform = this.formBuilder.group({});
            clientform.addControl("start", new UntypedFormControl(moment
                .utc(new Date(c.actualEventScheduleStart).toISOString())
                .toDate(), Validators.required));

            clientform.addControl("end", new UntypedFormControl(moment
                .utc(new Date(c.actualEventScheduleEnd).toISOString())
                .toDate(), Validators.required));
            
            var priceGuideDetails;
            if (ClientTypes.NDIS === c.clientTypeId) {
                priceGuideDetails = c.clientAmendmentPriceGuideDetails;
            }
            else if (ClientTypes.AgedCare === c.clientTypeId) {
                priceGuideDetails = c.clientAmendmentAgedCarePriceGuideDetails;
            }
            else if (ClientTypes.ICare === c.clientTypeId) {
                priceGuideDetails = c.clientAmendmentICarePriceGuideDetails;
            }
            else if (ClientTypes.Private === c.clientTypeId) {
                priceGuideDetails = c.clientAmendmentPrivatePriceGuideDetails;
            }

            const debtorId = priceGuideDetails[0]?.splitShiftDetails[0]?.debtorId ? priceGuideDetails[0].splitShiftDetails[0].debtorId : priceGuideDetails[0].debtorId;
            const travelDistance = priceGuideDetails[0]?.splitShiftDetails[0]?.travelDistance ? priceGuideDetails[0].splitShiftDetails[0].travelDistance : priceGuideDetails[0].travelDistance;

            clientform.addControl('clientBillingtemplateId', new UntypedFormControl(c.clientBillingtemplateId.toString(), Validators.required))
            
            clientform.addControl('debtorId', new UntypedFormControl(debtorId, Validators.required));

            clientform.addControl("approvedkm", new UntypedFormControl(travelDistance, Validators.required));
            if (priceGuideDetails && priceGuideDetails.length > 0) {
                priceGuideDetails.forEach((priceGuideDetail: any) => {
                    if (priceGuideDetail.splitShiftDetails && priceGuideDetail.splitShiftDetails.length > 0) {
                        priceGuideDetail.splitShiftDetails.forEach((splitShift: any) => {
                            const rosterStart = moment.utc(new Date(splitShift.rosterStart).toISOString()).toDate();
                            const rosterFinish = moment.utc(new Date(splitShift.rosterFinish).toISOString()).toDate();
                            this.gridData.push({
                                shift: splitShift.shiftTypeName,
                                rosterStart: rosterStart,
                                rosterEnd: rosterFinish,
                                lineItemId: splitShift.lineItemId,
                                rate: splitShift.baseRate,
                                quantity: splitShift.quantity,
                                billedAmount: splitShift.billingAmount,
                                shiftTypeId: splitShift.shiftTypeId,
                                debtorId: splitShift.debtorId,
                                debtor: splitShift.debtor,
                                eventScheduleClientId: c.eventScheduleClientId,
                                clientTypeId: c.clientTypeId,
                                billingDetailId: splitShift.billingDetailId
                            });
                        });
                    }
                });
            }

            this.clientFormArray.push({
                eventScheduleClientId: c.eventScheduleClientId,
                clientForm: clientform
            })
        });
    }

    getClientForm(eventScheduleClientId: number) {
        return this.clientFormArray.find(c => c.eventScheduleClientId === eventScheduleClientId).clientForm;
    }

    getClientFormControl(eventScheduleClientId: number, control: string) {
        return this.clientFormArray.find(v => v.eventScheduleClientId == eventScheduleClientId).clientForm.controls[control];
    }

    onClientDateChange(eventScheduleClientId: number): void {

        var clientform = this.clientFormArray.find(c => c.eventScheduleClientId == eventScheduleClientId).clientForm;

        let scheduleDuration = this.getScheduleDuration(
            clientform.get("start").value,
            clientform.get("end").value
        );

        clientform.get("duration").patchValue(scheduleDuration);
    }

    retrieveClientContacts(clientId: number) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.rosterController + 'GetDebtorsByClientId';
        const params = { clientId: clientId };
        this.dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.clientBillingContacts = data.returnObject;
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    onShiftDateChange(eventScheduleResourceId: number, field: string, newValue: any): void {
        const dataItem = this.gridData.find((item) => item.eventScheduleResourceId === eventScheduleResourceId);
        if (dataItem) {
            dataItem[field] = newValue;
        }
    }

    addPricingGuide(data: any) {
        const clientType = this.clientAmendments[0]?.clientTypeId
        const dialogRef = this.rosterDialogComponent.open(
            LineItemAddDialogComponent,
            {
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            }
        );
        dialogRef.componentInstance.clientId = this.clientAmendments[0]?.clientId;
        dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
        dialogRef.componentInstance.debtorId = data.debtorId;
        dialogRef.componentInstance.debtor = data.debtor;
        dialogRef.componentInstance.eventScheduleClientId = data.eventScheduleClientId;
        dialogRef.componentInstance.clientTypeId = data.clientTypeId;
        dialogRef.componentInstance.existingLineItems = [data];
        dialogRef.componentInstance.startDate = moment(
            data.rosterStart
        )
            .utcOffset(0, true)
            .format();
        dialogRef.componentInstance.endDate = moment(
            data.rosterEnd
        )
            .utcOffset(0, true)
            .format();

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
                if (lineItem.debtorId) {
                    data.agreementPaymentMethodId = lineItem.agreementPaymentMethodId;
                } else {
                    data.agreementPaymentMethodId = null;
                }
                data.isHaveConflict = false;
                const dataItem = this.gridData.find((item) => item.billingDetailId === data.billingDetailId);
                if (dataItem) {
                    dataItem["lineItemId"] = result[0].lineItemId;
                    dataItem["rate"] = result[0].baseRate;
                    dataItem["billedAmount"] = result[0].baseRate * dataItem["quantity"];
                }
            }
        });
    }

    showClientAmendmentConfirmationDialog(clientAmendment: any) {

        var form = this.clientFormArray.find(c => c.eventScheduleClientId == clientAmendment.eventScheduleClientId).clientForm;

        if (this.validateClientAmendment(form)) {

            const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                data: {
                    message: `Are you sure you want to approve?`,
                    buttonOne: "Confirm",
                    buttonTwo: "Cancel"
                },
            });

            dialogRef.afterClosed().toPromise().then((result) => {
                if (result === true) {

                    this.clientAmendmentObject = clientAmendment;
                    this.payrollDetails = clientAmendment.eventScheduleResourcePayrollDetails;
                    this.payrollBreakdownTemplateId = clientAmendment.payrollTemplateId;

                    this.saveClientAmendment(true, form);
                }
            });
        }
    }

    validateClientAmendment(form: UntypedFormGroup): boolean {

        if (form.get("end").value < form.get("start").value) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
            return false;
        }
        return form.valid;
    }


    bindClientAmendmentSaveData(isApproved: boolean, saveData: any) {
        const eventScheduleClientAmendmentSaveDetails = [];

        const clientAmendmentRequestDetails = {
            "localAmendedStartDate": moment(saveData['start']).utcOffset(0, true).format(),
            "localAmendedFinishDate": moment(saveData['end']).utcOffset(0, true).format(),
            "amendmentComment": null,
            "clientBillingtemplateId": saveData['clientBillingtemplateId'],
            "clientTypeId": this.headerDetails.clientTypeId,
            "stateName": "Victoria",
            "suburbName": "Melbourne",
            "subsidiaryId": 1,
            "statusId": 19
        };

        const eventScheduleClientAmendmentSaveDetail = {
            "isApproved": isApproved,
            "clientAmendmentRequestDetails": clientAmendmentRequestDetails,
            "eventScheduleClientId": 2564,
            "clientTypeId": 4
        };

        eventScheduleClientAmendmentSaveDetails.push(eventScheduleClientAmendmentSaveDetail);

        const bulkDataObj = {
            "eventSchedulesClients": [2564],
            "clientAmendmentBulkSubmissionDetails": {
                "clientTypeId": 4,
                "subsidiaryId": 1,
                "isClientAdjustment": false,
                "eventScheduleClientAmendmentSaveDetails": eventScheduleClientAmendmentSaveDetails
            }
        };

        return bulkDataObj;
    }

    saveClientAmendment(isApproved: boolean, form: UntypedFormGroup) {

        const saveData = form.getRawValue();
        if (saveData['end'] < saveData['start']) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventDurationErrorMsg);
        }
        else {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.rosterController + 'EventScheduleClientBulkApprove';
            const params = this.bindClientAmendmentSaveData(isApproved, saveData);
            this.dataService.add<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const error = data.isError;
                            if (!error) {

                                this.getRosterApprovalHeaderDetailsByShiftId();
                                this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ApproveMessage, title: "" });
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

    public editHandler({ sender, rowIndex, dataItem }, isSplitShifts: boolean) {
        this.closeEditorGrid(sender, rowIndex);
        sender.editRow(rowIndex, null);
    }

    public cancelHandlerGrid({ sender, rowIndex }: CancelEventGrid) {
        this.closeEditorGrid(sender, rowIndex);
    }

    public saveHandlerShifts(
        { sender, rowIndex, formGroup, isNew, dataItem }: GridSaveEvent
    ) {

    }

    private closeEditorGrid(grid, rowIndex = undefined) {
        grid.closeRow(rowIndex);
    }

    openCancelShiftDialog() {
        const dialogRef = this.cancelShiftDialog.open(
            CancelShiftDialogComponent,
            {
                width: '48%',
                height: '100%',
                data: {
                    reasons: this.reasons,
                    eventScheduleId: this.eventScheduleId,
                    clientTypeId: this.headerDetails.clientTypeId,
                    isBillableShift: this.isBillableShift                
                },
                position: { right: '0', top: '0' }
            }
        );

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if(result) {
                this.cancelShift(result);
            }
        });
    }

    cancelShift(data) {
        const payload = this.prepareCancelShiftPayload(data);
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.cancelShift;
        this.dataService.add<any>(url, payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const error = data.isError;
                        if (!error) {
                            this.getRosterApprovalHeaderDetailsByShiftId(true);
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

    prepareCancelShiftPayload(data) {
        return {
            eventScheduleId: this.eventScheduleId,
            cancellationReasonId: parseInt(data.reason),
            payableToStaff: data.payable,
            chargeable: data.chargeable,
            otherReason: data.reason ==  "7" ? data.other : null, // Checking if Cancellation Reason is Other(Id 7 is for Other)
            resourceAmendmentBulkSubmissionDetails: this.getResourceAmendmentPayloadForCancel(),
            clientAmendmentBulkSubmissionDetails: this.getClientAmendmentPayloadForCancel()
        }
    }

    getResourceAmendmentPayloadForCancel() {
        let resourceAmendmentRequestDetails = [];
        this.resourceAmendments?.map( val => {
            let resourceAmendmentRequest = {};
            resourceAmendmentRequest['id'] = val.id ? val.id : 0;
            resourceAmendmentRequest['clientTypeId'] = this.headerDetails.clientTypeId;
            resourceAmendmentRequest['eventScheduleResourceId'] = val.eventScheduleResourceId;
            resourceAmendmentRequest['actualStartDate'] = moment(val.actualStartDate).utcOffset(0, true).format();
            resourceAmendmentRequest['actualFinishDate'] = moment(val.actualFinishDate).utcOffset(0, true).format();
            resourceAmendmentRequest['actualTravelDistance'] = val.actualTravelDistance;
            resourceAmendmentRequest['isMealBreak'] = val.isMealBreak;
            resourceAmendmentRequest['mealBreakDuration'] = val.mealBreakDuration;
            resourceAmendmentRequest['isMoveOn'] = false;
            resourceAmendmentRequest['expenses'] = [];
            resourceAmendmentRequest['resourceRequestedSleepoverForClients'] = [];
            resourceAmendmentRequest['destinations'] = [];
            resourceAmendmentRequest['expenses'] = val.expenses;
            resourceAmendmentRequest['isApproved'] = false;
            resourceAmendmentRequest['isOverride'] = false;
            resourceAmendmentRequest['eventScheduleResourcePayrollDetails'] = val.eventScheduleResourcePayrollDetails;;
            resourceAmendmentRequest['eventSchedulePayrollTemplateId'] = val.payrollTemplateId;
            resourceAmendmentRequestDetails.push(resourceAmendmentRequest);
        });

        let resourceAmendmentBulkSubmissionDetails = {};

        resourceAmendmentBulkSubmissionDetails['isResourceAdjustment'] = false;
        resourceAmendmentBulkSubmissionDetails['cancellationStatusId'] = 0;
        resourceAmendmentBulkSubmissionDetails['resourceAmendmentRequestDetails'] = resourceAmendmentRequestDetails;

        return resourceAmendmentBulkSubmissionDetails;
    }

    getClientAmendmentPayloadForCancel() {
        let eventScheduleClientAmendmentSaveDetails = []
        this.clientAmendments?.map( val => {
            let clientAmendmentRequest = {};
            let clientAmendmentSaveDetail = {};
            if (ClientTypes.NDIS === this.headerDetails.clientTypeId) {
                clientAmendmentRequest['clientAmendmentPriceGuideDetails'] = val.clientAmendmentPriceGuideDetails;
            }
            else if (ClientTypes.AgedCare === this.headerDetails.clientTypeId) {
                clientAmendmentRequest['clientAmendmentAgedCarePriceGuideDetails'] = val.clientAmendmentAgedCarePriceGuideDetails;
            }
            else if (ClientTypes.ICare === this.headerDetails.clientTypeId) {
                clientAmendmentRequest['clientAmendmentICarePriceGuideDetails'] = val.clientAmendmentICarePriceGuideDetails;
            }
            else if (ClientTypes.Private === this.headerDetails.clientTypeId) {
                clientAmendmentRequest['clientAmendmentPrivatePriceGuideDetails'] = val.clientAmendmentPrivatePriceGuideDetails;
            }
            clientAmendmentRequest['id'] = val.id > 0 ? val.id : 0;
            clientAmendmentRequest['clientTypeId'] = this.headerDetails.clientTypeId;
            clientAmendmentRequest['eventScheduleClientId'] = val.eventScheduleClientId;
            clientAmendmentRequest['eventScheduleId'] = val.eventScheduleId;
            clientAmendmentRequest['actualEventScheduleStart'] = moment(val.actualEventScheduleStart).utcOffset(0, true).format();
            clientAmendmentRequest['actualEventScheduleEnd'] = moment(val.actualEventScheduleStart).utcOffset(0, true).format();
            clientAmendmentRequest['localAmendedStartDate'] = moment(val.localAmendedStartDate).utcOffset(0, true).format();
            clientAmendmentRequest['localAmendedFinishDate'] = moment(val.localAmendedFinishDate).utcOffset(0, true).format();
            clientAmendmentRequest['stateName'] = val.stateName;
            clientAmendmentRequest['suburbName'] = val.suburbName;
            clientAmendmentRequest['totalTravelDistance'] = val.totalTravelDistance;
            clientAmendmentRequest['approvedTravelDistance'] = val.approvedTravelDistance;
            clientAmendmentRequest['expenses'] = val.expenses;
            clientAmendmentRequest['sleepoverRequestedbyResources'] = val.sleepoverRequestedbyResources;
            clientAmendmentRequest['clientBillingtemplateId'] = val.clientBillingtemplateId;

            clientAmendmentSaveDetail['isApproved'] = false;
            clientAmendmentSaveDetail['eventScheduleClientId'] = val.eventScheduleClientId;
            clientAmendmentSaveDetail['clientTypeId'] = this.headerDetails.clientTypeId;
            clientAmendmentSaveDetail['clientAmendmentRequestDetails'] = clientAmendmentRequest;
            eventScheduleClientAmendmentSaveDetails.push(clientAmendmentSaveDetail);
        });

        let clientAmendmentBulkSubmissionDetails = {};

        clientAmendmentBulkSubmissionDetails['clientTypeId'] = this.headerDetails.clientTypeId;
        if(this.clientAmendments)
        {
          clientAmendmentBulkSubmissionDetails['subsidiaryId'] = this.clientAmendments[0]?.subsidiaryId;
        }
        clientAmendmentBulkSubmissionDetails['cancellationStatusId'] = 0;
        clientAmendmentBulkSubmissionDetails['eventScheduleClientAmendmentSaveDetails'] = eventScheduleClientAmendmentSaveDetails;

        return clientAmendmentBulkSubmissionDetails;
    }
    public setAmendedData() {
        this.amendedStartDate = [];
        this.amendedEndDate = [];
        this.actualTravelDistance = [];
        this.resourceAmendments.forEach(x => {
            this.amendedStartDate.push(x.actualStartDate);
            this.amendedEndDate.push(x.actualFinishDate);
            this.actualTravelDistance.push(x.actualTravelDistance);
        });
    }
}
