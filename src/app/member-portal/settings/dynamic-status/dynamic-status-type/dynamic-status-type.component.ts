import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { PagerSettings, GridDataResult, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { PermissionList } from '../../../../../shared/models/PermissionList.model';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as _ from 'underscore';
import { MatDialog } from '@angular/material/dialog';
import { DynamicStatusLandingComponent } from '../dynamic-status-landing/dynamic-status-landing.component';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'dynamic-status-type',
    templateUrl: './dynamic-status-type.component.html'
})

export class DynamicStatusTypeComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public statusTypeList: any[] = [];
    public isEmployeeStatusCreateAllowed: boolean = false;
    public statusTypes: any[] = [{ name: 'Active', isRetired: false }, { name: 'Retired', isRetired: true }];
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private dialog: MatDialog, private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private confirmationDialog: MatDialog
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.DynamicStatusLanding.join(', ');
    }

    ngOnInit(): void {
        this.loadStatusTypeDetails();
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
            name: new UntypedFormControl(null)
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadStatusTypeDetails();
    }

    loadStatusTypeDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + "GetStatusTypes";

        var params: any = { ...this.state };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.statusTypeList = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.statusTypeList : [], total: data.returnObject.total};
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

    navigateToUserGroups() {
        this.router.navigate(['./dashboard/settings/user-groups']);
    }
    manageStatusSequence() {
        this.router.navigate(['./dashboard/settings/dynamic-status/update-sequence']);
    }

    navigateToLink(id?: any) {
        this.router.navigate(['./dashboard/settings/dynamic-status/status', { statusTypeId: id }]);       
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    closeModal() {
        this.isOpened = false;
    }

    openDialogCreatedynamicStatus(value?: any): void {
        const dialogRef = this.dialog.open(DynamicStatusLandingComponent, {
            data: {
                title: value.id>0 ? "Edit Status" : "Create Status",
                statusTypeId: value ? value.id : null,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: 'custom-dialog-wrapper',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.loadStatusTypeDetails();
            }
        });
    }
    postUpdateAction(result: any) {
        throw new Error('Method not implemented.');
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
              field: "name",
              value: event,
              operator: "contains"
            }
          ];
        }
        this.loadStatusTypeDetails();
    }

    public applyFilters() {
        this.isOpened = false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = [];
        if (this.filterFormGroup.controls.name.value) {
          filters.push({ field: 'name', value: this.filterFormGroup.controls.name.value, operator: "contains" })
        }
        this.state.filter = {
          filters: filters,
          logic: 'and'
        }
        this.loadStatusTypeDetails();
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
        this.loadStatusTypeDetails();
        this.isOpened = false;
    }
}