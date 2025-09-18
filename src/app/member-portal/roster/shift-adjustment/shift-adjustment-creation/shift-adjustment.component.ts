import { Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormBuilder } from "@angular/forms";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
import { UILoaderService } from "../../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../../shared/utilities/configuration";
import * as _ from 'underscore';
import { MatDialog } from "@angular/material/dialog";
import { ActivatedRoute, Router } from "@angular/router";
import * as _lodash from 'lodash';
import { FormHandlerService } from "../../../../../shared/services/global/form-handler.service";
import { ClientAdjustmentDialogComponent } from "../components/client-adjustment-dialog/client-adjustment-dialog.component";
import { ShiftPublishConfirmationDialogComponent } from "../../roster-view/base-components/scheduler/shift-publish-confirmation-dialog/shift-publish-confirmation-dialog.component";
import { ResourceAdjustmentDialogComponent } from "../components/resource-adjustment-dialog/resource-adjustment-dialog.component";

@Component({
    selector: 'shift-adjustment',
    templateUrl: './shift-adjustment.component.html',
    styleUrls: ['./shift-adjustment.component.scss']
})

export class ShiftAdjustmentComponent implements OnInit {

    public isViewMode: boolean = true;
    public shiftId: number;
    public shiftAdjustmentId: number;
    private eventScheduleClientDetails: [] = [];
    private eventScheduleResourceDetails: [] = [];
    languageFile: any;
    public clientGridData: GridDataResult;
    public resourceGridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    private pageSize: number = 10;
    private skip: number = 0;
    private clientAdjustments: any[] = [];
    private resourceAdjustments: any[] = [];
    private clientTypeId: number;
    private subsidiaryId: number;
    public eventScheduleStart: Date;
    public eventScheduleEnd: Date;
    public shiftManagerName: string;

    constructor(private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private paginationService: PaginationConfigService,
        private _dataService: DataService, private notificationService: NotificationHandlerService,
        private dialogComponent: MatDialog, private formBuilder: UntypedFormBuilder, private formHandlerService: FormHandlerService,
        private route: ActivatedRoute
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.languageFile = configs.languageFileObject;
        this.state = _lodash.cloneDeep(this.paginationService.state);
    }

