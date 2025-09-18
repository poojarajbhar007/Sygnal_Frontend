import { Component, Input, OnInit } from '@angular/core';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {

    public gridData: GridDataResult;
    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;
    public isLoading: boolean;
    widgetData: any;

    constructor(private _dataService: DataService, private configService: Configuration, public paginationService: PaginationConfigService, private notificationService: NotificationHandlerService) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
    }

    ngOnInit() {
        this.retrieveData();
    }

    retrieveData() {
        this.isLoading = true;
        const actionUrl = this.configService.companyController + 'GetCompanies';
        const params: any = {};
        this._dataService.getAllByGet<any>(actionUrl, params, this.configService.authServerAPIURL)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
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
