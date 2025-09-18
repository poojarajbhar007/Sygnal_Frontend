import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router, ActivatedRoute } from '@angular/router';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { FilterDescriptor, State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { CreateShiftSchedulesComponent } from '../create-shift-scheduled-report/create-shift-scheduled-report.component';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { FilterField } from 'src/shared/models/filter-model';
import moment from 'moment';
import { Constants, GlobalFilters } from 'src/shared/constants/constant';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { Subject, Subscription } from "rxjs";


@Component({
    selector: 'app-shift-scheduled-report-history',
    templateUrl: './shift-scheduled-report-history.component.html'
})
export class ShiftScheduledReportHistoryComponent implements OnInit, OnDestroy {
    public gridData: GridDataResult;
    model: any = {};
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
    private filteringMap: Map<string, FilterField> = new Map();

    private allFilterFields: string[] = [];
    private filterFields: string[] = [];
    private readonly viewName = 'Shift Scheduled';
    private readonly imageBaseUrl = './../../../assets/images/';
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    public clientTypeCategory;
    
  @ViewChild('searchField') searchField: ElementRef;

    filterClientTypes = [];

    constructor(
        private router: Router,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private storageUser: StorageUserDetailsHandlerService,
        private dialog: MatDialog,
        public _paginationService: PaginationConfigService,
        private route: ActivatedRoute, private dialogComponent: MatDialog) {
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
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ShiftScheduleHistoryLanding.join(', ');
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {
            this.downloadId = params['downloadId'];
            if (this.downloadId)
                this.loadData();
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
        this.getRefData();

        this.clientTypeCategory = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_CATEGORY }) as IReferenceData[];
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters = this.state.filter.filters.filter(filter => {
            if (filter.hasOwnProperty('field')) {
                const field = (<FilterDescriptor>filter).field;
                return field !== 'fromDateWithoutTime' && field !== 'toDateWithoutTime' && field !== 'createdDateWithoutTime';
            }
            return true;
        });
        this.loadData();
    }

    navigateToPreviousStage() {
        this.router.navigate(['./dashboard/landing']);
    }

    loadData() {
        this.getDebtorBillingHistory();
    }

    getDebtorBillingHistory() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.backgroundTaskController + "ShiftScheduledReportHistoryData";
        const params: any = {
            ...this.state
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.model = data.returnObject.data;
                        this.model.forEach((d) => {
                            if (d.fromDate) {
                                d.fromDateWithoutTime = new Date(d.fromDate);
                                d.fromDateWithoutTime.setHours(0, 0, 0, 0)
                            }
                            if (d.toDate) {
                                d.toDateWithoutTime = new Date(d.toDate);
                                d.toDateWithoutTime.setHours(0, 0, 0, 0)
                            }
                            if (d.createdDate) {
                                d.createdDateWithoutTime = new Date(d.createdDate);
                                d.createdDateWithoutTime.setHours(0, 0, 0, 0)
                            }
                        });
                        if (this.downloadId)
                            this.model = this.model.filter(x => x.id == this.downloadId);
                            this.gridData = this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total }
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
        this.router.navigate(['./dashboard/roster/shift-scheduled-report-history', {}]);
        this.loadData();
    }

    openDialogCcreateScheduledReport(): void {
        const dialogRef = this.dialog.open(CreateShiftSchedulesComponent, {
            data: {
                title: "Create Shift Scheduled Report",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                clientTypeCategory : this.clientTypeCategory,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' }
        });
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    closeModal() {
        this.isOpened = false;
    }

    postUpdateAction(result: any) { 
        if (result) {
            this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.Roster.ShiftScheduledReport.ReportGenerationInProgress, title: "" });;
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
        if (this.filterForm.controls.clientType.value) {
            state['filter']['filters'].push({ field: 'clientTypeId', value: this.filterForm.controls.clientType.value, operator: "eq" })
        }
        if (this.filterForm.controls.createdByName.value) {
            state['filter']['filters'].push({ field: 'createdByName', value: this.filterForm.controls.createdByName.value, operator: "contains" })
        }
        if (this.filterForm.controls.fromDateWithoutTime.value) {
            state['filter']['filters'].push({ field: 'FromDate', value: moment(this.filterForm.controls.fromDateWithoutTime.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
        }
        if (this.filterForm.controls.toDateWithoutTime.value) {
            state['filter']['filters'].push({ field: 'ToDate', value: moment(this.filterForm.controls.toDateWithoutTime.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
        }
        if (this.filterForm.controls.createdDateWithoutTime.value) {
            state['filter']['filters'].push({ field: 'CreatedDate', value: moment(this.filterForm.controls.createdDateWithoutTime.value).utcOffset(0, true).format('YYYY-MM-DD'), operator: "eq" })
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

    searchTextChanged(event) {
        this.searchSubject.next(event.target.value);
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

    getRefData() {
        const url: string = this.configService.referenceData + '[{"typeId":14,"filterId":null,"userId":null}]';
        var params: any = {};
        this.filterClientTypes.push({ name: "All", value : "-1" });
        this._dataService
          .getAllByGet<any>(url, params)
          .subscribe(data => {
            if (data != null && !_.isEmpty(data.returnObject)) {
              this.filterClientTypes.push.apply(this.filterClientTypes, _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.CLIENT_TYPES, isDefault: true }) as IReferenceData[], 'name'));
            }
          },
            error => () => {
              this.notificationService.error(null);
            });
      }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }
}