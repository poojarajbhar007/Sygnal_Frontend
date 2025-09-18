import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { Subsidiary } from '../models/subsidiary';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';

@Component({
  selector: 'app-business-partner-landing',
  templateUrl: './business-partner-landing.component.html',
  styleUrls: ['./business-partner-landing.component.scss']
})
export class BusinessPartnerLandingComponent implements OnInit {
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public businessPartnerList: [] = [];

    constructor(private route: ActivatedRoute
        , private _dataService: DataService
        , private configs: Configuration
        , private blockUIService: UILoaderService
        , private notificationService: NotificationHandlerService
        , private router: Router
        , private paginationService: PaginationConfigService) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {
        this.loadDetails();
    }

    loadDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.businessPartnerController;

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.businessPartnerList = data.returnObject;
                            this.gridData = process(this.businessPartnerList, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                this.notificationService.error(null);
            });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.businessPartnerList, this.state);
    }

    create() {
        this.router.navigate(['./dashboard/business-partner/create']);
    }

    edit(dataItem: any) {
        this.router.navigate(['./dashboard/business-partner/create', { id: dataItem.id }]);
    }

}
