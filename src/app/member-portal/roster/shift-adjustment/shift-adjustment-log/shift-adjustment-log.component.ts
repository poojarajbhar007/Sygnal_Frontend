import { ActivatedRoute, Router } from '@angular/router';
import { Component } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import * as _ from 'underscore';
import * as _s from 'underscore.string';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import '@progress/kendo-date-math/tz/regions/Europe';
import '@progress/kendo-date-math/tz/regions/NorthAmerica';
import { finalize } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import * as _lodash from 'lodash';

@Component({
    selector: 'shift-adjustment-log',
    templateUrl: './shift-adjustment-log.component.html',
    styleUrls: ['./shift-adjustment-log.component.scss']
})

export class ShiftAdjustmentLogComponent {

    public shiftId: number;
    languageFile: any;
    public shiftAdjustments: any[] = [];
    public shiftAdjustmentGridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    private pageSize: number = 10;
    private skip: number = 0;
    public eventScheduleStart: Date;
    public eventScheduleEnd: Date;
    public shiftManagerName: string;

    constructor(private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private paginationService: PaginationConfigService,
        private _dataService: DataService, private notificationService: NotificationHandlerService,
        private rosterDialogComponent: MatDialog, private formBuilder: UntypedFormBuilder, private formHandlerService: FormHandlerService,
        private route: ActivatedRoute
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.languageFile = configs.languageFileObject;
        this.state = _lodash.cloneDeep(this.paginationService.state);
    }

    public ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.shiftId = Number(params['shiftId']);
        })

        this.loadShiftAdustmentRevisionDetails();
    }

    loadShiftAdustmentRevisionDetails() {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.shiftAdjustmentController + "GetShiftAdjustementRevisionDetails?shiftId=" + this.shiftId;
        const params = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.shiftAdjustments = response.eventScheduleRevisionDetails;
                            this.shiftAdjustmentGridData = process(this.shiftAdjustments, this.state);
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

    public viewShiftAdjustmentRevision(shiftAdjustmentId: number) {
        this.router.navigate(['./dashboard/roster/shift-adjustment', this.shiftId, shiftAdjustmentId]);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.skip = state.skip;
        this.pageSize = state.take;
        this.shiftAdjustmentGridData = process(this.shiftAdjustments, this.state);
    }

    navigateBack() {
        this.router.navigate(['./dashboard/roster/roster-review-approval']);
    }

    navigateToShiftAdjustmentCreation() {
        this.router.navigate(['./dashboard/roster/shift-adjustment', this.shiftId, 0]);
    }

    redirectToShiftOriginalView() {
        this.router.navigate(['./dashboard/roster/shift-adjustment-original-view', this.shiftId, 0]);
    }

    redirectToAdjustmentLatestView() {
        this.router.navigate(['./dashboard/roster/shift-adjustment-latest-view', this.shiftId, 0]);
    }
}