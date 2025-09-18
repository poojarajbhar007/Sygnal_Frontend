import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router, ActivatedRoute } from '@angular/router';
import { DataService } from 'src/shared/services/global/data.service';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { FilterDescriptor, State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { RosterViewDownloadDialogComponent } from '../roster-view-download-dialog/roster-view-download-dialog.component';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { FilterField } from 'src/shared/models/filter-model';
import moment from 'moment';
import { ClientTypes, Constants, GlobalFilters, RosterBillablesTemplate } from 'src/shared/constants/constant';
import { SignalRService } from 'src/shared/services/global/signalr-service/signalr-service';
import { Subject, Subscription } from "rxjs";
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';

@Component({
  selector: 'app-roster-download-history',
  templateUrl: './roster-download-history-view.component.html',
  styleUrls: ['./roster-download-history-view.component.scss']
})
export class RosterDownloadHistoryViewComponent implements OnInit, OnDestroy {
  public gridData: GridDataResult;
  model: any = {};
  private userId: number;

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];

  public downloadId: number;
  private languageFileObject: any;

  public yesNoOptions: any[] = [{ name: 'Agency', includeAgencyBilling: true }, { name: 'Debtor', includeAgencyBilling: false }];
  formHeaderId: any;
  formHeaderAnswersId: any;
  isOpened: boolean;

  filterForm: UntypedFormGroup;
  public search = '';
  public isFilterApplied: boolean = false;
  private filteringMap: Map<string, FilterField> = new Map();

  private allFilterFields: string[] = [];
  private filterFields: string[] = [];
  private readonly viewName = 'Roaster';
  private readonly imageBaseUrl = './../../../assets/images/';
  public globalSearchPlaceholder = '';
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public rosterBillablesTemplate = RosterBillablesTemplate;

  filterCreatedbyList: any;
  
  @ViewChild('searchField') searchField: ElementRef;
  public filterTemplateTypeList: any = [
    { value: 1, name: 'Standard resource template' },
    { value: 2, name: 'Roster with Billables template - ICare - Resource' },
    { value: 3, name: 'Roster with Billables template - NDIS - Resource' },
    { value: 4, name: 'Roster with Billables template - ICare - Client' },
    { value: 5, name: 'Roster with Billables template - NDIS - Client' },
    { value: 6, name: 'Standard Client template' }
  ];
  public clientTypeList: any[] = [];
  public clientTypes = ClientTypes;

  constructor(private dialog: MatDialog, private router: Router, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService, private route: ActivatedRoute, private signalRService: SignalRService) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;
    setTimeout(() => {
      const filterFields = this.configService.filterFieldObject.default
        .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
      this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
      this.allFilterFields = [...this.filteringMap.keys()];
      this.filterFields = [...this.filteringMap.values()].filter(f => f.searchOnly !== true).map(f => f.name);
      this.initFilterFormFields();
    }, 100);
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.RosterDownloadHistoryLanding.join(', ');
  }

  ngOnInit(): void {
    this.clientTypeList = _.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_TYPES }) as IReferenceData[]).filter(elm => elm.value != this.clientTypes.groupHome && elm.value != this.clientTypes.nonBillable);
    this.updateFilterTemplateTypes();
    this.route.params.subscribe(params => {
      this.downloadId = params['downloadId'];
      if (this.downloadId) {
        this.state.filter.filters = [{
          field: 'id',
          value: this.downloadId,
          operator: 'eq'
        }];
        this.loadData();
      }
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
    this.getRosterDownloadHistory();
  }

  navigateToPreviousStage() {
    this.router.navigate(['./dashboard/landing']);
  }

  loadData() {
    this.getRosterDownloadHistory();
  }

  getRosterDownloadHistory() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.backgroundTaskController + "GetRosterReportList";
    var params: any = {
      ...this.state
    };
    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.model = data.returnObject;
            this.model.data.forEach((d) => {
              if (d.fromDate) {
                d.fromDate = new Date(d.fromDate);
                d.fromDate.setHours(0, 0, 0, 0)
              }
              if (d.toDate) {
                d.toDate = new Date(d.toDate);
                d.toDate.setHours(0, 0, 0, 0)
              }
            });
            if (this.downloadId)
              this.model = this.model.filter(x => x.id == this.downloadId);
              this.gridData = {data: data.returnObject.data ? this.model.data : [], total: this.model.total}
              this.getCreatedByList();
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
    this.router.navigate(['./dashboard/roster/roster-download-history', {}]);
    this.loadData();
  }

  openDialogCreateRosterDownload(): void {
    const dialogRef = this.dialog.open(RosterViewDownloadDialogComponent, {
      data: {
        title: "Create Client",
        formHeaderId: this.formHeaderId,
        formHeaderAnswersId: this.formHeaderAnswersId,
        clientTypeList : this.clientTypeList,
        templateList: this.filterTemplateTypeList,
        submitCallback: (result) => this.postUpdateAction(result)
      },
      width: '48%',
      height: '100%',
      position: { right: '0', top: '0' }
    });
  }
  postUpdateAction(result: any) {
    if (result) {
      this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.Roster.RosterDownloadHistory.ReportGenerationInProgress, title: "" });
      this.loadData();
    }
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  closeModal() {
    this.isOpened = false;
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
    if (this.filterForm.controls.templateType.value) {
      state['filter']['filters'].push({ field: 'templateTypeId', value: this.filterForm.controls.templateType.value, operator: "eq" })
    }
    if (this.filterForm.controls.createdByName.value) {
      state['filter']['filters'].push({ field: 'createdById', value: this.filterForm.controls.createdByName.value, operator: "eq" })
    }
    if (this.filterForm.controls.fromDate.value) {
      state['filter']['filters'].push({ field: 'fromDate', value: moment(this.filterForm.controls.fromDate.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
    }
    if (this.filterForm.controls.toDate.value) {
      state['filter']['filters'].push({ field: 'toDate', value: moment(this.filterForm.controls.toDate.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
    }
    if (this.filterForm.controls.createdDate.value) {
      state['filter']['filters'].push({ field: 'createdDate', value: moment(this.filterForm.controls.createdDate.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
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
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterForm.reset();
    this.isOpened = false;
    const state = this.getDefaultFilter('or');
    this.dataStateChange(state);
  }

  public invokeGlobalSearch(event) {
    this.isFilterApplied = false;
    this.filterForm.reset();
    const state = this.getDefaultFilter('or');
    if (event.length > 0) {
      this.allFilterFields.forEach((ele) => {
        if (ele === 'templateType' || ele === 'clients' || ele === 'resources' || ele === 'createdByName') {
          state['filter']['filters'].push({
            field: ele,
            operator: 'contains',
            value: this.formatData(event, this.filteringMap.get(ele).dataType.toString()),
          });
        }
      });
    }
    this.dataStateChange(state);
  }

  searchTextChanged(event) {
    this.searchSubject.next(event.target.value);
  }

  private formatData(value: any, dataType: string): any {
    switch (dataType) {
      case 'date':
        return moment(value, Constants.DATE_FILTER_FMT).toDate();
      case 'dateTime':
        return moment(value, Constants.DATE_TIME_FILTER_FMT).toDate();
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

  getCreatedByList(): any{
    const createdByList = this.gridData.data.map(o => ({ name: o.createdByName, value: o.createdById}));
    const ids = createdByList.map(({ value }) => value);
    this.filterCreatedbyList = createdByList.filter(({ value }, index) => !ids.includes(value, index + 1));
  }

  updateFilterTemplateTypes() {
    this.filterTemplateTypeList = this.filterTemplateTypeList.map((template: any) => {
      if (template.value === this.rosterBillablesTemplate.StandardResourceTemplate || template.value === this.rosterBillablesTemplate.StandardClientTemplate) return template;

      const isICare = template.value === this.rosterBillablesTemplate.RosterWithBillablesResourceTemplate_ICare ||
        template.value === this.rosterBillablesTemplate.RosterWithBillablesClientTemplate_ICare;
      const isNDIS = template.value === this.rosterBillablesTemplate.RosterWithBillablesResourceTemplate_NDIS ||
        template.value === this.rosterBillablesTemplate.RosterWithBillablesClientTemplate_NDIS;

      const typeMatch = this.clientTypeList.find((type: any) =>
        (isICare && type.value === this.clientTypes.icare.toString()) ||
        (isNDIS && type.value === this.clientTypes.ndis.toString())
      );

      if (typeMatch) {
        const updatedName = template.name.replace(isICare ? 'ICare' : 'NDIS', typeMatch.name);
        return { ...template, name: updatedName };
      }

      return template;
    });
  }
}
