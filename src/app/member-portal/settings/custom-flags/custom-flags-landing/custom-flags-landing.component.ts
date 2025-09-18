import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { PagerSettings, GridDataResult, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { PermissionList } from '../../../../../shared/models/PermissionList.model';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as _ from 'underscore';
import { CustomFlagsCreateComponent } from '../custom-flags-manage/custom-flags-manage.component';
import { MatDialog } from '@angular/material/dialog';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import moment from 'moment';
import { Constants, GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'custom-flags-landing',
    templateUrl: './custom-flags-landing.component.html'
})

export class CustomFlagsLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public itemList: any[];
    public isCustomFlagsCreateAllowed: boolean = false;
    public isCustomFlagsEditAllowed: boolean = false;
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public date = new Date(2023, 1, 1, 0, 0, 0);
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;
  

    constructor(private dialog: MatDialog, private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.CustomFlagLanding.join(', ');
    }

    ngOnInit(): void {
        this.isCustomFlagsCreateAllowed = this.permissionsService.getPermission(PermissionList.CreateCustomFlags) ? true : false;
        this.isCustomFlagsEditAllowed = this.permissionsService.getPermission(PermissionList.EditCustomFlags) ? true : false;
        this.loadCustomFlagsDetails();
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

    public initializeFormControls() {
        this.filterFormGroup = new UntypedFormGroup({
          name: new UntypedFormControl(null),
          createdBy: new UntypedFormControl(null),
          createdDate: new UntypedFormControl(null)
        })
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadCustomFlagsDetails();
    }


    loadCustomFlagsDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.customFlagController + 'GetCustomFlagsDetails';

        var params: any = { ...this.state };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.itemList = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.itemList : [], total: data.returnObject.total}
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

    
    toggleFilterModal() {
        this.isOpened = !this.isOpened;
      }
    
      closeModal() {
        this.isOpened = false;
      }

      openDialogCreateCustomFlags(isViewMode?: boolean, customFlag?: any): void {
        const dialogRef = this.dialog.open(CustomFlagsCreateComponent, {
            data: {
                title: "Create Client",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                id: customFlag ? customFlag['id'] : null,
                isView: isViewMode ? isViewMode : null,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: 'custom-dialog-wrapper',
            position: { right: '0', top: '0' }
        });
            
        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.loadCustomFlagsDetails();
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
            },
            {
              field: "createdBy",
              value: event,
              operator: "contains"
            }
          ];
        }
        this.loadCustomFlagsDetails();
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
        if (this.filterFormGroup.controls.createdBy.value) {
          filters.push({ field: 'createdBy', value: this.filterFormGroup.controls.createdBy.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.createdDate.value) {
            const filterCreatedDate= moment(this.filterFormGroup.controls.createdDate.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
            filters.push({ field: 'createdDate', value: filterCreatedDate, operator: "eq" })
        }
        this.state.filter = {
          filters: filters,
          logic: 'and'
        }
        this.loadCustomFlagsDetails();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    public resetFilterFormGroup() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.isOpened = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.loadCustomFlagsDetails();
    }
}