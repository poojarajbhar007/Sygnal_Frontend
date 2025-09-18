import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from '../../../../shared/models/PermissionList.model';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { Subject, Subscription } from "rxjs";
import moment from 'moment';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'form-builder-landing-component',
    templateUrl: './form-builder-landing.component.html',
    styleUrls: ['./form-builder-landing.component.scss']
})
export class FormBuilderLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    public statusList: any[];
    public formStatus: any[];
    public formCategoryList: any[] = Array();
    formCategoryId: number;
    public listFormCategory: any;
    private languageFileObject: any;
    public formCategoryListDropDown: any[] = Array();
    public formCategoryCreateList: any[] = Array();
    public formListView: boolean = false;
    public isLoading: boolean;
    public filterFormGroup: UntypedFormGroup;
    public isOpened: boolean = false;
    public date = new Date(2023, 1, 1, 0, 0, 0);
    public defaultStatus = {
        name: 'Select Status',
        value: null
    };
    public defaultFormCategory = {
        name: 'Select Form Category',
        value: null
    };
    public defaultPublishedValue = {
        name: 'Select Published Status',
        value: null
    };
    public publishedStatusArray = [{name:'Yes', value: 'Yes'}, {name:'No', value: 'No'}];
    public statusArray = [{name:'Active', value: 'Active'}, {name:'Inactive', value: 'Inactive'}, {name:'Archived', value: 'Archived'}];
    public formCategoryArray = [{ name: 'Agreement Forms', value: 'Agreement Forms' }, { name: 'NDIS-Agreement', value: 'NDIS-Agreement' }, { name: 'Client Details', value: 'Client Details' },
    { name: 'Incident Primary', value: 'Incident Primary' }, { name: 'Incident Secondary', value: 'Incident Secondary' }, { name: 'Team Member Details', value: 'Team Member Details' }, { name: 'RFI Form', value: 'RFI Form' }, { name: 'Placement Form', value: 'Placement Form' }, { name: 'HR Document', value: 'HR Document' }, { name: 'Client Documents', value: 'Client Documents' }];

    private searchSubscription: Subscription;
    public readonly searchSubject = new Subject<string | undefined>();
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private route: ActivatedRoute
        , private router: Router
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration,
        private blockUIService: UILoaderService,
        public _paginationService: PaginationConfigService,
        private notificationService: NotificationHandlerService, private confirmationDialog: MatDialog
        , private permissionsService: NgxPermissionsService) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.languageFileObject = this.configService.languageFileObject;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.FormsBuilderLanding.join(', ');
    }

    ngOnInit() {
        this.pageload();
        this.initializeFormData();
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

    public initializeFormData(){
        this.filterFormGroup = new UntypedFormGroup({
          name: new UntypedFormControl(null),
          formCategoryName: new UntypedFormControl(null),
          dateOfExpenseWithoutTime: new UntypedFormControl(null),
          isLatestPublishedText: new UntypedFormControl(null),
          version: new UntypedFormControl(null),
          isPublishedText: new UntypedFormControl(null),
          publishedDate: new UntypedFormControl(null),
      });
      }

    public pageload() {
        // this.bindStatus();
        this.getForms();
        this.getReferenceData();
        this.bindFormCategory();
    }

    // bindStatus() {
    //     this.statusList = [{ 'status': 'Active', 'isActive': true }, { 'status': 'Inactive', 'isActive': false }];
    //     this.formStatus = [{ name: 'Active', isLatestPublishedText: 'Active' }, { name: 'Inactive', isLatestPublishedText: 'Inactive' }, { name: 'Archived', isLatestPublishedText: 'Archived' }];
    // }

    bindFormCategory() {

        this.formCategoryList = [{ 'formCategory': 'Agreement', 'formCategoryName': 'Agreement' }, { 'formCategory': 'NDIS', 'formCategoryName': 'NDIS' }];

        _.each(this.listFormCategory, function (item) {
            if (item.isDefault) {
                var obj = { 'formCategory': item.name, 'formCategoryName': item.name, 'formCategoryId': +item.value };
                this.formCategoryList.push(obj)
                this.formCategoryCreateList.push(item)
            }

            var obj = { 'formCategory': item.name, 'formCategoryName': item.name, 'formCategoryId': +item.value };
            this.formCategoryListDropDown.push(obj)
        }, this);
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
              field: "formCategoryName",
              value: event,
              operator: "contains"
            },
            {
              field: "isLatestPublishedText",
              value: event,
              operator: "eq"
            },
            {
              field: "version",
              value: event,
              operator: "eq"
            },
            {
              field: "isPublishedText",
              value: event,
              operator: "eq"
            },
            {
              field: "publishedUser",
              value: event,
              operator: "contains"
            }
          ];
        }
        this.getForms();
    }

    searchFilter(event) {
        this.searchSubject.next(event);
      }

    applyFilter(){
        let filters = [];
        this.isOpened = false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        if (this.filterFormGroup.controls.name.value) {
            filters.push({ field: 'name', value: this.filterFormGroup.controls.name.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.formCategoryName.value) {
            filters.push({ field: 'formCategoryName', value: this.filterFormGroup.controls.formCategoryName.value, operator: "eq" })
        }
        if (this.filterFormGroup.controls.isPublishedText.value) {
            filters.push({ field: 'isPublishedText', value:this.filterFormGroup.controls.isPublishedText.value, operator: "eq" })
        }
        if (this.filterFormGroup.controls.isLatestPublishedText.value) {
            filters.push({ field: 'isLatestPublishedText', value: this.filterFormGroup.controls.isLatestPublishedText.value, operator: "eq" })
        }
        if (this.filterFormGroup.controls.version.value) {
            filters.push({ field: 'version', value: this.filterFormGroup.controls.version.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.publishedDate.value) {
            filters.push({ field: 'publishedDate', value: moment(this.filterFormGroup.controls.publishedDate.value).format("YYYY-MM-DD"), operator: "eq" })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getForms();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    resetFilter() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.getForms();
        this.isOpened = false;
    }

    toggleFilterModal(){
        this.isOpened = !this.isOpened;
    }

    getForms() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderLandingController;
        const params: any = {
            ...this.state
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.gridData = {data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total};
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, error => {
                this.notificationService.error(null);
              });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getForms();
    }

    navigate(id = '', isView = true) {
        this.router.navigate(['./dashboard/form-builder/form-builder-create', (id === '') ? { formCategoryId: this.formCategoryId } : { id: id, isView: isView }]);
    }

    navigateToBack() {
        this.router.navigate(['./dashboard/landing']);
    }

    onItemClick(event: any) {
        this.formCategoryId = Number(event.value);
        this.navigate();
    }

    getReferenceData() {

        var refernceData = this.route.snapshot.data['referenceData']['returnObject'];

        if (refernceData && refernceData !== null) {
            this.listFormCategory = _.sortBy(_.where(refernceData, { typeId: ReferenceDataTypes.FORMCATEGORY }) as IReferenceData[], 'name');
        }
    }

    getToolTip(dataItem) {
        if (!((dataItem.isCreatedAllowed && !dataItem.isPublished) || !dataItem.isCreatedAllowed)) {
            return this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.Grid.TooltipView
        }
        else {
            return this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.Grid.TooltipEdit
        }
    }

    copy(id: number = 0) {
        this.router.navigate(['./dashboard/form-builder/form-builder-create', { id: id, isCopy: true }]);
    }

    navigateToFormTemplate(id: number , formName :string) {
        this.router.navigate(['./dashboard/form-builder/form-template/form-template-landing', { formHeaderId: id, formHeaderName : formName }]);
    }

    getConsentToFormRetire(id: number) {
        let modelObject = {
            message: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.UserConsentMsg,
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.retireForm(id);
            }
        });
    }

    retireForm(item: any) {
        this.isLoading = true;
        const url = this.configService.formBuilderController + 'RetireDynamicForm';
        this._dataService.add<any>(url, { formId: Number(item.id) })
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.FormRetiredMsg, title: '' });
                        item.isRetired = true;
                        item.isLatestPublishedText = this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.ArchivedStatus;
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

    onCellClick(dataItem) {
        if(dataItem?.id != undefined && dataItem?.id > 0){
            if(!((dataItem.isCreatedAllowed && !dataItem.isPublished) || !dataItem.isCreatedAllowed)){
                this.router.navigate(['./dashboard/form-builder/form-builder-create',{ id: dataItem.id, isView: false }])
            }
        }
    }
}

export const FormCategory = {
    agreement: 1,
    ndis: 2
}


