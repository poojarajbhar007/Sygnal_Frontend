import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { UntypedFormBuilder } from "@angular/forms";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import * as _ from 'underscore';
import { MatDialog } from "@angular/material/dialog";
import { ActivatedRoute, Router } from "@angular/router";
import * as _lodash from 'lodash';
import { NotificationHandlerService } from "../../../../../../shared/services/global/notification.service";
import { FormHandlerService } from "../../../../../../shared/services/global/form-handler.service";
import { UILoaderService } from "../../../../../../shared/services/global/ui-loader.service";
import { PaginationConfigService } from "../../../../../../shared/services/global/pagination-config.service";
import { Configuration } from "../../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../../shared/services/global/data.service";
import { ClientAdjustmentDialogComponent } from "../client-adjustment-dialog/client-adjustment-dialog.component";
import { ResourceAdjustmentDialogComponent } from "../resource-adjustment-dialog/resource-adjustment-dialog.component";

@Component({
    selector: 'shift-breakdown-view',
    templateUrl: './shift-breakdown-view.component.html',
    styleUrls: ['./shift-breakdown-view.component.scss']
})

export class ShiftAdjustmentBreakdownViewComponent implements OnInit {

    private eventScheduleClientDetails: [] = [];
    private eventScheduleResourceDetails: [] = [];
    languageFile: any;
    public clientGridData: GridDataResult;
    public resourceGridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    private pageSize: number = 10;
    private skip: number = 0;
    private clientTypeId: number;
    public eventScheduleStart: Date;
    public eventScheduleEnd: Date;
    public shiftManagerName: string;
    @Input() shiftId: boolean;
    @Input() shiftAdjustmentId: number;
    @Input() isShiftOriginalView: boolean;
    @Input() isAdjustment: boolean;
    @Input() isContainerized: boolean;
    @Input() isViewMode: boolean;
    @Output() isShiftAdjusted = new EventEmitter<any>();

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
        this.loadShiftAdustmentDetails();
    }

    loadShiftAdustmentDetails() {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.shiftAdjustmentController + "GetShiftAdjustmentOverviewDetails";
        const params = { 'eventScheduleId': this.shiftId, 'shiftAdjustmentId': this.shiftAdjustmentId, 'isShiftOriginalView': this.isShiftOriginalView };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.isShiftAdjusted.emit({ isShiftAdjusted: response.isShiftAdjusted, clientTypeId : response.clientTypeId });
                            this.eventScheduleStart = response.eventScheduleStart;
                            this.eventScheduleEnd = response.eventScheduleEnd;
                            this.shiftManagerName = response.shiftManager;
                            this.eventScheduleClientDetails = response.eventScheduleClientDetails;
                            this.eventScheduleResourceDetails = response.eventScheduleResourceDetails;
                            this.clientTypeId = response.clientTypeId;
                            this.clientGridData = process(this.eventScheduleClientDetails, this.state);
                            this.resourceGridData = process(this.eventScheduleResourceDetails, this.state);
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

    public viewResourceAdjustment(data: any) {
        const dialogRef = this.dialogComponent.open(ResourceAdjustmentDialogComponent, {
            width: '1200px',
            height: '100%',
            position: { right: '0', top: '0' },
            data: {
                eventScheduleResourceId: data['eventScheduleResourceId'],
                amendmentRequestId: data['amendmentRequestId'], clientTypeId: this.clientTypeId, shiftAdjustmentId: this.shiftAdjustmentId, isAdjustment: this.isAdjustment,
                isContainerized: this.isContainerized, isViewMode: this.isViewMode, width: '1200px', height: '700px'
            }
        });
    }

    public viewClientAdjustment(data: any) {

        const dialogRef = this.dialogComponent.open(ClientAdjustmentDialogComponent, {
            data: {
                eventScheduleClientId: data['eventScheduleClientId'],
                amendmentRequestId: data['amendmentRequestId'], clientTypeId: this.clientTypeId, shiftAdjustmentId: this.shiftAdjustmentId, isAdjustment: this.isAdjustment,
                isContainerized: this.isContainerized, isViewMode: this.isViewMode
            }, width: '1200px', height: '700px'
        });
    }

    navigateBack() {
        this.router.navigate(['./dashboard/roster/roster-review-approval']);
    }

    navigateToShiftAdjustmentCreation() {
        this.router.navigate(['./dashboard/roster/shift-adjustment', this.shiftId, 0]);
    }

    redirectToAdjustmentLatestView() {
        this.router.navigate(['./dashboard/roster/shift-adjustment-latest-view', this.shiftId, 0]);
    }
}