import { Component, OnInit } from "@angular/core";
import { UntypedFormBuilder  } from "@angular/forms";
import { GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State } from "@progress/kendo-data-query";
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

@Component({
    selector: 'shift-adjustment-latest-view',
    templateUrl: './shift-adjustment-latest-view.component.html'
})

export class ShiftAdjustmentLatestViewComponent implements OnInit {

    public isViewMode: boolean = true;
    public shiftId: number;
    public shiftAdjustmentId: number;
    languageFile: any;
    public clientGridData: GridDataResult;
    public resourceGridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;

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
    }

    navigateBack() {        
        this.router.navigate(['./dashboard/roster/roster-review-approval']);
    }

    navigateToAdjustmentAuditLog() {
        this.router.navigate(['./dashboard/roster/shift-adjustment-log', this.shiftId]);
    }

    redirectToAdjustmentAuditLogView() {
        this.router.navigate(['./dashboard/roster/shift-adjustment-original-view', this.shiftId, 0]);
    }
}