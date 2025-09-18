import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { DatePipe } from '@angular/common';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import moment from 'moment';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'app-ndis-price-list-upload-history',
    templateUrl: './ndis-price-list-upload-history.component.html'
})

export class NDISPriceListUploadHistoryComponent implements OnInit, OnDestroy {

    templateUrl = '';
    private languageFileObject: any;

    public list = [];
    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public isOpened: boolean = false;
    public statusArray = [{name: 'Completed', value: true}, {name: 'Pending', value: false}];
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';

    @ViewChild('searchField') searchField: ElementRef;


    constructor(private router: Router,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        public paginationService: PaginationConfigService,
        private blockUIService: UILoaderService,
        public datepipe: DatePipe) {
        this.languageFileObject = this.configService.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.NdisUploadHistory.join(', ');
    }

    public ngOnInit(): void {
        this.getHistoryList();
        this.getTemplateUrl();
        this.initializeFormData();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    public initializeFormData() {
        this.filterFormGroup = new UntypedFormGroup({
           fileName: new UntypedFormControl(null),
           isUploaded: new UntypedFormControl(null) 
        });
    }

    private getTemplateUrl() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.ndisPriceListUploadHistoryController + 'GetTemplate';
        this._dataService.getAllByGet<any>(actionUrl, {})
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null && !data.isError) { this.templateUrl = data.returnObject; }
                else { this.notificationService.error(null); }
            }, error => { this.notificationService.error(null); });
    }

    downloadTemplateFile() {
        if (!_.isEmpty(this.templateUrl)) {
            window.location.assign(this.templateUrl);
        }
    }

    uploadTemplateFile(event) {

        const files: FileList = event.target.files;

        if (files.length > 0)
            this.readFile(files[0]);

        // Clear the input
        event.target.value = null;

    }

    readFile(file) {
        if (!file.name.endsWith('.xlsx')) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.Employee.EmployeeUploadHistory.InvalidFile);
            return;
        }

        this.blockUIService.startBlockUILoader();
        const fileData = new Blob([file]);
        const reader = new FileReader();
        reader.readAsArrayBuffer(fileData);
        reader.onload = function () {
            let binary = "";
            const bytes = new Uint8Array(<ArrayBuffer>reader.result);
            const length = bytes.byteLength;
            for (let i = 0; i < length; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            this.upload(file, btoa(binary));
        }.bind(this);
    }

    upload(file: File, fileBytes: string) {
        const actionUrl = this.configService.ndisPriceListUploadHistoryController + 'UploadFile';
        const params = {
            file: fileBytes,
            originalFileName: file.name,
            fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
            fileSize: file.size,
            fileName: file.name,
            fileType: file.type
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.notificationService.sucess(null); this.getHistoryList(); }
                    else { this.notificationService.errorMultiple(data.messages); }
                }
                else { this.notificationService.error(null); }
            }, error => { this.notificationService.error(null); });
    }

    public getHistoryList() {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.ndisPriceListUploadHistoryController + "GetList";
        var params: any = {
            ...this.state
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.list = [];
                        data.returnObject.data.map(val => {
                            val.createdDate = moment.utc(val.createdDate).local().format();
                            this.list.push(val);
                        });
                        this.gridData = { data: data.returnObject.data ? this.list : [], total: data.returnObject.total };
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

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getHistoryList();
    }

    public download(blobURL: string) { if (!_.isEmpty(blobURL)) { window.location.assign(blobURL); } }

    navigateToPreviousStage() { this.router.navigate(['./dashboard/landing']); }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        let uploadStatusValue;
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            if(event.toLowerCase() == "completed"){
                uploadStatusValue = true;
            }
            else if(event.toLowerCase() == "pending"){
                uploadStatusValue = false;
            }
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "fileName",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "isUploaded",
                    value: uploadStatusValue,
                    operator: "eq"
                }
            ];
        }
        this.getHistoryList();
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public toggleFilterModal(){
        this.isOpened = !this.isOpened;
    }

    public resetFilterFormGroup(){
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.isFilterApplied = false;
        this.isOpened = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.getHistoryList();
    }

    public applyFilter() {
        let filters = [];
        let nestedFilterStatus = [];
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        if (this.filterFormGroup.controls.fileName.value) {
            filters.push({ field: 'fileName', value: this.filterFormGroup.controls.fileName.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.isUploaded.value && this.filterFormGroup.controls.isUploaded?.value.length == 1) {
            filters.push({ field: 'isUploaded', operator: 'eq', value: this.filterFormGroup.controls.isUploaded.value[0] })
        }
        if (this.filterFormGroup.controls.isUploaded.value && this.filterFormGroup.controls.isUploaded.value.length > 1) {
            this.filterFormGroup.controls.isUploaded.value.map((item) => {
                nestedFilterStatus.push({ field: 'isUploaded', operator: 'eq', value: item })
            })
        }
        if (nestedFilterStatus[0]) {
            filters.push({ logic: 'or', filters: nestedFilterStatus })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getHistoryList();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }
}