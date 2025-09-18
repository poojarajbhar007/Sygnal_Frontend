import { DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { Constants } from '../../../../shared/constants/constant'

@Component({
    selector: 'app-payroll-time-sheet-history',
    templateUrl: './payroll-time-sheet-history.component.html'
})

export class PayrollTimeSheetHistoryComponent implements OnInit {

    public data: any;

    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public formStatus = [{ name: 'Completed', status: 'Completed' }, { name: 'Pending', status: 'Pending' }];
    public id = 0;

    constructor(private route: ActivatedRoute
        , private router: Router
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public datepipe: DatePipe) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.id = this.route.snapshot.params['downloadId'] === undefined ? 0 : parseInt(this.route.snapshot.params['downloadId']);
    }

    ngOnInit(): void { this.retrieve(); }

    retrieve() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.payrollTimeSheetController;
        const params = { id: this.id };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject;
                        this.data.forEach((d) => {
                            if (d.fromDate) {
                                d.fromDateWithoutTime = new Date(d.fromDate);
                                d.fromDateWithoutTime.setHours(0, 0, 0, 0)
                            }
                            if (d.toDate) {
                                d.toDateWithoutTime = new Date(d.toDate);
                                d.toDateWithoutTime.setHours(0, 0, 0, 0)
                            }
                        });
                        this.data.map(a => { a.createdDate = this.datepipe.transform(new Date(a.createdDate), Constants.DATE_TIME_FMT) });
                        this.gridData = process(this.data, this.state);
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters.map(f => (f['field'] === "fromDateWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator']));
        this.state.filter.filters.map(f => (f['field'] === "toDateWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator']));
        this.gridData = process(this.data, this.state);
    }

    public download(blobURL: string) { if (!_.isEmpty(blobURL)) { window.location.assign(blobURL); } }
}