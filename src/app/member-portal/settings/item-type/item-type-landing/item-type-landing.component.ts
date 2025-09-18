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
import { ItemTypeCreateComponent } from '../item-type-create/item-type-create.component';
import { MatDialog } from '@angular/material/dialog';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'item-type-landing',
    templateUrl: './item-type-landing.component.html'
})

export class ItemTypeLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public itemList: any[];
    public isItemTypeCreateAllowed: boolean = false;
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public statusTypesarray = [{name: 'Active', value: true}, {name: 'InActive', value: false}]
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private dialog: MatDialog, private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ItemTypesLanding.join(', ')
    }

    ngOnInit(): void {
        this.isItemTypeCreateAllowed = this.permissionsService.getPermission(PermissionList.ItemTypeCreate) ? true : false;
        this.loadItemTypeDetails();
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
            isActive: new UntypedFormControl(null)
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadItemTypeDetails();
    }


    loadItemTypeDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.itemBuilderController +'GetItemTypes';

        var params: any = {
            ...this.state
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.itemList = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.itemList : [], total: data.returnObject.total};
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

    public onCellClick(e) {
        const lastColumnIndex = e.sender.columns.length - 1;
        const clickedColumnIndex = e.columnIndex;

        if (clickedColumnIndex === lastColumnIndex) {
            return;
        }

        this.openDialogCreateItemType(false, e.dataItem);
    }

    openDialogCreateItemType(isViewMode: boolean, itemType?: any): void {
        const dialogRef = this.dialog.open(ItemTypeCreateComponent, {
            data: {
                title: itemType ? "Edit Item Type" : "Create Item Type",
                itemTypeId: itemType ? itemType.id : null,
                isViewMode: isViewMode,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.loadItemTypeDetails();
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
        this.loadItemTypeDetails();
    }

    public applyFilters() {
        this.isOpened = false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = [];
        let nestedStatus = [];
        if (this.filterFormGroup.controls.name.value) {
          filters.push({ field: 'name', value: this.filterFormGroup.controls.name.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.isActive.value) {
            if (this.filterFormGroup.controls.isActive.value.length > 1) {
                this.filterFormGroup.controls.isActive.value.forEach((item) => {
                    nestedStatus.push({ field: 'isActive', value: item, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.isActive.value.length == 1) {
                nestedStatus.push({ field: 'isActive', value: this.filterFormGroup.controls.isActive.value[0], operator: 'eq' })
            }
        }
        if(nestedStatus[0]){
            filters.push({ logic: 'or', filters: nestedStatus })
        }
        this.state.filter = {
          filters: filters,
          logic: 'and'
        }
        this.loadItemTypeDetails();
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
        this.loadItemTypeDetails();
        this.isOpened = false;
    }
}