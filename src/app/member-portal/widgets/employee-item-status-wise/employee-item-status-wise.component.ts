import { Component, Input, OnInit } from '@angular/core';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { Configuration } from '../../../../shared/utilities/configuration';

@Component({
    selector: 'employee-item-status-wise-directive',
    templateUrl: './employee-item-status-wise.component.html'
})

export class EmployeeItemStatusWiseComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 5
    };
    public paginationConfig: PagerSettings;
    public isLoading: boolean;
    @Input('statusId') statusId: number;
    widgetData: any;

    constructor(private _dataService: DataService, private configService: Configuration, public paginationService: PaginationConfigService, private notificationService: NotificationHandlerService) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit() {
        this.retrieveData();
    }

    retrieveData() {
        this.isLoading = true;
        const actionUrl = this.configService.dashboardController + 'GetEmployeeItemStatusWiseWidget';
        const params: any = { statusId: this.statusId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        data.returnObject.map(val => {
                            val.url = '../employee/manage'
                            val.params = { id: val.employeeId, tab: 2, status: val.status }
                        });
                        this.widgetData = data.returnObject;
                        this.gridData = process(this.widgetData, this.state);
                    }
                }
                else { this.notificationService.error(null); }
            }, error => { this.notificationService.error(null); });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.widgetData, this.state);
    }

}