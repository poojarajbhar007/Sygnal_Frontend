import { Component, OnInit, OnDestroy, ElementRef,ViewChild } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import { finalize, debounceTime, distinctUntilChanged } from "rxjs/operators";
import * as _ from 'underscore';
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
import { MatDialog } from '@angular/material/dialog';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from '../../../../../shared/models/PermissionList.model';
import { CustomLevelsCreateComponent } from "../custom-levels-create/custom-levels-create.component";
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import moment from "moment";
import { Constants, GlobalFilters } from "src/shared/constants/constant";

@Component({
    selector: 'custom-levels-landing',
    templateUrl: './custom-levels-landing.component.html'
})

export class CustomLevelsLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public customLevls: any;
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
        private notificationService: NotificationHandlerService, private router: Router, public paginationService: PaginationConfigService,
        private confirmationDialog: MatDialog, private permissionsService: NgxPermissionsService
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.CustomLevelLanding.join(', ');
    }

    ngOnInit(): void {
        this.loadCustomLevelDetails();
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
            name: new UntypedFormControl(null),
            createdBy: new UntypedFormControl(null),
            createdDate: new UntypedFormControl(null)
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadCustomLevelDetails();
    }

    loadCustomLevelDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.customLevelsController + "GetCustomLevelDetails";
        var params: any = { ...this.state };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.customLevls = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.customLevls : [], total: data.returnObject.total}
                        }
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

      openDialogCreateCustomLevels(customLevel?: any): void {
        const dialogRef = this.dialog.open(CustomLevelsCreateComponent, {
            data: {
                title: "Create Client",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                id: customLevel ? customLevel: null,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: 'custom-dialog-wrapper',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.loadCustomLevelDetails();
            }
        });
    }
    postUpdateAction(result: any) {
        throw new Error("Method not implemented.");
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
        this.loadCustomLevelDetails();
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
        this.loadCustomLevelDetails();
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
        this.loadCustomLevelDetails();
        this.isOpened = false;
    }
}