import { DatePipe } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { CreateDeletedShiftsComponent } from '../create-deleted-shifts/create-deleted-shifts.component';
import { Constants, GlobalFilters } from 'src/shared/constants/constant';
import { debounceTime, distinctUntilChanged, finalize, Subject, Subscription } from 'rxjs';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { FilterDescriptor, State } from '@progress/kendo-data-query';
import moment from 'moment';
import { FilterField } from 'src/shared/models/filter-model';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import * as _ from 'underscore';

@Component({
  selector: 'app-deleted-shifts-details-history',
  standalone: true,
  imports: [GenericSharedModule, SharedPipeModule],
  templateUrl: './deleted-shifts-details-history.component.html',
  styleUrl: './deleted-shifts-details-history.component.scss'
})
export class DeletedShiftsDetailsHistoryComponent {

  private languageFileObject: any;
  public globalSearchPlaceholder = '';
  private searchSubscription: Subscription;
  public readonly searchSubject = new Subject<string | undefined>();
  public isFilterApplied: boolean = false;
  filterForm: UntypedFormGroup;
  private allFilterFields: string[] = [];
  public state: State;
  private filteringMap: Map<string, FilterField> = new Map();
  model: any = {};
  public downloadId: number;
  public gridData: GridDataResult;
  public clientTypes: LookupDetails[] = [];
  public paginationConfig: PagerSettings;
  isOpened: boolean;
  filterClientTypes = [];
  private readonly imageBaseUrl = './../../../assets/images/';
  public subsidiaryList = [];
  private filterFields: string[] = [];
  private readonly viewName = 'Shift';
  public globalFilter;

  @ViewChild('searchField') searchField: ElementRef;

  constructor(
    private router: Router,
    private blockUIService: UILoaderService,
    private config: Configuration,
    private dataService: DataService,
    public paginationService: PaginationConfigService,
    private datepipe: DatePipe,
    private route: ActivatedRoute,
    private notificationService: NotificationHandlerService,
    private formHandler: FormHandlerService,
    private dialog: MatDialog,
  ) {
    this.paginationConfig = this.paginationService.updatePagination();
    this.state = this.paginationService.state;
    this.languageFileObject = this.config.languageFileObject;
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.BillingLanding.join(', ');
    const filterFields = this.config.filterFieldObject.default
      .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
    this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
    this.allFilterFields = [...this.filteringMap.keys()];
    this.filterFields = [...this.filteringMap.values()].filter(f => f.searchOnly !== true).map(f => f.name);
    this.initFilterFormFields();
  }

  ngOnInit(): void {
    this.getRefData();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    this.loadGridData();
  }

  private initFilterFormFields(): void {
    const formFields = {};
    this.filterFields.forEach(ele => {
      formFields[ele] = new UntypedFormControl('');
    });
    this.filterForm = new UntypedFormGroup(formFields);
  }

  openDialogCreateShiftReport(): void {
    const dialogRef = this.dialog.open(CreateDeletedShiftsComponent, {
      data: {
        title: "Create Shifts",
        clientTypes: this.clientTypes,
        subsidiary: this.subsidiaryList,
        submitCallback: (result) => this.postUpdateAction(result)
      },
      width: '48%',
      height: '100%',
      position: { right: '0', top: '0' }
    });
  }

  clearFilters() {
    this.router.navigate(['./dashboard/roster/deleted-shifts', {}]);
    this.loadGridData();
  }

