import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { Router, ActivatedRoute } from "@angular/router";
import {
  GridDataResult,
  PagerSettings,
  DataStateChangeEvent,
} from "@progress/kendo-angular-grid";
import { FilterDescriptor, State, process } from "@progress/kendo-data-query";
import { finalize, debounceTime, distinctUntilChanged } from "rxjs/operators";
import { DataService } from "src/shared/services/global/data.service";
import { NotificationHandlerService } from "src/shared/services/global/notification.service";
import { PaginationConfigService } from "src/shared/services/global/pagination-config.service";
import { StorageUserDetailsHandlerService } from "src/shared/services/global/storageuserdetailshandler";
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { Configuration } from "src/shared/utilities/configuration";
import * as _ from "underscore";
import { CreateDebtorBillingComponent } from "../create-debtor-billing/create-debtor-billing.component";
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { FilterField } from "src/shared/models/filter-model";
import moment from "moment";
import { Constants, GlobalFilters } from "src/shared/constants/constant";
import { LookupDetails } from "src/shared/models/lookup-model-general";
import {
  IReferenceData,
  ReferenceDataTypes,
} from "src/shared/models/reference-data.model";
import { Subject, Subscription } from "rxjs";

@Component({
  selector: "app-debtor-billing-history",
  templateUrl: "./debtor-billing-history.component.html",
  styleUrls: ["./debtor-billing-history.component.scss"],
})
export class DebtorBillingHistoryComponent implements OnInit, OnDestroy {
  public gridData: GridDataResult;
  public model: any = {};
  public isOpened: boolean;
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];
  public downloadId: number;
  public yesNoOptions: any[] = [
    { name: "Agency", includeAgencyBilling: true },
    { name: "Debtor", includeAgencyBilling: false },
  ];
  public formHeaderId: any;
  public formHeaderAnswersId: any;
  public debtorBillingOptions: any[] = [
    { name: "Generated", isInvoiceGeneration: true },
    { name: "Exported", isInvoiceGeneration: false },
  ];
  public clientTypes: LookupDetails[];
  subsidiryList: any[] = [];
  customFlags: any[] = [];
  public clientCategories = [];

  filterForm: UntypedFormGroup;
  public search = '';
  private filteringMap: Map<string, FilterField> = new Map();

  private filterFields: string[] = [];
  private readonly viewName = 'Billing';
  private readonly imageBaseUrl = './../../../assets/images/';
  public filterCreatedbyList: any;
  public readonly searchSubject = new Subject<string | undefined>();
  private languageFileObject: any;
  private searchSubscription: Subscription;
  public isFilterApplied: boolean = false;
  public globalSearchPlaceholder = '';

  @ViewChild('searchField') searchField: ElementRef;
  
  constructor(
    private dialog: MatDialog,
    private router: Router,
    private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private storageUser: StorageUserDetailsHandlerService,
    public _paginationService: PaginationConfigService,
    private route: ActivatedRoute,
    private dialogComponent: MatDialog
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
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.DebtorAgencyLanding.join(', ');
  }

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      this.downloadId = params["downloadId"];
      if (this.downloadId) this.getDebtorBillingHistory();
    });
    this.getCreatedByUsers();
    this.getDebtorBillingHistory();
    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(500), distinctUntilChanged())
      .subscribe((event) => this.invokeGlobalSearch(event));
    this.getReferenceData();
  }

  getReferenceData() {
    var refData = this.route.snapshot.data["referenceData"]["returnObject"];
    if (refData && refData !== null) {
      this.clientTypes = _.sortBy(
        _.where(refData, {
          typeId: ReferenceDataTypes.CLIENT_TYPES,
          isDefault: true,
        }) as IReferenceData[],
        "name"
      );

      this.subsidiryList = new _.where(
        this.route.snapshot.data["referenceData"]["returnObject"],
        { typeId: ReferenceDataTypes.USRSUBSIDIARIES }
      ) as IReferenceData[];
      if (this.subsidiryList != null) {
        this.subsidiryList.map((a) => (a.subsidiaryId = Number(a.value)));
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
      this.clientCategories.push({ name: "All", value : -1 ,filterId:0 });
      this.clientCategories.push.apply(this.clientCategories, _.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_CATEGORY }) as IReferenceData[]));
    }
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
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
    this.getDebtorBillingHistory();
  }

  navigateToPreviousStage() {
    this.router.navigate(["./dashboard/landing"]);
  }

  getCreatedByUsers() {
    this.blockUIService.startBlockUILoader();

    const actionUrl =
      this.configService.backgroundTaskController +
      this.configService.getDebtorBillingHistoryCreatedUsers;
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

  getDebtorBillingHistory() {
    this.blockUIService.startBlockUILoader();

    const actionUrl =
      this.configService.backgroundTaskController +
      this.configService.getDebtorBillingHistoryData;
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
                if (d.createdDate) {
                  d.createdDateWithoutTime = new Date(d.createdDate);
                  d.createdDateWithoutTime.setHours(0, 0, 0, 0);
                }
              });
              if (this.downloadId)
                this.model = this.model.filter((x) => x.id == this.downloadId);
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

  downloadFile(downloadLink: string) {
    if (!_.isEmpty(downloadLink)) {
      window.location.assign(downloadLink);
    }
  }

  clearFilters() {
    this.router.navigate(["./dashboard/roster/debtor-billing-history", {}]);
    this.getDebtorBillingHistory();
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  openDialogCreateDebtorBilling(): void {
    this.dialog.open(CreateDebtorBillingComponent, {
      data: {
        title: "Create Debtor Billing",
        formHeaderId: this.formHeaderId,
        formHeaderAnswersId: this.formHeaderAnswersId,
        clientTypes: this.clientTypes,
        subsidiryList: this.subsidiryList,
        customFlagsList: this.customFlags,
        clientCategories: this.clientCategories,
        submitCallback: (result) => this.postUpdateAction(result)
      },
      width: "48%",
      height: "100%",
      position: { right: "0", top: "0" },
    });
  }

  closeModal() {
    this.isOpened = false;
  }

  postUpdateAction(result: any) {
    if (result) {
      this.notificationService.sucess({
        customDisplayMsg:
          this.languageFileObject.default.App.Dashboard.Roster
            .DebtorBillingExport.ReportGenerationInProgress,
        title: "",
      });
      this.getDebtorBillingHistory();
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
    const state = this.getDefaultFilter("and");

    let filters = [];
    if (this.filterForm.controls.clientType.value) {
      state["filter"]["filters"].push({
        field: "clientTypeId",
        value: this.filterForm.controls.clientType.value,
        operator: "eq",
      });
    }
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
    const state = this.getDefaultFilter("or");
    this.dataStateChange(state);
  }

  searchTextChanged(event) {
    this.searchSubject.next(event);
  }

  public invokeGlobalSearch(event){
    this.isFilterApplied = false;
    this.filterForm.reset();
    const state = this.getDefaultFilter("or");
    if (event.length > 0) {
      state["filter"]["filters"].push({
        field: "debtorBillingExportType",
        value: event,
        operator: "contains",
      });
      state["filter"]["filters"].push({
        field: "reportTypeGenerated",
        value: event,
        operator: "contains",
      });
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

  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }
}
