import { OnInit, Component, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import * as _ from 'underscore';
import { debounceTime, finalize, take } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import * as _lodash from 'lodash';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { EmailSMSAlertLandingComponent } from './email-sms-alert/email-sms-alert-landing/email-sms-alert-landing.component';

import {
    RemoveEvent,
    SaveEvent,
    CreateFormGroupArgs,
    PagerSettings,
    TreeListDataResult
} from '@progress/kendo-angular-treelist';
import { CreateSubsidiaryComponent } from './create-subsidiary/create-subsidiary.component';
import { MatDialog } from '@angular/material/dialog';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { State } from '@progress/kendo-data-query';
import { Subject, Subscription } from 'rxjs';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'subsidiary-manage',
    templateUrl: './subsidiary-manage.component.html',
    styleUrls: ["./subsidiary-manage.component.scss"]
})

export class SubsidiaryManageComponent implements OnInit, OnDestroy {

    public formGroup: UntypedFormGroup;
    public isViewMode: boolean = true;
    public itemTypeId: number;
    public formHeading: string;
    public editedItem: any;
    private languageFile: any;
    public isLoading: boolean;
    public isEditMode: boolean = false;

    public data: any[] = [];
    public originalData: any[] = [];

    gstCodeList: any = [];
    timeZoneList: any = [];

    public subsidairyNameList = [];
    public subsidiaryCodeList = [];
    public registrationNumberList = [];
    public gstList = [];

    public subsidiaryPlaceholder = "----- Select Subsidiary -----";
    public subsidiaryCodePlaceholder = "----- Select Subsidiary Code -----";
    public registrationNumberPlaceholder = "----- Select Registration No. -----";
    public gstCodePlaceholder = "----- Select GST Code -----";

    public defaultGstCodeItem: { name: string; id: number } = {
        name: "Select item...",
        id: null,
    };

    public defaultTimeZoneItem: { name: string; value: string } = {
        name: "Select item...",
        value: null,
    };
    isOpened: boolean;
    formHeaderId: any;
    totalPages: any;
    formHeaderAnswersId: any;
    public paginationConfig: PagerSettings;
    public state: State;
    public nameRegex = /^[a-zA-Z0-9]*$/;
    public isSearch: boolean = false;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public filterFormGroup: UntypedFormGroup;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    @ViewChild('globalSearchText') globalSearchText: ElementRef;


