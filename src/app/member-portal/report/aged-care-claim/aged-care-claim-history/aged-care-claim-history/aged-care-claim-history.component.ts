import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from "src/shared/services/global/data.service";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { FilterDescriptor, State } from '@progress/kendo-data-query';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import { FilterField } from 'src/shared/models/filter-model';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import moment from 'moment';
import * as _ from "underscore";
import { Constants, GlobalFilters } from 'src/shared/constants/constant';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { CreateAgedCareClaimComponent } from '../../create-aged-care-claim/create-aged-care-claim/create-aged-care-claim.component';

@Component({
  selector: 'app-aged-care-claim-history',
  templateUrl: './aged-care-claim-history.component.html',
  styleUrls: ['./aged-care-claim-history.component.scss']
})
export class AgedCareClaimHistoryComponent implements OnInit {

  public gridData: GridDataResult;
  public model: any = {};
  public isOpened: boolean;
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];
  public downloadId: number;
  
  public formHeaderId: any;
  public formHeaderAnswersId: any;
  
  subsidiryList: any[] = [];
  customFlags: any[] = [];
  
  filterForm: FormGroup;
  public search = '';
  private filteringMap: Map<string, FilterField> = new Map();

  private filterFields: string[] = [];
  private readonly viewName = 'Billing';
  private readonly imageBaseUrl = './../../../assets/images/';
  public filterCreatedbyList: any;
  public readonly searchSubject = new Subject<string | undefined>();
  private languageFileObject: any;
  private searchSubscription: Subscription;
  public globalSearchPlaceholder = '';

  constructor(
    private dialog: MatDialog,
    private router: Router,
    private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,    
    public _paginationService: PaginationConfigService,
    private route: ActivatedRoute
  ) { 
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;

    setTimeout(() => {
      const filterFields =
        this.configService.filterFieldObject.default.filter(
          (f) => f.viewName === this.viewName
        )[0]?.filterFields || [];
      this.filteringMap = new Map(filterFields.map((f) => [f.name, f]));
      this.filterFields = [...this.filteringMap.keys()];
      this.initFilterFormFields();
    }, 100);
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.AgedCareClaimLanding.join(', ');
  }

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      this.downloadId = params["downloadId"];
      if (this.downloadId) this.getAgedCareClaimHistory();
    });
    this.getCreatedByUsers();
    this.getAgedCareClaimHistory();
    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(500), distinctUntilChanged())
      .subscribe((event) => this.invokeGlobalSearch(event));
    this.getReferenceData();
  }

  private initFilterFormFields(): void {
    const formFields = {};
    this.filterFields.forEach((ele) => {
      formFields[ele] = new FormControl("");
    });
    this.filterForm = new FormGroup(formFields);
  }

  getAgedCareClaimHistory() {
    this.blockUIService.startBlockUILoader();

    const actionUrl =
      this.configService.agedCareClaimController +
      this.configService.getAgedCareClaimDownloadHistory;
    const params: any = {
      ...this.state,
    };
    this._dataService
      .getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              this.model = data.returnObject;
              this.model.data.forEach((d) => {
                if (d.fromDate) {
                  d.fromDateWithoutTime = new Date(d.fromDate);
                  d.fromDateWithoutTime.setHours(0, 0, 0, 0);
                }
                if (d.toDate) {
                  d.toDateWithoutTime = new Date(d.toDate);
                  d.toDateWithoutTime.setHours(0, 0, 0, 0);
                }
                if (d.createdDate) {
                  d.createdDateWithoutTime = new Date(d.createdDate);
                  d.createdDateWithoutTime.setHours(0, 0, 0, 0);
                }
              });
              
              this.gridData = this.gridData = {
                data: data.returnObject.data ? this.model.data : [],
                total: this.model.total,
              };
            }
          } else {
            this.notificationService.error(null);
          }
        },
        (error) => {
          this.notificationService.error(null);
        }
      );
  }

  getCreatedByUsers() {
    this.blockUIService.startBlockUILoader();

    const actionUrl =
      this.configService.agedCareClaimController +
      this.configService.getAgedCareClaimHistoryCreatedUsers;
    const params: any = {};
    this._dataService
      .getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              this.filterCreatedbyList = data.returnObject;
            }
          } else {
            this.notificationService.error(null);
          }
        },
        (error) => {
          this.notificationService.error(null);
        }
      );
  }
  
  public invokeGlobalSearch(event) {
    this.filterForm.reset();
    const state = this.getDefaultFilter("or");
    if (event.length > 0) {
      
      this.filterFields.forEach((ele) => {
        state["filter"]["filters"].push({
          field: ele,
          operator: "contains",
          value: this.formatData(
            event,
            this.filteringMap.get(ele).dataType.toString()
          ),
        });
      });
    }
    this.dataStateChange(state);
  }

  private formatData(value: any, dataType: string): any {
    switch (dataType) {
      case "date":
        return value ? moment(value, Constants.DATE_FILTER_FMT).toDate() : null;
      case "dateTime":
        return value
          ? moment(value, Constants.DATE_TIME_FILTER_FMT).toDate()
          : null;
      default:
        return value ? value : null;
    }
  }
  
  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;    
    if(this.state.sort){
      this.state.sort.map(obj => {
        if (obj.field === 'fromDateWithoutTime') {
            obj.field = 'fromDate';
        } 
        if (obj.field === 'toDateWithoutTime') {
            obj.field = 'toDate';
        }
        if(obj.field === 'createdDateWithoutTime'){
          obj.field = 'createdDate';
        }              
      });    
    }
    this.state.filter.filters = this.state.filter.filters.filter((filter) => {
      if (filter.hasOwnProperty("field")) {
        const field = (<FilterDescriptor>filter).field;
        return (
          field !== "fromDateWithoutTime" &&
          field !== "toDateWithoutTime" &&
          field !== "createdDateWithoutTime"
        );
      }      
      return true;
    });
    this.getAgedCareClaimHistory();
  }
  
  getReferenceData() {
    var refData = this.route.snapshot.data["referenceData"]["returnObject"];
    if (refData && refData !== null) {      
      this.subsidiryList = new _.where(
        this.route.snapshot.data["referenceData"]["returnObject"],
        { typeId: ReferenceDataTypes.USRSUBSIDIARIES }
      ) as IReferenceData[];
      if (this.subsidiryList != null) {
        this.subsidiryList.map((a) => (a.subsidiaryId = Number(a.value)));
        this.subsidiryList.unshift({ name: "All", subsidiaryId: -1 });
      }
      let flags = new _.where(
        this.route.snapshot.data["referenceData"]["returnObject"],
        { typeId: ReferenceDataTypes.CUSTOM_FLAGS }
      ) as IReferenceData[];
      this.customFlags = flags.map((val) => {
        return {
          name: val.name,
          id: Number(val.value),
        };
      });
      this.customFlags.unshift({ name: 'All', id: -1 });      
    }
  }

  private getDefaultFilter(logic): DataStateChangeEvent {
    const state: DataStateChangeEvent = {
      skip: 0,
      take: this.state.take,
    };
    state["filter"] = {
      logic: logic,
      filters: [],
    };
    return state;
  }

  searchTextChanged(event) {
    this.searchSubject.next(event);
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  clearFilters() {
    this.router.navigate(["./dashboard/roster/aged-care-claim-history", {}]);
    this.getAgedCareClaimHistory();
  }

  openDialogCreateAgedCareClaimReport(): void {
    this.dialog.open(CreateAgedCareClaimComponent, {
      data: {
        title: "Aged Care Claim Report",
        formHeaderId: this.formHeaderId,
        formHeaderAnswersId: this.formHeaderAnswersId,        
        subsidiryList: this.subsidiryList,
        customFlagsList: this.customFlags,        
        submitCallback: (result) => this.postUpdateAction(result)
      },
      width: "48%",
      height: "100%",
      position: { right: "0", top: "0" },
    });
  }

  postUpdateAction(result: any) {
    if (result) {
      this.notificationService.sucess({
        customDisplayMsg:
          this.languageFileObject.default.App.Dashboard.Report.AgedCareClaims.ReportGenerationInProgress,
        title: "",
      });
      this.getAgedCareClaimHistory();
    }
  }

  filterFormSubmit(): void {
    this.isOpened = false;
    const state = this.getDefaultFilter("and");

    let filters = [];
    if (this.filterForm.controls.createdByName.value) {
      state["filter"]["filters"].push({
        field: "createdById",
        value: this.filterForm.controls.createdByName.value,
        operator: "eq",
      });
    }
    if (this.filterForm.controls.fromDateWithoutTime.value) {
      state["filter"]["filters"].push({
        field: "FromDate",
        value: moment(this.filterForm.controls.fromDateWithoutTime.value)
          .utcOffset(0, true)
          .format("YYYY-MM-DD"),
        operator: "eq",
      });
    }
    if (this.filterForm.controls.toDateWithoutTime.value) {
      state["filter"]["filters"].push({
        field: "ToDate",
        value: moment(this.filterForm.controls.toDateWithoutTime.value)
          .utcOffset(0, true)
          .format("YYYY-MM-DD"),
        operator: "eq",
      });
    }
    if (this.filterForm.controls.createdDateWithoutTime.value) {
      state["filter"]["filters"].push({
        field: "CreatedDate",
        value: moment(this.filterForm.controls.createdDateWithoutTime.value)
          .utcOffset(0, true)
          .format("YYYY-MM-DD"),
        operator: "eq",
      });
    }
    this.state.filter = {
      filters: filters,
      logic: "and",
    };
    this.dataStateChange(state);    
    this.filterForm.controls.createdByName.reset();
    this.filterForm.controls.fromDateWithoutTime.reset();
    this.filterForm.controls.toDateWithoutTime.reset();
    this.filterForm.controls.createdDateWithoutTime.reset();
  }

  closeModal() {
    this.isOpened = false;
  }

  filterFormReset() {
    this.filterForm.reset();
    this.isOpened = false;
    const state = this.getDefaultFilter("or");
    this.dataStateChange(state);
  }

  downloadFile(downloadLink: string) {
    if (!_.isEmpty(downloadLink)) {
      window.location.assign(downloadLink);
    }
  }
  
  getDownloadImage(blobUrl: string): string {
    return (
      this.imageBaseUrl +
      (!!blobUrl
        ? "feather-download-cloud-g.svg"
        : "feather-download-cloud-o.svg")
    );
  }
}