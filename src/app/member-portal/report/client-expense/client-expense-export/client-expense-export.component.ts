import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { FilterDescriptor, State, filterBy, process } from '@progress/kendo-data-query';
import moment from 'moment';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Constants, GlobalFilters } from 'src/shared/constants/constant';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import { ClientExpenseCreateComponent } from '../client-expense-create/client-expense-create.component';
import { MatDialog } from '@angular/material/dialog';
import { FilterField, FilterFieldDataType } from 'src/shared/models/filter-model';
import { Subject, Subscription } from "rxjs";

@Component({
  selector: 'app-client-expense-export',
  templateUrl: './client-expense-export.component.html',
  styleUrls: ['./client-expense-export.component.scss']
})
export class ClientExpenseExportComponent implements OnInit, OnDestroy {

  public subsidiryList: any[] = [];
  public clientExpenseStatusList: any[] = [];
  public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
  isFilterHeaderPanelExpanded: boolean;

  public gridData: GridDataResult;
  model: any = {};

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];

  public downloadId: number;
  private languageFileObject: any;
  isOpened: boolean;
  formHeaderId: any;
  formHeaderAnswersId: any;

  filterForm: UntypedFormGroup;
  public search = '';
  public isFilterApplied: boolean = false;
  private filteringMap: Map<string, FilterField> = new Map();

  private filterFields: string[] = [];
  private readonly viewName = 'ClientExpense';
  private readonly imageBaseUrl = './../../../assets/images/';
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public globalSearchPlaceholder = '';
  
  @ViewChild('searchField') searchField: ElementRef;

  constructor(private router: Router, private blockUIService: UILoaderService,
    private paginationService: PaginationConfigService,
    private _dataService: DataService,
    private notificationService: NotificationHandlerService,
    private configService: Configuration,
    private formsHandler: FormHandlerService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
  ) {
    this.paginationConfig = this.paginationService.updatePagination();
    this.state = this.paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientExpenseExportLanding.join(', ');


    setTimeout(() => {
      const filterFields = this.configService.filterFieldObject.default
        .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
      this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
      this.filterFields = [...this.filteringMap.keys()];
      this.initFilterFormFields();
    }, 100);
  }

  public ngOnInit(): void {

    this.route.params.subscribe(params => {
      this.downloadId = params['downloadId'];
      // if (this.downloadId)
      //   this.loadData();
    })
    this.loadData();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.state.filter.filters = this.state.filter.filters.filter(filter => {
      if (filter.hasOwnProperty('field')) {
        const field = (<FilterDescriptor>filter).field;
        return field !== 'fromDate' && field !== 'toDate' && field !== 'createdDate';
      }
      return true;
    });
    this.loadData();
  }

  navigateToPreviousStage() {
    this.router.navigate(['./dashboard/approvals/expenses-approval-landing']);
  }

  loadData() {
    this.getClientExpenseExportViewDetails();
  }

  getClientExpenseExportViewDetails() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.clientExpensesController + "ClientExpenseExportViewDetails";
    const params: any = {
      ...this.state
    };
    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            const response = data.returnObject;
            this.model = response.data;
            if (!_.isEmpty(response)) {
              this.subsidiryList = response.subsidiaryDetails;
              this.clientExpenseStatusList = response.expenseStatusDetails;
              this.clientExpenseStatusList.unshift({ name: 'All', value: -1 });
            }

            this.model.forEach((d) => {
              if (d.fromDate) {
                d.fromDate = new Date(d.fromDate);
                d.fromDate.setHours(0, 0, 0, 0)
              }
              if (d.toDate) {
                d.toDate = new Date(d.toDate);
                d.toDate.setHours(0, 0, 0, 0)
              }
              if (d.createdDate) {
                d.createdDate = moment.utc(d.createdDate);
              }
            });
            if (this.downloadId)
              this.model = this.model.filter(x => x.id == this.downloadId);
              this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total }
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

  downloadFile(downloadLink: string) {
    if (!_.isEmpty(downloadLink)) {
      window.location.assign(downloadLink);
    }
  }

  clearFilters() {
    this.router.navigate(['./dashboard/report/client-expense-export', {}]);
    this.loadData();
  }

  clearFilterForm(){
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterForm.reset();
    this.isOpened = false;
    const state = this.getDefaultFilter('or');
    this.dataStateChange(state);
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  closeModal() {
    this.isOpened = false;
  }

  openDialogCreateClientExpense(): void {
    const dialogRef = this.dialog.open(ClientExpenseCreateComponent, {
      data: {
        title: "Export Client Expense",
        formHeaderId: this.formHeaderId,
        formHeaderAnswersId: this.formHeaderAnswersId,
        subsidiryList: this.subsidiryList,
        submitCallback: (result) => this.postUpdateAction(result)
      },
      width: '48%',
      height: '100%',
      panelClass: 'custom-dialog-wrapper',
      position: { right: '0', top: '0' }
    });
  }

  postUpdateAction(result: any) {
    if (result) {
      this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.Report.ClientExpenseExport.ReportGenerationInProgress, title: "" });;
      this.loadData();
    }
  }

  getDownloadImage(blobUrl: string): string {
    return this.imageBaseUrl + (!!blobUrl ? "feather-download-cloud-g.svg" :
      "feather-download-cloud-o.svg");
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
    if (this.filterForm.controls.createdBy.value) {
      state['filter']['filters'].push({ field: 'createdBy', value: this.filterForm.controls.createdBy.value, operator: "contains" })
    }
    if (this.filterForm.controls.fromDate.value) {
      state['filter']['filters'].push({ field: 'FromDate', value: moment(this.filterForm.controls.fromDate.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
    }
    if (this.filterForm.controls.toDate.value) {
      state['filter']['filters'].push({ field: 'ToDate', value: moment(this.filterForm.controls.toDate.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
    }
    if (this.filterForm.controls.createdDate.value) {
      state['filter']['filters'].push({ field: 'CreatedDate', value: moment(this.filterForm.controls.createdDate.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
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

  filterFormReset() {
    this.filterForm.reset();
    this.isOpened = false;
    const state = this.getDefaultFilter('or');
    this.dataStateChange(state);
  }

  searchTextChanged(event) {
    this.searchSubject.next(event.target.value);
  }

  public invokeGlobalSearch(event){
    this.isFilterApplied = false;
    this.filterForm.reset();
    const state = this.getDefaultFilter('or');
    if (event.length > 0) {
      this.filterFields.forEach((ele) => {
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

  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }
}
