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
import { ConfirmationDialogComponent } from '../../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { ItemBuilderCreateComponent } from '../item-builder-create/item-builder-create.component';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'item-builder-landing',
    templateUrl: './item-builder-landing.component.html',
    styleUrls: ["./item-builder-landing.component.scss"]
})

export class ItemBuilderLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public itemList: any[] = [];
    public isItemCreateAllowed: boolean = false;
    public isItemRetirementAllowed: boolean = false;
    public statusTypes: any[] = [{ name: 'Active', isRetired: false }, { name: 'Retired', isRetired: true }];
    public statusTypesarray: any[] = [{ name: 'Active', value: true }, { name: 'Retired', value: false }];
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public languageFile: any;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private dialog: MatDialog, private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private confirmationDialog: MatDialog
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.languageFile = configs.languageFileObject; 
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ItemBuilderLanding.join(', ');
    }

    ngOnInit(): void {
        this.isItemCreateAllowed = this.permissionsService.getPermission(PermissionList.ItemCreate) ? true : false;
        this.isItemRetirementAllowed = this.permissionsService.getPermission(PermissionList.ItemRetirement) ? true : false;

        this.loadItemBuilderDetails();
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
            itemName: new UntypedFormControl(null),
            itemType: new UntypedFormControl(null),
            isActive: new UntypedFormControl(null)
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadItemBuilderDetails();
    }

    loadItemBuilderDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.itemBuilderController + 'GetItemList';

        var params: any = { ...this.state };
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

    retireItemConfirmation(item: any) {

        let modelObject = {
            message: "Are you sure you want this Item to be retired?",
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.retireItem(item);
            }
        });
    }

    retireItem(item: any) {
        
        const url = this.configs.itemBuilderController + 'DeleteItem';
        var params = { ItemId: item['id']};
        this._dataService.add<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.App.Dashboard.ClientManage.ClientAddress.Landing.Grid.RetiredMsg, title: "" });
                        this.loadItemBuilderDetails();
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

    openDialogCreateItemBuilder(itemId?: any): void {
        const dialogRef = this.dialog.open(ItemBuilderCreateComponent, {
            data: {
                title: itemId ? "Edit Item" : "Create Item",
                itemId: itemId,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.loadItemBuilderDetails();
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
              field: "itemName",
              value: event,
              operator: "contains"
            },
            {
              field: "itemType",
              value: event,
              operator: "contains"
            }
          ];
        }
        this.loadItemBuilderDetails();
    }

    public applyFilters() {
        this.isOpened = false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = [];
        let nestedStatus = [];
        if (this.filterFormGroup.controls.itemName.value) {
          filters.push({ field: 'itemName', value: this.filterFormGroup.controls.itemName.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.itemType.value) {
          filters.push({ field: 'itemType', value: this.filterFormGroup.controls.itemType.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.isActive.value) {
            if (this.filterFormGroup.controls.isActive.value.length > 1) {
                this.filterFormGroup.controls.isActive.value.forEach((item) => {
                    nestedStatus.push({ field: 'isRetired', value: item.value, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.isActive.value.length == 1) {
                nestedStatus.push({ field: 'isRetired', value: !this.filterFormGroup.controls.isActive.value[0]?.value, operator: 'eq' })
            }
        }
        if(nestedStatus[0]){
            filters.push({ logic: 'or', filters: nestedStatus })
        }
        this.state.filter = {
          filters: filters,
          logic: 'and'
        }
        this.loadItemBuilderDetails();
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
        this.loadItemBuilderDetails();
        this.isOpened = false;
    }
}