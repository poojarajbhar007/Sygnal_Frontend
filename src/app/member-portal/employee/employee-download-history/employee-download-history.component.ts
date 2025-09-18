import { Component, OnInit } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import * as _ from 'underscore';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { NgxPermissionsService } from 'ngx-permissions';
import { MatDialog } from '@angular/material/dialog';
import { Configuration } from '../../../../shared/utilities/configuration';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { DatePipe } from '@angular/common';
import { Constants } from '../../../../shared/constants/constant'


@Component({
    selector: 'employee-download-history',
    templateUrl: './employee-download-history.component.html'
})

export class EmployeeDownloadHistoryComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    private employeeDownloadHistory: any[];
    public downloadId: number;
    public downloadStatus: any[] = [{ name: 'Complete', downloadReadyStatus: true }, { name: 'Pending', downloadReadyStatus: false }];

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, public paginationService: PaginationConfigService,
        private confirmationDialog: MatDialog, private permissionsService: NgxPermissionsService, public datepipe: DatePipe
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {
            this.downloadId = params['downloadId'];
            this.loadEmployeeDownloadHistoryDetails();
        })
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.employeeDownloadHistory, this.state);
    }

    loadEmployeeDownloadHistoryDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.employeeController + "GetEmployeeDownloadsHistory";

        var params: any = { teamMemeberDownloadId: this.downloadId };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.employeeDownloadHistory = data.returnObject;
                            this.employeeDownloadHistory.map(x => x.downloadStartDate = this.datepipe.transform(new Date(x.downloadStartDate), Constants.DATE_TIME_FMT));
                            this.gridData = process(this.employeeDownloadHistory, this.state);
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    loadAll() {
        this.router.navigate(['./dashboard/employee/employee-download-history', {}]);
    }

    downloadTeamMemberRecords(downloadLink: string) {
        if (!_.isEmpty(downloadLink)) {
            window.location.assign(downloadLink);
        }
    }

}