import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { NgxPermissionsService } from 'ngx-permissions';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { MatDialog } from '@angular/material/dialog';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as _ from 'underscore';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PermissionList } from '../../../../shared/models/PermissionList.model';
import { RoleManageComponent } from '../manage/role-manage.component';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { Subject, Subscription } from "rxjs";
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'role-landing',
    templateUrl: './role-landing.component.html',
    styleUrls: ['./role-landing.component.scss']
})
export class RoleLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public isRoleCreateAllowed: boolean = false;
    public isLoading: boolean;
    public isStatusChangePermission: boolean = false;
    public filterFormGroup: UntypedFormGroup;

    public userRoleList: any[];
    public statusTypes: any[] = [{ name: 'Active', status: true }, { name: 'Inactive', status: false }];
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    roleData: any;
    private languageFileObject: any;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private dialog: MatDialog, private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration,
        private notificationService: NotificationHandlerService, private router: Router,
        private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private confirmationDialog: MatDialog,
        private blockUIService: UILoaderService) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.languageFileObject = this.configs.languageFileObject;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.RoleLanding.join(', ');
    }

    ngOnInit() {
        this.loadRoleDetails();
        this.isStatusChangePermission = this.permissionsService.getPermission(PermissionList.RlEdit) ? true : false
        this.isRoleCreateAllowed = this.permissionsService.getPermission(PermissionList.RLAdd) ? true : false;
        this.initializeFormControls();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }

    ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    public initializeFormControls(){
        this.filterFormGroup = new UntypedFormGroup({
            name: new UntypedFormControl(null),
            description: new UntypedFormControl(null),
            status: new UntypedFormControl(null),
        })
    }

    loadRoleDetails() {
        this.isLoading = true;
        const url = this.configs.userRolesController + 'GetUserRoles';

        var params: any = {
            ...this.state
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {

                            this.userRoleList = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.userRoleList : [], total: data.returnObject.total};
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

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadRoleDetails();
    }

    navigateToLink(id?: any) {
        if (id)
            this.router.navigate(['./dashboard/role/add', { roleId: id }]);
        else
            this.router.navigate(['./dashboard/role/add']);
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    closeModal() {
        this.isOpened = false;
    }

    openDialogCreateRoles(item: any = null): void {
        const dialogRef = this.dialog.open(RoleManageComponent, {
            data: {
                title: "Create Role",
                roleId: item
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        
        dialogRef.afterClosed().toPromise().then((result) => {
            if (result) {
                
                this.loadRoleDetails();                

            }
        });
    }

    public onCellClick(e) {
        const lastColumnIndex = e.sender.columns.length - 1;
        const clickedColumnIndex = e.columnIndex;

        if (clickedColumnIndex === lastColumnIndex) {
            return;
        }
        if (e.columnIndex != 0) {
            this.openDialogCreateRoles(e.dataItem.id);
        }
    }
    postUpdateAction(result: any): any {
        throw new Error('Method not implemented.');
    }

    changeStatusToggle(dataItem: any) {
        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.UserRoles.StatusChangeConfirmation,
            buttonOne: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, {
            data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd"
        });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.blockUIService.startBlockUILoader();
                const url = this.configs.userRolesController + 'GetUserRolePermissions';
                var params: any = {
                    roleId: dataItem.id
                };
                this._dataService.getAllByGet<any>(url, params)
                    .pipe()
                    .subscribe(data => {
                        if (data != null) {
                            if (!data.isError) {
                                if (!_.isEmpty(data.returnObject)) {
                                    this.roleData = data.returnObject;
                                    this.updateStatus(dataItem.status);
                                }
                            }
                            this.blockUIService.stopBlockUILoader();
                        }
                    },
                        error => () => {
                            console.log('error');
                            this.notificationService.error(null);
                        });
            } else {
                dataItem.status = !dataItem.status;
                this.loadRoleDetails();
            }
        });
    }

    updateStatus(status: boolean) {
        this.blockUIService.startBlockUILoader();
        this.roleData.roleDetails.status = !status;

        const url = this.configs.userRolesController + 'AssignRolePermissions';

        this._dataService.add<any>(url, this.roleData)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.loadRoleDetails();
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

    public applyFilters() {
        this.isOpened = false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = [];
        let nestedFiltersStatus = [];
        if (this.filterFormGroup.controls.name.value) {
            filters.push({ field: 'name', value: this.filterFormGroup.controls.name.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.description.value) {
            filters.push({ field: 'description', value: this.filterFormGroup.controls.description.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.status.value && this.filterFormGroup.controls.status?.value.length == 1) {
            filters.push({ field: 'status', operator: 'eq', value: this.filterFormGroup.controls.status.value[0].status })
        }
        if (this.filterFormGroup.controls.status.value && this.filterFormGroup.controls.status.value.length > 1) {
            this.filterFormGroup.controls.status.value.map((item) => {
                nestedFiltersStatus.push({ field: 'status', operator: 'eq', value: item.status })
            })
        }
        if (nestedFiltersStatus[0]) {
            filters.push({ logic: 'or', filters: nestedFiltersStatus })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.loadRoleDetails();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    public searchFilters(event){
        this.searchSubject.next(event);
    }

    public resetFormGroup(){
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.loadRoleDetails();
        this.isOpened = false;
    }

    public invokeGlobalSearch(event){
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if(event.length > 0) {
          this.state.filter.logic = 'or';
          this.state.filter.filters = [
            {
              field: "name",
              value: event,
              operator: "contains"
            },
            {
              field: "description",
              value: event,
              operator: "eq"
            },
          ];
        }
        this.loadRoleDetails();
    }
}
