import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { DatePipe } from '@angular/common';
import moment from 'moment';
import * as _ from 'underscore';
import { Constants, GlobalFilters } from '../../../../shared/constants/constant';
import { MatDialog } from '@angular/material/dialog';
import { EmployeeProfilePictureApprovalDialogComponent } from './employee-profile-picture-approval-dialog/employee-profile-picture-approval-dialog.component';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';

@Component({
    selector: 'app-employee-profile-picture-history',
    templateUrl: './employee-profile-picture-history.component.html'
})

export class EmployeeProfilePictureHistoryComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    private approvals: any[];
    isOpened: boolean;
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public statusTypesarray = [{ status: 'Approved', isActive: 'Approved' }, { status: 'Pending', isActive: 'Pending' }];
    public date = new Date(2023, 1, 1, 0, 0, 0);
    // public statusList = [{ 'status': 'Active', 'isActive': true }, { 'status': 'Inactive', 'isActive': false }];
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router
        , public paginationService: PaginationConfigService
        , private profileImageDialog: MatDialog
        , public datepipe: DatePipe
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ProfileImageApproval.join(', ');
    }

    ngOnInit(): void { 
        this.loadProfileImageApprovals();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
        this.initializeFormControls();
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    public initializeFormControls() {
        this.filterFormGroup = new UntypedFormGroup({
            code: new UntypedFormControl(null),
            userName: new UntypedFormControl(null),
            updatedOn: new UntypedFormControl(null),
            status: new UntypedFormControl(null)
        });
    }

    loadProfileImageApprovals() {
        this.blockUIService.startBlockUILoader();
        this.approvals = [];
        const url = this.configs.userController + 'UserProfilePictureHistory';
        var params = {
            ...this.state
        }
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.approvals = data.returnObject.data;
                            this.approvals.forEach(x => {
                                x.updatedOn = moment(x.updatedOn).utcOffset(0, true);
                                x.updatedOn = this.datepipe.transform(new Date(x.updatedOn), Constants.DATE_TIME_FMT);
                            });
                        }
                        this.gridData = {data: data.returnObject.data ? this.approvals : null, total: data.returnObject.total};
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
        this.loadProfileImageApprovals();
    }

    openDialog(id) {
        const dialogRef = this.profileImageDialog.open(EmployeeProfilePictureApprovalDialogComponent, { data: { 'id': id }, width: '500px',
        height: '100%',
        position: { right: '0', top: '0' } });
        dialogRef.afterClosed().subscribe(result => { this.loadProfileImageApprovals(); });
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }
    
    closeModal() {
        this.isOpened = false;
    }

    public searchFilter(event){
        this.searchSubject.next(event);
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
              field: "code",
              value: event,
              operator: "eq"
            },
            {
              field: "userName",
              value: event,
              operator: "contains"
            }
          ];
        }
        this.loadProfileImageApprovals();
    }

    public applyFilters() {
        this.isOpened = false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = []; 
        let nestedStatus = [];
        if (this.filterFormGroup.controls.userName.value) {
          filters.push({ field: 'userName', value: this.filterFormGroup.controls.userName.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.code.value) {
          filters.push({ field: 'code', value: this.filterFormGroup.controls.code.value, operator: "eq" })
        }
        if (this.filterFormGroup.controls.updatedOn.value) {
          const filterUpdatedDate= moment(this.filterFormGroup.controls.updatedOn.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
          filters.push({ field: 'updatedOn', value: filterUpdatedDate, operator: "eq" })
        }
        if (this.filterFormGroup.controls.status.value) {
            if (this.filterFormGroup.controls.status.value.length > 1) {
                this.filterFormGroup.controls.status.value.forEach((item) => {
                    nestedStatus.push({ field: 'status', value: item, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.status.value.length == 1) {
                nestedStatus.push({ field: 'status', value: this.filterFormGroup.controls.status.value[0], operator: 'eq' })
            }
        }
        if(nestedStatus[0]){
            filters.push({ logic: 'or', filters: nestedStatus })
        }
        this.state.filter = {
          filters: filters,
          logic: 'and'
        }
        this.loadProfileImageApprovals();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    public resetFilterFormGroup() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.loadProfileImageApprovals();
        this.isOpened = false;
    }
}