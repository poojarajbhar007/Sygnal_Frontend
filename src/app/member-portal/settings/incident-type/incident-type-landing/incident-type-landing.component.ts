import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component } from '@angular/core';
import { PagerSettings, GridDataResult, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { PermissionList } from '../../../../../shared/models/PermissionList.model';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';

@Component({
    selector: 'app-incident-type-landing',
    templateUrl: './incident-type-landing.component.html',
    styleUrls: ['./incident-type-landing.component.scss']
})

export class IncidentTypeLandingComponent {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public incidentList: any[];
    public isIncidentTypeCreateAllowed: boolean = false;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {
        this.isIncidentTypeCreateAllowed = this.permissionsService.getPermission(PermissionList.ItemTypeCreate) ? true : false;

        this.loadIncidentTypeDetails();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.incidentList, this.state);
    }


    loadIncidentTypeDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.incidentTypeController +'GetIncidentTypes';

        var params: any = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.incidentList = data.returnObject;
                            this.gridData = process(data.returnObject, this.state);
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

    navigateToLink(isViewMode: boolean, incidentType?: any) {
        if (incidentType)
            this.router.navigate(['./dashboard/settings/incident-type/add', { incidentTypeId: incidentType['id'], isView: isViewMode }]);
        else
            this.router.navigate(['./dashboard/settings/incident-type/add', { isView: isViewMode }]);
    }
 }