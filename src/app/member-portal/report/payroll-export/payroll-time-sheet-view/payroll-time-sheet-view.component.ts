import { DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { FilterDescriptor, State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { Constants, GlobalFilters } from '../../../../../shared/constants/constant'
import { CreatePayrollTimeSheetComponent } from '../create-payroll-time-sheet/create-payroll-time-sheet.component';
import { MatDialog } from '@angular/material/dialog';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { FilterField } from 'src/shared/models/filter-model';
import moment from 'moment';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { Subject, Subscription } from "rxjs";
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';

@Component({
    selector: 'app-payroll-time-sheet-history',
    templateUrl: './payroll-time-sheet-view.component.html'
})

export class PayrollTimeSheetComponentView implements OnInit, OnDestroy {

    public data: any;

    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public formStatus = [{ name: 'Completed', status: 'Completed' }, { name: 'Pending', status: 'Pending' }];
    public id = 0;
    formHeaderId: any;
    formHeaderAnswersId: any;
    isOpened: boolean;

    public clientTypes: LookupDetails[] = [];
    public subsidiaries = [];

    private languageFileObject: any;
    filterForm: UntypedFormGroup;
    public search = '';
    private filteringMap: Map<string, FilterField> = new Map();

    private allFilterFields: string[] = [];
    private filterFields: string[] = [];
    private readonly viewName = 'Payroll';
    private readonly imageBaseUrl = './../../../assets/images/';
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public clientCategory=[];
    public shiftPeriod=[];
    public otherInfo=[];
    public isDynamicPayrollEnable = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;
    
    constructor(private route: ActivatedRoute
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public datepipe: DatePipe
        , private dialog: MatDialog
        ,private storageService: StorageHandlerService) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.id = this.route.snapshot.params['downloadId'] === undefined ? 0 : parseInt(this.route.snapshot.params['downloadId']);
        this.clientTypes.push({ name: "All", value : 0 });
        this.clientTypes.push.apply(this.clientTypes, _.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_TYPES }) as IReferenceData[], 'name'));
        this.subsidiaries = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[];
        this.clientCategory.push({ name: "All", value : -1 ,filterId:0 });
        this.clientCategory.push.apply(this.clientCategory, _.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_CATEGORY }) as IReferenceData[]));
        this.subsidiaries.map(a => a.value = Number(a.value));
        this.languageFileObject = this.configService.languageFileObject;
        this.shiftPeriod.push.apply(this.shiftPeriod,_.sortBy(_.where( this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.SHIFT_PERIOD }) as IReferenceData[]));
        this.otherInfo.push.apply(this.otherInfo,_.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.TEAMMEMBER_DYNAMICFORM_CONTROLNAME }) as IReferenceData[]));
        setTimeout(() => {
            const filterFields = this.configService.filterFieldObject.default
                .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
            this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
            this.allFilterFields = [...this.filteringMap.keys()];
            this.filterFields = [...this.filteringMap.values()].filter(f => f.searchOnly !== true).map(f => f.name);
            this.initFilterFormFields();
        }, 100);
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.PayrollExportLanding.join(', ');
    }

    ngOnInit(): void {
        this.retrieve();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
        this.isDynamicPayrollEnable = JSON.parse(this.storageService.getLocalStorage('isDynamicPayrollEnable'));
    }

    retrieve() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.payrollTimeSheetController + "PayrollTimeSheetDownloadHistory";
        const params = { id: this.id, ...this.state };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject.data;
                        this.data.forEach((d) => {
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
                        this.data.map(a => { a.createdDate = this.datepipe.transform(new Date(a.createdDate), Constants.DATE_TIME_FMT) });
                        this.gridData = this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total }
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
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
        this.retrieve();
    }

    public download(blobURL: string) { if (!_.isEmpty(blobURL)) { window.location.assign(blobURL); } }

    openDialogCreatePayrollTimeSheet(): void {
        const dialogRef = this.dialog.open(CreatePayrollTimeSheetComponent, {

            data: {
                title: "Create Payroll",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                clientTypes: this.clientTypes,
                subsidiaries: this.subsidiaries,
                submitCallback: (result) => this.postUpdateAction(result),
                clientCategories :this.clientCategory,
                shiftPeriod:this.shiftPeriod,
                otherInfo:this.otherInfo,
                isDynamicPayrollEnable:this.isDynamicPayrollEnable
            },
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' }
        });
    }

    closeModal() {
        this.isOpened = false;
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    postUpdateAction(result: any) {
        if (result) {
            this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.PayRoll.TimeSheetHistory.ReportGenerationInProgress, title: "" });;
            this.retrieve();
        }
    }

    getDownloadImage(blobUrl: string): string {
        return this.imageBaseUrl + (!!blobUrl ? "feather-download-cloud-g.svg" :
            "feather-download-cloud-o.svg");
    }

    downloadFile(downloadLink: string) {
        if (!_.isEmpty(downloadLink)) {
            window.location.assign(downloadLink);
        }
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

    searchTextChanged(event) {
        this.searchSubject.next(event.target.value);
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterForm.reset();        
        const state = this.getDefaultFilter('or');
        if (event.length >= 2) {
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

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }
}