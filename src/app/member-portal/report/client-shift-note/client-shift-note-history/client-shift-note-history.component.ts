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
import { ClientShiftNoteCreateComponent } from '../client-shift-note-create/client-shift-note-create.component';

@Component({
  selector: 'app-client-shift-note-history',
  templateUrl: './client-shift-note-history.component.html',
  styleUrls: ['./client-shift-note-history.component.scss']
})
export class ClientShiftNoteHistoryComponent implements OnInit {

  public gridData: GridDataResult;
  public model: any = {};
  public isOpened: boolean;
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];
  public downloadId: number;
  public subsidiryList: any[] = [];
  public filterForm: FormGroup;
  public search = '';
  public isFilterApplied: boolean;
  private filteringMap: Map<string, FilterField> = new Map();
  public categoryTypes: any;

  private filterFields: string[] = [];
  private readonly viewName = 'ShiftNote';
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
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ShiftNoteLanding.join(', ');
  }

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      this.downloadId = params["downloadId"];
      if (this.downloadId) this.getClientShiftNoteHistory();
    });
    this.getCreatedByUsers();
    this.getClientShiftNoteHistory();
    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(500), distinctUntilChanged())
      .subscribe((event) => this.invokeGlobalSearch(event));
    this.getReferenceData();

    this.categoryTypes = new _.where(this.route.snapshot.data["referenceData"]["returnObject"],{ typeId: ReferenceDataTypes.CLIENT_NOTE_CATEGORIES }) as IReferenceData[];
  }

  private initFilterFormFields(): void {
    const formFields = {};
    this.filterFields.forEach((ele) => {
      formFields[ele] = new FormControl("");
    });
    this.filterForm = new FormGroup(formFields);
  }

  getClientShiftNoteHistory() {
    this.blockUIService.startBlockUILoader();

    const actionUrl =
      this.configService.backgroundTaskController +
      this.configService.clientShiftNoteReportHistoryData;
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
                  d.fromDate = new Date(d.fromDate);
                  d.fromDate.setHours(0, 0, 0, 0);
                }
                if (d.toDate) {
                  d.toDate = new Date(d.toDate);
                  d.toDate.setHours(0, 0, 0, 0);
                }
                if (d.createdDate) {
                  d.createdDate = new Date(d.createdDate);
                  d.createdDate;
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
      this.configService.backgroundTaskController +
      this.configService.getClientShiftNoteHistoryCreatedUsers;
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
    this.isFilterApplied = false;
    this.filterForm.reset();
    const val = event.target.value;
    const state = this.getDefaultFilter("or");
    if (val.length > 0) {
      const searchFilters = [
        {
          field: "subsidiary",
          operator: "contains",
          value: val
        },
        {
          field: "createdByName",
          operator: "contains",
          value: val
        }
      ];
      state["filter"]["filters"] = searchFilters;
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
    this.getClientShiftNoteHistory();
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
      }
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
    this.getClientShiftNoteHistory();
  }

  openDialogClientShiftNoteCreateReport(): void {
    this.dialog.open(ClientShiftNoteCreateComponent, {
      data: {
        title: "Client Shift Note Report",
        subsidiryList: this.subsidiryList,
        categoryTypes: this.categoryTypes,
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
          this.languageFileObject.default.App.Dashboard.Report.ClientShiftNote.ReportGenerationInProgress,
        title: "",
      });
      this.getClientShiftNoteHistory();
    }
  }

  filterFormSubmit(): void {
    this.isOpened = false;
    const state = this.getDefaultFilter("and");

    let filters = [];
    if (this.filterForm.controls.createdByName.value) {
      filters.push({
        field: "createdById",
        value: this.filterForm.controls.createdByName.value,
        operator: "eq",
      });
    }
    if (this.filterForm.controls.fromDate.value) {
      filters.push({
        field: "FromDate",
        value: moment(this.filterForm.controls.fromDate.value)
          .utcOffset(0, true)
          .format("YYYY-MM-DD"),
        operator: "eq",
      });
    }
    if (this.filterForm.controls.subsidiary.value && this.filterForm.controls.subsidiary.value !== -1) {
      filters.push({
        field: "subsidiary",
        value: this.filterForm.controls.subsidiary.value,
        operator: "contains",
      });
    }
    if (this.filterForm.controls.toDate.value) {
      filters.push({
        field: "ToDate",
        value: moment(this.filterForm.controls.toDate.value)
          .utcOffset(0, true)
          .format("YYYY-MM-DD"),
        operator: "eq",
      });
    }
    if (this.filterForm.controls.createdDate.value) {
      filters.push({
        field: "CreatedDate",
        value: moment(this.filterForm.controls.createdDate.value)
          .utcOffset(0, true)
          .format("YYYY-MM-DD"),
        operator: "eq",
      });
    }
    this.state.filter = {
      filters: filters,
      logic: "and",
    };
    if (this.state?.filter?.filters?.length > 0) {
      this.isFilterApplied = true;
    } else {
        this.isFilterApplied = false;
    }
    this.getClientShiftNoteHistory();
  }

  closeModal() {
    this.isOpened = false;
  }

  filterFormReset() {
    this.filterForm.reset();
    this.isFilterApplied = false;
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