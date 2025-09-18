import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import * as _ from 'underscore';
import { FilterField } from 'src/shared/models/filter-model';
import { SupplierManageComponent } from '../supplier-manage/supplier-manage.component';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { DataService } from 'src/shared/services/global/data.service';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { Subject, Subscription } from "rxjs";
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
  selector: 'app-supplier-list',
  templateUrl: './supplier-list.component.html',
  styleUrls: ['./supplier-list.component.scss']
})
export class SupplierListComponent implements OnInit, OnDestroy {

  private model: any = {};
  private languageFileObject: any;
  private allFilterFields: string[] = [];
  private filterFields: string[] = [];
  private filteringMap: Map<string, FilterField> = new Map();
  private readonly viewName = 'Supplier';

  public gridData: GridDataResult;
  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];

  public filterForm: UntypedFormGroup;
  public search = '';
  public stateList: any[] = [];
  public subsidiaryList: any[] = [];
  public isOpened: boolean = false;
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public isFilterApplied: boolean = false;
  public globalSearchPlaceholder = '';
  
  @ViewChild('searchField') searchField: ElementRef;

  constructor(private blockUIService: UILoaderService, private dataService: DataService, private dialog: MatDialog, private notificationService: NotificationHandlerService, private configService: Configuration,
    public paginationService: PaginationConfigService, private route: ActivatedRoute) {
    this.paginationConfig = this.paginationService.updatePagination();
    this.state = this.paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;
    setTimeout(() => {
      const filterFields = this.configService.filterFieldObject.default
        .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
      this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
      this.allFilterFields = [...this.filteringMap.keys()];
      this.filterFields = [...this.filteringMap.values()].filter(f => f.searchOnly !== true).map(f => f.name);
      this.initFilterFormFields();
    }, 100);
  }

  ngOnInit(): void {
    this.loadData();
    this.getReferenceData();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.SupplierLanding.join(', ');
  }
  
  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.state.filter.filters.map(f => (f['field'] === "updatedDate" ? f['operator'] = "eq" : f['operator'] = f['operator']));
    this.loadData();
  }

  openCreateDialog(id?: number) {
    const dialogRef = this.dialog.open(SupplierManageComponent, {
      data: {
        title: !id || id < 1 ? this.languageFileObject.default.App.Dashboard.Settings.Supplier.CreateSupplier :
          this.languageFileObject.default.App.Dashboard.Settings.Supplier.EditSupplier,
        id: id,
        stateList: this.stateList,
        subsidiaryList: this.subsidiaryList,
        submitCallback: (result) => this.postUpdateAction(result)
      },
      width: '48%',
      height: '100%',
      panelClass: 'responsive-dialog',
      position: { right: '0', top: '0' }
    });
  }

  postUpdateAction(result: any) {
    if (result) {
      this.loadData();
    }
  }

  public searchTextChanged(event) {
    this.searchSubject.next(event);
  }

  public invokeGlobalSearch(event){
    this.isFilterApplied = false;
    this.filterForm.reset();
    const state = this.getDefaultFilter('or');
    if (this.search.length > 0) {
      this.allFilterFields.forEach((ele) => {
        state['filter']['filters'].push({
          field: ele,
          operator: 'contains',
          value: this.search,
        });
      });
    }
    this.dataStateChange(state);
  }

  public toggleFilterModal(){
    this.isOpened = !this.isOpened;
  }

  public resetFilters(){
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterForm.reset();
    this.isOpened = false;
    const state = this.getDefaultFilter('or');
    this.dataStateChange(state);
  }

  public applyFilters() {
    this.isOpened = false;
    this.searchField.nativeElement.value = '';
    const state = this.getDefaultFilter('and');

    let filters = [];
    let nestedFilterSubsidiaries = [];
    if (this.filterForm.controls.name.value) {
      state['filter']['filters'].push({ field: 'name', value: this.filterForm.controls.name.value, operator: "contains" })
    }
    if (this.filterForm.controls.subsidiaries.value && this.filterForm.controls.subsidiaries.value.length !== this.subsidiaryList.length) {
      if (this.filterForm.controls.subsidiaries.value.length > 1) {
        this.filterForm.controls.subsidiaries.value.forEach((item) => {
          nestedFilterSubsidiaries.push({ field: 'subsidiaries', value: item.name, operator: 'contains' })
        })
      }
      else if (this.filterForm.controls.subsidiaries.value.length == 1) {
        nestedFilterSubsidiaries.push({ field: 'subsidiaries', value: this.filterForm.controls.subsidiaries.value[0].name, operator: 'contains' })
      }
    }
    if (this.filterForm.controls.createdByName.value) {
      state['filter']['filters'].push({ field: 'createdByName', value: this.filterForm.controls.createdByName.value, operator: "contains" })
    }
    if (nestedFilterSubsidiaries[0]) {
      state['filter']['filters'].push({ logic: 'or', filters: nestedFilterSubsidiaries })
    }
    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    this.dataStateChange(state);
    if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
      this.isFilterApplied = true;
    } else {
      this.isFilterApplied = false;
    }
  }

  private getDefaultFilter(logic): DataStateChangeEvent {
    const state: DataStateChangeEvent = {
      skip: 0,
      take: this.state.take,
    };
    state['filter'] = {
      logic: logic,
      filters: []
    };

    return state;
  }

  private getReferenceData() {
    var refData = this.route.snapshot.data['referenceData']['returnObject'];
    if (refData && refData !== null) {
      this.stateList = _.sortBy(_.where(refData, { typeId: ReferenceDataTypes.STATES }) as IReferenceData[], 'name');
      this.subsidiaryList = _.sortBy(_.where(refData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[], 'name');
    }
  }

  private initFilterFormFields(): void {
    const formFields = {};
    this.filterFields.forEach(ele => {
      formFields[ele] = new UntypedFormControl('');
    });
    this.filterForm = new UntypedFormGroup(formFields);
  }

  private loadData() {
    this.getSuppliers();
  }

  onCellClick(dataItem) {
    this.openCreateDialog(dataItem?.id);
  }

  getSuppliers() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.supplierController + 'GetSupplierListForGrid';
    const params: any = {
      ...this.state
    };
    this.dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!_.isEmpty(data.returnObject)) {
            this.model = data.returnObject.data;
            this.model.forEach((d) => {
              if (d.updatedDate) {
                d.updatedDateWithoutTime = new Date(d.updatedDate);
                d.updatedDateWithoutTime.setHours(0, 0, 0, 0)
              }
            });
            this.gridData = { data: data.returnObject.data ? this.model : [], total: data.returnObject.total };
          }
        }
        else {
          this.notificationService.error(null);
        }
      },
        error => {
          this.notificationService.error(null);
        });
  }
}