  filterFormReset() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterForm.reset();
    this.isOpened = false;
    this.globalFilter = "";
    const state = this.getDefaultFilter('or');
    this.dataStateChange(state);
  }

  getRefData() {
    const url: string = this.config.referenceData + '[{"typeId":14,"filterId":null,"userId":null},{"typeId":32,"filterId":null,"userId":null}]';
    var params: any = {};
    this.filterClientTypes.push({ name: "All", value: "-1" });
    this.dataService
      .getAllByGet<any>(url, params)
      .subscribe(data => {
        if (data != null && !_.isEmpty(data.returnObject)) {
          this.filterClientTypes.push.apply(this.filterClientTypes, _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.CLIENT_TYPES}) as IReferenceData[], 'name'));
          this.clientTypes = this.filterClientTypes;

          const subsidiaries = _.sortBy(_.where(data.returnObject, {
            typeId: ReferenceDataTypes.USRSUBSIDIARIES
          }) as IReferenceData[], 'name');

          if (subsidiaries.length > 1) {
            this.subsidiaryList = [{ name: "All", value: "-1" }, ...subsidiaries];
          } else {
            this.subsidiaryList = subsidiaries;
          }
        }
      },
        error => () => {
          this.notificationService.error(null);
        });
  }

  downloadFile(downloadLink: string) {
    if (!_.isEmpty(downloadLink)) {
      window.location.assign(downloadLink);
    }
  }

  filterFormSubmit(): void {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = true;
    this.isOpened = false;
    this.loadGridData();
  }

  public invokeGlobalSearch(event) {
    this.isFilterApplied = false;
    this.filterForm.reset();
    this.globalFilter = event;
    this.loadGridData();
  }

  postUpdateAction(result: any) {
    if (result) {
      this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Title.ReportGenerated, title: "" });
      this.loadGridData();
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

  getDownloadImage(blobUrl: string): string {
    return this.imageBaseUrl + (!!blobUrl ? "feather-download-cloud-g.svg" :
      "feather-download-cloud-o.svg");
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
    this.loadGridData();
  }

  private formatData(value: any, dataType: string): any {
    switch (dataType) {
      case 'date':
        return value ? moment(value, Constants.DATE_FILTER_FMT).toDate() : null;
      case 'dateTime':
        return value ? moment(value, Constants.DATE_TIME_FILTER_FMT).toDate() : null;
      default:
        return value ? value : null;
    }
  }

  loadGridData() {
    this.blockUIService.startBlockUILoader();

    var startDate = null;
    var endDate = null;
    var createdDate = null;
    var clientType = null;
    var orderByColumnName;
    var sortOrder;

    if (this.filterForm.controls.clientType.value) {
      clientType = this.filterForm.controls.clientType.value;
    }
    if (this.filterForm.controls.fromDateWithoutTime.value) {
      startDate = moment(this.filterForm.controls.fromDateWithoutTime.value).utcOffset(0, true).format('YYYY-MM-DD');
    }
    if (this.filterForm.controls.toDateWithoutTime.value) {
      endDate = moment(this.filterForm.controls.toDateWithoutTime.value).utcOffset(0, true).format('YYYY-MM-DD');
    }
    if (this.filterForm.controls.createdDateWithoutTime.value) {
      createdDate = moment(this.filterForm.controls.createdDateWithoutTime.value).utcOffset(0, true).format('YYYY-MM-DD');
    }
    if (this.state.sort != undefined) {
      orderByColumnName = this.state.sort[0]?.field;
      sortOrder = this.state.sort[0]?.dir;
    }
    const actionUrl = 'BackgroundTask' + '/' + 'DeletedShiftReportHistoryData';

    const params: any = {
      startDateFilter: startDate,
      endDateFilter: endDate,
      createdDateFilter: createdDate,
      clientType: clientType,
      globalSearch: this.globalFilter,
      orderByColumnName: orderByColumnName,
      sortOrder: sortOrder,
      skip: this.state.skip,
      take: this.state.take
    };

    this.dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.globalFilter = "";
            this.model = data.returnObject.deletedShiftHistory;
            this.model.forEach((d) => {
              if (d.startDate) {
                d.fromDateWithoutTime = new Date(d.startDate);
                d.fromDateWithoutTime.setHours(0, 0, 0, 0)
              }
              if (d.endDate) {
                d.toDateWithoutTime = new Date(d.endDate);
                d.toDateWithoutTime.setHours(0, 0, 0, 0)
              }
              if (d.createdDate) {
                d.createdDateWithoutTime = new Date(d.createdDate);
                d.createdDateWithoutTime.setHours(0, 0, 0, 0)
              }
            });
            if (this.downloadId)
              this.model = this.model.filter(x => x.id == this.downloadId);
            this.gridData = this.gridData = { data: data.returnObject.deletedShiftHistory ? data.returnObject.deletedShiftHistory : [], total: data.returnObject.total }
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

  closeModal() {
    this.isOpened = false;
  }

  searchTextChanged(event) {
    this.searchSubject.next(event.target.value);
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }
}
