import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize } from 'rxjs/operators';
import { PermissionList } from '../../../../shared/models/PermissionList.model';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { State, process } from '@progress/kendo-data-query';
import { MatDialog } from '@angular/material/dialog';
import { FormListViewComponent } from '../../components/form-list-view/form-list-view.component';
import { FormCategoryType } from '../../../../shared/constants/constant';

@Component({
    selector: 'incidents-secondary-form-landing',
    templateUrl: './incidents-secondary-form-landing.component.html'
})

export class IncidentSecondaryFormLandingComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public incidentSecondaryFormList: any[] = [];
    public secondaryFormList: any[] = [];
    public incidentId: number;
    public incidentFormId: number;
    public statusTypes: any[] = [{ name: 'Active', isRetired: false }, { name: 'Retired', isRetired: true }];
    dialogRef: any;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private confirmationDialog: MatDialog
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {
            this.incidentId = params['incidentId'];
        })

        this.loadIncidentsSecondaryFormDetails();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.incidentSecondaryFormList, this.state);
    }

    loadIncidentsSecondaryFormDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.incidentsController + "GetIncidentSecondaryFormList";
        var params = { incidentId: this.incidentId  };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.incidentSecondaryFormList = data.returnObject.incidentSecondaryFormList;
                            this.gridData = process(this.incidentSecondaryFormList, this.state);
                            this.secondaryFormList = data.returnObject.secondaryFormDetails;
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

    navigateToLink(formId: number, id?: any) {
        if (id)
            this.router.navigate(['./dashboard/incidents/secondary-forms/add', { incidentId: this.incidentId, incidentFormId: id}]);
        else
            this.router.navigate(['./dashboard/incidents/secondary-forms/add', { incidentId: this.incidentId, formId: formId }]);
            
    }

    navigateBack() {
         this.router.navigate(['./dashboard/incidents', { }]);       
    }

    onSecondaryFormClick(data: any) {

    }

    
    openSecondaryFormAddDialog() {
        const dialogRef = this.confirmationDialog.open(FormListViewComponent,{
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' }
        });
        dialogRef.componentInstance.formCategoryId = FormCategoryType.IncidentSecondary;
        dialogRef.disableClose = true;
        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {

                if (result.id > 0) {

                    this.navigateToLink(Number(result.id));
                }
            }
        });
    }
}