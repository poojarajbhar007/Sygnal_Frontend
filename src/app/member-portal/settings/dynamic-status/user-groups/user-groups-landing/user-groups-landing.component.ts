import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { MatDialog } from '@angular/material/dialog';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { NgxPermissionsService } from 'ngx-permissions';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { Component, OnInit } from '@angular/core';
import { State, process } from '@progress/kendo-data-query';
import { PermissionList } from '../../../../../../shared/models/PermissionList.model';
import { UserGroupCreateComponent } from '../user-groups-create/user-groups-create.component';

@Component({
    selector: 'user-groups-landing',
    templateUrl: './user-groups-landing.component.html'
})

export class UserGroupLandingComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public userGroupList: any[] = [];
    public isUserGroupCreateAllowed: boolean = false;
    public statusTypeId: number;
    formHeaderId: any;
    formHeaderAnswersId: any;

    constructor(private dialog: MatDialog, private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private confirmationDialog: MatDialog
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {
        this.isUserGroupCreateAllowed = this.permissionsService.getPermission(PermissionList.UserGroupCreate) ? true : false;
        this.route.params.subscribe(params => {
            this.statusTypeId = params['statusTypeId'];
        })
        this.loadEmployeeStatusDetails();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.userGroupList, this.state);
    }

    loadEmployeeStatusDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + "GetUserGroupDetails";

        var params: any = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.userGroupList = data.returnObject;
                            this.gridData = process(this.userGroupList, this.state);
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

    navigateToLink(id?: any) {
        this.openDialogUsersGroupCreate(id);
    }

    navigateToStatus() {
        this.router.navigate(['./dashboard/settings/dynamic-status/status', { statusTypeId: this.statusTypeId }]);
    }

    openDialogUsersGroupCreate(id?: any): void {
        const dialogRef = this.dialog.open(UserGroupCreateComponent, {
            data: {
                title: "Create Client",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                id: id ? id : null,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.loadEmployeeStatusDetails();
            }}
        )
    }
    postUpdateAction(result: any) {
        throw new Error('Method not implemented.');
    }

}