    constructor(private dialog: MatDialog, private _dataService: DataService, private route: ActivatedRoute, private configs: Configuration, private router: Router,
        private notificationService: NotificationHandlerService, private blockUILoaderService: UILoaderService, public _paginationService: PaginationConfigService
    ) {
        this.initializeFormControls();
        this.languageFile = configs.languageFileObject;
        //commented due to page not loading
        this.timeZoneList = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.TIME_ZONE }) as IReferenceData[];
        this.createFormGroup = this.createFormGroup.bind(this);
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.SubsidiaryLanding.join(', ');
    }

    ngOnInit(): void {
        this.getGstCodes();
        // this.getReferenceData();
        this.loadItemBuilderDetails();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500)
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }
    public saveHandler({ dataItem, parent}: SaveEvent): void {
        if (dataItem.id > 0) {
            const formData = this.formGroup.getRawValue();
            var selectedObjIndex = this.originalData.findIndex((item) => item.id == dataItem.id);
            if (dataItem.id === this.originalData[selectedObjIndex].id) {
                if (formData.code !== this.originalData[selectedObjIndex].code || formData.gstCodeId !== this.originalData[selectedObjIndex].gstCodeId
                    || formData.registrationNumber !== this.originalData[selectedObjIndex].registrationNumber || formData.name !== this.originalData[selectedObjIndex].name || formData.subsidiaryId !== this.originalData[selectedObjIndex].subsidiaryId)
                    dataItem.isUpdated = true
                else
                    dataItem.isUpdated = false
            }
        }

        this.isEditMode = true;
        dataItem.subLevel = parent ? parent.subLevel + 1 : 1;
    }

    public removeHandler({ sender, dataItem, parent }: RemoveEvent): void {
        this.isEditMode = true;
        dataItem.isDeleted = true;
    }

    invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            this.isSearch = true;
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "name",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "code",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "registrationNumber",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "gstCodeName",
                    value: event,
                    operator: "contains"
                }
            ];
        } else {
            this.isSearch = false;
        }
        this.loadItemBuilderDetails();
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public applyFilter() {
        this.isOpened = false;
        this.isSearch = true;
        this.globalSearchText.nativeElement.value = '';
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        let filters = [];
        let nestedFiltersSubsidiariesCode = [];
        let nestedFiltersSubsidiariesName = [];
        let nestedFilterRegistration = [];
        let nestedFiltersGstCode = [];

        if (this.filterFormGroup.controls.name.value) {
            if (this.filterFormGroup.controls.name.value.length > 1) {
                this.filterFormGroup.controls.name.value.forEach((item) => {
                    nestedFiltersSubsidiariesName.push({ field: 'name', value: item.name, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.name.value.length == 1) {
                nestedFiltersSubsidiariesName.push({ field: 'name', value: this.filterFormGroup.controls.name.value[0].name, operator: 'eq' })
            }
        }

        if (this.filterFormGroup.controls.code.value) {
            if (this.filterFormGroup.controls.code.value.length > 1) {
                this.filterFormGroup.controls.code.value.forEach((item) => {
                    nestedFiltersSubsidiariesCode.push({ field: 'code', value: item.name, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.code.value.length == 1) {
                nestedFiltersSubsidiariesCode.push({ field: 'code', value: this.filterFormGroup.controls.code.value[0].name, operator: 'eq' })
            }
        }

        if (this.filterFormGroup.controls.registrationNumber.value) {
            if (this.filterFormGroup.controls.registrationNumber.value.length > 1) {
                this.filterFormGroup.controls.registrationNumber.value.forEach((item) => {
                    nestedFilterRegistration.push({ field: 'registrationNumber', value: item.name, operator: 'contains' })
                })
            }
            else if (this.filterFormGroup.controls.registrationNumber.value.length == 1) {
                nestedFilterRegistration.push({ field: 'registrationNumber', value: this.filterFormGroup.controls.registrationNumber.value[0].name, operator: 'contains' })
            }
        }

        if (this.filterFormGroup.controls.gstCodeId.value) {
            if (this.filterFormGroup.controls.gstCodeId.value.length > 1) {
                this.filterFormGroup.controls.gstCodeId.value.forEach((item) => {
                    nestedFiltersGstCode.push({ field: 'gstCodeName', value: item.name, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.gstCodeId.value.length == 1) {
                nestedFiltersGstCode.push({ field: 'gstCodeName', value: this.filterFormGroup.controls.gstCodeId.value[0].name, operator: 'eq' })
            }
        }

        if (nestedFiltersSubsidiariesName[0]) {
            filters.push({ logic: 'or', filters: nestedFiltersSubsidiariesName })
        }

        if (nestedFiltersSubsidiariesCode[0]) {
            filters.push({ logic: 'or', filters: nestedFiltersSubsidiariesCode })
        }

        if (nestedFilterRegistration[0]) {
            filters.push({ logic: 'or', filters: nestedFilterRegistration })
        }

        if (nestedFiltersGstCode[0]) {
            filters.push({ logic: 'or', filters: nestedFiltersGstCode })
        }

        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.loadItemBuilderDetails();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    loadItemBuilderDetails() {
        this.blockUILoaderService.startBlockUILoader();
        const url = this.configs.subsidiaryController + 'GetAllSubsidiary';
        const params = { ...this.state };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUILoaderService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //assigns data
                        if (!_.isEmpty(data.returnObject)) {
                            this.data = data.returnObject.data[0];
                            if (this.isSearch) {
                                this.data = data.returnObject.data[0].map(val => {
                                    val.parentId = null;
                                    return val;
                                });
                            }
                            this.setRefferenceData(data.returnObject.data);
                            this.originalData = _lodash.cloneDeep(this.data);
                        }
                        else
                            this.isViewMode = false;
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    getGstCodes() {
        this.isLoading = true;

        const actionUrl = this.configs.masterDataController + "GetGstCodes";
        const params: any = {};
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.gstCodeList = data.returnObject;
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

    private refineDataToBeSaved() {

        var filteredData = _.filter(this.originalData, function (obj) {
            var isNotAvailable = !_.findWhere(this.data, { id: obj.id });
            if (isNotAvailable) {
                obj.isDeleted = true;
            }
            return isNotAvailable;
        }, this);
        return filteredData;
    }

    isSubsidiariesUnique(): boolean {
        var chained = _.chain(this.data).map(function (item) { return item.name }) as any;
        var uniqueValues = _.uniq(chained?._wrapped);
        // return this.data?.length == uniqueValues.length ? true : false;
        return true;
    }

    public saveSubsidiaries() {

        var isUnique = this.isSubsidiariesUnique();

        if (!isUnique)
            this.notificationService.error(this.languageFile.default.App.Dashboard.SubsidiaryManagement.UniqueNameErrorMsg);
        else {
            this.isLoading = true;

            const url = this.configs.subsidiaryController;
            var deletedData = this.refineDataToBeSaved();
            //adding deleted items to the valid tree structure
            // this.data.push.apply(this.data, deletedData);

            this._dataService.add<any>(url, this.data)
                .pipe(finalize(() => this.isLoading = false))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            if (!_.isEmpty(data.returnObject)) {
                                this.data = data.returnObject;
                                this.originalData = _lodash.cloneDeep(this.data);
                                this.state.filter.filters = [];
                                this.globalSearchText.nativeElement.value = '';
                                this.filterFormGroup.reset();
                            }
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });
        }
    }

    public createFormGroup({ isNew, dataItem }: CreateFormGroupArgs): any {
        const item = isNew ? {} : dataItem;

        this.formGroup = new UntypedFormGroup({
            'subsidiaryId': new UntypedFormControl(item.subsidiaryId),
            'parentId': new UntypedFormControl(item.parentId),
            'name': new UntypedFormControl(item.name, [Validators.required]),
            'code': new UntypedFormControl(item.code, Validators.required),
            'registrationNumber': new UntypedFormControl(item.registrationNumber, Validators.required),
            'gstCodeId': new UntypedFormControl(item.gstCodeId, Validators.required),
            'timeZoneId': new UntypedFormControl(item.timeZoneId?.toString(), Validators.required),
            'abnNumber': new UntypedFormControl(item.abnNumber, [Validators.maxLength(20)])
        });
        if (!isNew) {
            this.formGroup.get('timeZoneId').disable();
        }
        return this.formGroup;
    }

    initializeFormControls() {
        this.formGroup = new UntypedFormGroup({
            subsidaryName: new UntypedFormControl([])
        });

        this.filterFormGroup = new UntypedFormGroup({
            name: new UntypedFormControl(null),
            code: new UntypedFormControl(null),
            registrationNumber: new UntypedFormControl(null),
            gstCodeId: new UntypedFormControl(null)
        })
    }

    resetFilter() {
        this.globalSearchText.nativeElement.value = '';
        this.isFilterApplied = false;
        this.state.filter.filters = [];
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.filterFormGroup.reset();
        this.isSearch = false;
        this.loadItemBuilderDetails();
        this.isOpened = false;
    }

    public getGstCode(id: number): any {
        return this.gstCodeList.find((x) => x.id === id);
    }

    public getTimeZone(id: string): any {
        if (id == "" || id == null) {
            return '';
        }
        else {
            return this.timeZoneList.find((x) => x.value.toString() === id.toString());
        }
    }

    navigateToLink(isViewMode: boolean, subsidiary?: any) {
        if (subsidiary) {
            const dialogRef = this.dialog.open(EmailSMSAlertLandingComponent, {
                data: {
                    title: "Create Client",
                    formHeaderId: this.formHeaderId,
                    formHeaderAnswersId: this.formHeaderAnswersId,
                    subsidiaryId: subsidiary['id'],
                    isView: isViewMode,
                    submitCallback: (result) => this.postUpdateAction(result)
                },
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            });
        }
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    closeModal() {
        this.isOpened = false;
    }

    openDialogCreateSubsidiary(): void {
        const dialogRef = this.dialog.open(CreateSubsidiaryComponent, {
            data: {
                title: "Create Client",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' }
        });
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    postUpdateAction(result: any) {
        throw new Error('Method not implemented.');
    }

    public setRefferenceData(data) {
        if (data) {
            this.subsidairyNameList = data[1] ? data[1].map((o) => ({ name: o })) : [];
            this.subsidiaryCodeList = data[2] ? data[2].map((o) => ({ name: o })) : [];
            this.registrationNumberList = data[3] ? data[3].map((o) => ({ name: o })) : [];
            this.gstList = data[4] ? data[4].map((o) => ({ name: o })) : [];
        }
    }
}