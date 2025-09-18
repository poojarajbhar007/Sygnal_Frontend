import { DatePipe } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { Constants } from '../../../../../shared/constants/constant';

@Component({
    selector: 'app-status-summary',
    templateUrl: './status-summary.component.html',
    styleUrls: ['./status-summary.component.scss']
})

export class StatusSummaryComponent implements OnInit {

    @Input() employeeId: number = 0;

    public gridDataItem: GridDataResult;
    public stateItem: State = {
        skip: 0,
        take: 10
    };

    public gridDataItemOptional: GridDataResult;
    public stateItemOptional: State = {
        skip: 0,
        take: 10
    };

    public gridDataRFI: GridDataResult;
    public stateRFI: State = {
        skip: 0,
        take: 10
    };

    public gridDataRFIOptional: GridDataResult;
    public stateRFIOptional: State = {
        skip: 0,
        take: 10
    };

    public model: any;
    public paginationConfig: PagerSettings;
    public showItemOtional = false;
    public showRFIOtional = false;

    constructor(private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public paginationService: PaginationConfigService
        , public datepipe: DatePipe) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void { this.retrieveData(); }

    retrieveData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.employeeController + 'GetStatusSummary';
        const params: any = { employeeId: this.employeeId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.model = data.returnObject;
                        this.bindGrids();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    bindGrids() {

        this.model.employeeSummaryItems.map(a => a.expirationDate = this.datepipe.transform(a.expirationDate, Constants.DATE_FMT));
        this.model.employeeSummaryItemsOptional.map(a => a.expirationDate = this.datepipe.transform(a.expirationDate, Constants.DATE_FMT));
        this.model.employeeSummaryFormHeaders.map(a => {
            if (a.issuedDate !== null) {
                a.issuedDate = this.datepipe.transform(a.issuedDate, Constants.DATE_FMT);
            }

            if (a.completedDate !== null) {
                a.completedDate = this.datepipe.transform(a.completedDate, Constants.DATE_FMT);
            }
        });
        this.model.employeeSummaryFormHeadersOptional.map(a => {
            if (a.issuedDate !== null) {
                a.issuedDate = this.datepipe.transform(a.issuedDate, Constants.DATE_FMT);
            }

            if (a.completedDate !== null) {
                a.completedDate = this.datepipe.transform(a.completedDate, Constants.DATE_FMT);
            }
        });



        this.gridDataItem = process(this.model.employeeSummaryItems, this.stateItem);
        this.gridDataRFI = process(this.model.employeeSummaryFormHeaders, this.stateRFI);
        this.gridDataItemOptional = process(this.model.employeeSummaryItemsOptional, this.stateItemOptional);
        this.gridDataRFIOptional = process(this.model.employeeSummaryFormHeadersOptional, this.stateRFIOptional);
    }

    public dataStateChangeItem(state: DataStateChangeEvent): void {
        this.stateItem = state;
        this.gridDataItem = process(this.model.employeeSummaryItems, this.stateItem);
    }

    public dataStateChangeItemOptional(state: DataStateChangeEvent): void {
        this.stateItemOptional = state;
        this.gridDataItemOptional = process(this.model.employeeSummaryItemsOptional, this.stateItemOptional);
    }

    public dataStateChangeRFI(state: DataStateChangeEvent): void {
        this.stateRFI = state;
        this.gridDataRFI = process(this.model.employeeSummaryFormHeaders, this.stateRFI);
    }

    public dataStateChangeRFIOptional(state: DataStateChangeEvent): void {
        this.stateRFIOptional = state;
        this.gridDataRFIOptional = process(this.model.employeeSummaryFormHeadersOptional, this.stateRFIOptional);
    }
}