    public ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.shiftId = Number(params['shiftId']);
            this.shiftAdjustmentId = Number(params['shiftAdjustmentId'] ? params['shiftAdjustmentId'] : null);
        })

        this.updateShiftAdjustmentStatus();
        this.loadShiftAdustmentDetails();
    }

    private updateShiftAdjustmentStatus() {
        if (this.shiftAdjustmentId) {
            this.isViewMode = true;
        }
        else {
            this.isViewMode = false;
        }
    }

    loadShiftAdustmentDetails() {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.shiftAdjustmentController + "GetShiftAdjustmentOverviewDetails";
        const params = { 'eventScheduleId': this.shiftId, 'shiftAdjustmentId': this.shiftAdjustmentId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.eventScheduleClientDetails = response.eventScheduleClientDetails;
                            this.eventScheduleResourceDetails = response.eventScheduleResourceDetails;
                            this.clientTypeId = response.clientTypeId;
                            this.clientGridData = process(this.eventScheduleClientDetails, this.state);
                            this.resourceGridData = process(this.eventScheduleResourceDetails, this.state);
                            this.eventScheduleStart = response.eventScheduleStart;
                            this.eventScheduleEnd = response.eventScheduleEnd;
                            this.shiftManagerName = response.shiftManager;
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

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.skip = state.skip;
        this.pageSize = state.take;
        this.clientGridData = process(this.eventScheduleClientDetails, this.state);
    }

    public addResourceAdjustment(data: any) {
        const dialogRef = this.dialogComponent.open(ResourceAdjustmentDialogComponent, {
            data: {
                eventScheduleResourceId: data['eventScheduleResourceId'],
                amendmentRequestId: data['amendmentRequestId'], clientTypeId: this.clientTypeId, shiftAdjustmentId: this.shiftAdjustmentId, isContainerized: true,
                isAdjustment: true, isViewMode: this.isViewMode
            },
            width: '1280px',
            height: '100%',
            position: { right: '0', top: '0' }
        });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            const adjustment = result.resourceAmendmentRequestDetails[0];

            let filteredResource = _.filter(this.eventScheduleResourceDetails, function (element) {
                return element.eventScheduleResourceId == adjustment['eventScheduleResourceId'];
            }, this);

            if (filteredResource && filteredResource.length > 0) {
                filteredResource[0]['eventScheduleActualStart'] = adjustment['actualStartDate'].replace('Z', '');
                filteredResource[0]['eventScheduleActualEnd'] = adjustment['actualFinishDate'].replace('Z', '');
                filteredResource[0]['travelDistance'] = adjustment['actualTravelDistance'];
            }
            let filteredData = _.filter(this.resourceAdjustments, function (element) {
                return element.eventScheduleResourceId == adjustment['eventScheduleResourceId'];
            }, this);

            if (filteredData && filteredData.length > 0) {
                filteredData = result.resourceAmendmentRequestDetails[0];
            }
            else {
                this.resourceAdjustments.push(result.resourceAmendmentRequestDetails[0]);
            }

            data.isAmendmentRequestApproved = false;
            data.isNew = true;
            //adjustements always submit as final
            this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.ResourceAdjustmentAddMsg, title: this.languageFile.default.Shared.ToastrMessages.Title.Success });
            });
    }

    loadAdjustedDataOnAmendment() {

    }

    checkIfAlreadyAdded(dataList, filterId) {
        
    }

    public addClientAdjustment(data: any) {

        const dialogRef = this.dialogComponent.open(ClientAdjustmentDialogComponent, {
            data: {
                eventScheduleClientId: data['eventScheduleClientId'],
                amendmentRequestId: data['amendmentRequestId'], clientTypeId: this.clientTypeId, shiftAdjustmentId: this.shiftAdjustmentId, isContainerized: true,
                isAdjustment: true, isViewMode: this.isViewMode},            
                width: '1280px',
                height: '100%',
                position: { right: '0', top: '0' } });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            const adjustment = result.eventScheduleClientAmendmentSaveDetails[0];

            let filteredClient = _.filter(this.eventScheduleClientDetails, function (element) {
                return element.eventScheduleClientId == adjustment['eventScheduleClientId'];
            }, this);

            if (filteredClient && filteredClient.length > 0) {
                filteredClient[0]['eventScheduleActualStart'] = adjustment['clientAmendmentRequestDetails']['localAmendedStartDate'].replace('Z', '');
                filteredClient[0]['eventScheduleActualEnd'] = adjustment['clientAmendmentRequestDetails']['localAmendedFinishDate'].replace('Z', '');
            }

            //adjustements always submit as final          
            let filteredData = _.filter(this.clientAdjustments, function (element) {
                return element.eventScheduleClientId == adjustment['eventScheduleClientId'];
            }, this);

            if (filteredData && filteredData.length > 0) {
                filteredData = adjustment;
            }
            else {
                this.clientAdjustments.push(adjustment);
            }
            data.isAmendmentRequestApproved = false;
            data.isNew = true;
            this.subsidiaryId = result['subsidiaryId'];
            this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.ClientAdjustmentAddMsg, title: this.languageFile.default.Shared.ToastrMessages.Title.Success });
        });
    }

    navigateBack() {
        this.router.navigate(['./dashboard/roster/shift-adjustment-log', this.shiftId]);
    }

    bindSaveData() {
        let saveObj = {};        
        saveObj['clientAdjustmentRequestDetails'] = {
            'clientTypeId': this.clientTypeId, 'subsidiaryId': this.subsidiaryId, 'isClientAdjustment': true, 'eventScheduleClientAmendmentSaveDetails': this.clientAdjustments
        };
        saveObj['resourceAdjustmentRequestDetails'] = {
            'isResourceAdjustment': true, 'resourceAmendmentRequestDetails': this.resourceAdjustments
        };
        saveObj['shiftAdjustmentDetails'] = {
            'eventScheduleId': this.shiftId
        };
        saveObj['clientTypeId'] = this.clientTypeId;
        return saveObj;
    }

    getUserConfirmation() {
        const isValid = this.validateShiftAdjustmentDetails();
        if (isValid) {
            const modelObject = {
                message: this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.UserConfirmationMsg,
                buttonOne: "Yes",
                buttonTwo: "No"
            }

            const dialogRef = this.dialogComponent.open(ShiftPublishConfirmationDialogComponent, { disableClose: true, width: "330px", panelClass: "hcc-cd" });
            dialogRef.componentInstance.statement1 = this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.UserConfirmationMsg;
            dialogRef.componentInstance.statement2 = this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.UserSubmissionNotice;
            dialogRef.afterClosed().toPromise().then((res) => {
                if (res) {
                    this.submitShiftAdjustment();
                }               
            });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.NoAdjustmentMsg);
        }
    }

    validateShiftAdjustmentDetails(): boolean {

        if (!((this.clientAdjustments && this.clientAdjustments.length > 0) || (this.resourceAdjustments && this.resourceAdjustments.length > 0))) {
            return false;
        }
        return true;
    }

    submitShiftAdjustment() {
        const payload = this.bindSaveData();
        this.blockUIService.startBlockUILoader();
        const url = this.configs.shiftAdjustmentController + "submitShiftAdjustment";
        this._dataService.add<any>(url, payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (response) {
                            this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.ShiftAdjustments.Creation.ShiftAdjustmentSubmissionMsg, title: this.languageFile.default.Shared.ToastrMessages.Title.Success });
                            this.shiftAdjustmentId = response;
                            this.updateShiftAdjustmentStatus();
                            this.loadShiftAdustmentDetails();
                            this.router.navigate(['./dashboard/roster/shift-adjustment', this.shiftId, this.shiftAdjustmentId]);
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