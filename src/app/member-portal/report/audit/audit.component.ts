import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { DataService } from 'src/shared/services/global/data.service';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { FilterDescriptor, State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { Configuration } from 'src/shared/utilities/configuration';
import moment from 'moment';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { Constants, GlobalFilters } from 'src/shared/constants/constant';
import { FilterField } from 'src/shared/models/filter-model';
import { Subject, Subscription } from "rxjs";

@Component({
  selector: 'app-audit',
  templateUrl: './audit.component.html',
  styleUrls: ['./audit.component.scss']
})
export class AuditComponent implements OnInit, OnDestroy {

  public gridData: GridDataResult;
  model: any = {};
  public isLoading: boolean;

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  filterForm: UntypedFormGroup;
  isOpened: boolean;

  public search = '';
  private filteringMap: Map<string, FilterField> = new Map();
  private allFilterFields: string[] = [];
  private filterFields: string[] = [];
  private readonly viewName = 'Audit';

  public channelOptions: any[] = [{ name: 'Web', channel: 'Web' }, { name: 'Mobile', channel: 'Mobile' }];
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public isFilterApplied: boolean = false;
  public globalSearchPlaceholder = '';
  public globalSearch = null;
  public filterActionDate = null;
  public filterUserId = null;
  public filterModuleId = null;

  filterActionUserList: any;
  filterModuleList: any;
  
  @ViewChild('searchField') searchField: ElementRef;

  constructor(private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    public _paginationService: PaginationConfigService) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    setTimeout(() => {
      const filterFields = this.configService.filterFieldObject.default
        .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
      this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
      this.allFilterFields = [...this.filteringMap.keys()];
      this.filterFields = [...this.filteringMap.values()].filter(f => f.searchOnly !== true).map(f => f.name);
      this.initFilterFormFields();
    }, 100);
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.AuditLanding.join(', ');
  }

  ngOnInit(): void {
    this.loadData();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
      this.gridData.data = this.gridData.data.map(item => ({
        ...item,
        showFull: false
      }));
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.state.filter.filters = this.state.filter.filters.filter(filter => {
      if (filter.hasOwnProperty('field')) {
        const field = (<FilterDescriptor>filter).field;
        return field !== 'fromDateWithoutTime' && field !== 'toDateWithoutTime' && field !== 'createdDateWithoutTime' && field !== 'createdByName';
      }
      return true;
    });
    this.loadData();
  }

  loadData() {
    this.getGridData();
  }

  getGridData() {
    this.isLoading = true;

    const actionUrl = this.configService.auditController + this.configService.getAudits;
    var orderByColumnName = null;
    var sortOrder = null;
    
    if(this.state.sort != undefined)
    {
      orderByColumnName = this.state.sort[0]?.field;
      sortOrder = this.state.sort[0]?.dir;
    }

    const params: any = {
      GlobalSearch : this.globalSearch,
      FilterActionDate : this.filterActionDate,
      FilterUserId : this.filterUserId,
      FilterModuleId : this.filterModuleId,
      OrderByColumnName : orderByColumnName,
      SortOrder : sortOrder,
      skip : this.state.skip,
      take : this.state.take
    };
    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.model = data.returnObject.auditData;
            this.model.forEach((d) => {
              if (d.createdDate) {
                d.createdDate = moment.utc(d.createdDate);
                d.createdDateWithoutTime = new Date(d.createdDate);
                d.createdDateWithoutTime.setHours(0, 0, 0, 0)
              }
            });
            this.gridData = this.gridData = { data: data.returnObject.auditData ? data.returnObject.auditData : [], total: data.returnObject.totalCount }
            this.getActionUserList();
            this.getModuleList();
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

  private initFilterFormFields(): void {
    const formFields = {};
    this.filterFields.forEach(ele => {
      formFields[ele] = new UntypedFormControl('');
    });
    this.filterForm = new UntypedFormGroup(formFields);
  }

  filterFormSubmit(): void {
    this.searchField.nativeElement.value = '';
    this.isOpened = false;
    const state = this.getDefaultFilter('and');

    let filters = [];
    if (this.filterForm.controls.module.value) {
      this.filterModuleId = this.filterForm.controls.module.value;
    }
    if (this.filterForm.controls.actionUser.value) {
      this.filterUserId = this.filterForm.controls.actionUser.value;
    }
    if (this.filterForm.controls.createdDateWithoutTime.value) {
      this.filterActionDate = moment(this.filterForm.controls.createdDateWithoutTime.value).utcOffset(0, true).format(Constants.DATE_FMT_AUDIT_REPORT);
    }
    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    this.dataStateChange(state);
    if (this.filterModuleId !== null || this.filterUserId !== null || this.filterActionDate !== null) {
      this.isFilterApplied = true;
    } else {
      this.isFilterApplied = false;
    }
  }

  filterFormReset() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.state.filter.filters = [];
    this.filterModuleId = null;
    this.filterUserId = null;
    this.filterActionDate = null;
    this.filterForm.reset();
    this.loadData();
    this.isOpened = false;
  }

  searchTextChanged(event) {
    this.globalSearch = event.target.value;
    this.searchSubject.next(event.target.value);
  }

  public invokeGlobalSearch(event){
    this.isFilterApplied = false;
    this.filterForm.reset();
    const state = this.getDefaultFilter('or');
    if (event.length > 0) {
      this.allFilterFields.forEach((ele) => {
        state['filter']['filters'].push({
          field: ele,
          operator: 'contains',
          value: this.formatData(event, this.filteringMap.get(ele).dataType.toString()),
        });
      });
    }
    this.dataStateChange(state);
  }

  private formatData(value: any, dataType: string): any {
    switch (dataType) {
      case 'date':
        return value ? moment(value, Constants.DATE_FILTER_FMT).toDate() : null;
      case 'dateTime':
        return value ? moment(value, Constants.DATE_TIME_FILTER_FMT).toDate() : null;
      default:
        return value;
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

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  closeModal() {
    this.isOpened = false;
  }

  getModuleList(): any{
    const actionUrl = this.configService.auditController + "GetModules";
    this._dataService.getAllByGet<any>(actionUrl)
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.filterModuleList  = data.returnObject;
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

  getActionUserList(): any {
    const actionUrl = this.configService.userController + "GetAllUsersList";
    this._dataService.getAllByGet<any>(actionUrl)
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.filterActionUserList = data.returnObject;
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

  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }

  toggleView(dataItem: any): void {
    dataItem.showFull = !dataItem.showFull;
  }

  shouldShowToggle(text: string): boolean {
    return text?.length > 57;
  }
}