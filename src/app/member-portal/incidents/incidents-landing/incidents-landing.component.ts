import { ActivatedRoute, Router } from '@angular/router';
import { OnInit, Component, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { PagerSettings, GridDataResult, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as _ from 'underscore';
import { MatDialog } from '@angular/material/dialog';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { FormListViewComponent } from '../../components/form-list-view/form-list-view.component';
import { FormCategoryType, Constants, GlobalFilters } from '../../../../shared/constants/constant';
import { UntypedFormGroup, UntypedFormControl, UntypedFormBuilder, Validators } from '@angular/forms';
import { Subject, Subscription } from "rxjs";
import { FormComponent } from '../../components/form-dynamic-filtering/models/form-section-component';
import { DatePipe } from '@angular/common';
import { getDate, addYears } from '@progress/kendo-date-math';
import { GroupResult, groupBy } from '@progress/kendo-data-query';
import { FormHeaderFiltering } from '../../components/form-dynamic-filtering/models/form-header';
import { FormAnswer } from '../../components/form-dynamic-filtering/models/form-answer';
import { FormComponentType } from '../../../../shared/constants/constant';

@Component({
    selector: 'incidents-landing',
    templateUrl: './incidents-landing.component.html',
    styleUrls: ["./incidents-landing.component.scss"]
})

export class IncidentsLandingComponent implements OnInit, OnDestroy {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10,
    };
    public paginationConfig: PagerSettings;
    public incidentsList: any[] = [];
    public allIncidentsList: any[] = [];
    public gridDataList: any[] = [];
    public primaryFormList: any[] = [];
    public isClientTypeCreateAllowed: boolean = false;
    public statusTypes: any[] = [{ name: 'Active', isRetired: false }, { name: 'Retired', isRetired: true }];
    public isLoading: boolean;
    public isOpened: boolean = false;
    public filterFormGroup: UntypedFormGroup;    
    public globalSearchPlaceholder = '';
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public filterCriterion: any = {};
    @ViewChild('searchField') searchField: ElementRef;
    public isFilterApplied: boolean = false;

    public isDisabledComponents = true;
    public isDisabledAnswers = true;
    public isDisabledForms = false;
    public searchModel = FormComponent;
    public searchForm: UntypedFormGroup

    private languageFileObject: any;

    //#region component list
    public textComponet = false;
    public textAreaComponent = false;
    public datePicker = false;
    public singleChoice = false;
    public multiChoice = false;

    public defaultForm: FormHeaderFiltering = { formName: 'Select form', formHeaderId: null };
    public defaultFormSelect: { formName: string } = { formName: '----- Select form -----' };
    public defaultComponent: { question: string, sectionComponentId: number } = { question: 'Select component', sectionComponentId: null };
    public defaultComponentSelect : { question: string, sectionComponentId: number } = { question: '----- Select component -----', sectionComponentId: null };

    public dataForm: Array<FormHeaderFiltering> = [];
    public allFormData: any;
    public dataComponent: Array<FormComponent> = [];
    public groupedData: GroupResult[];
    public allComponents: any;
    public dataOptions: Array<FormAnswer> = [];

    public selectedForm: FormHeaderFiltering;
    public selectedComponent: FormComponent;
    public selectedAnswer: any;

    public dataResultComponents: any;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration,
        private formsHandler: FormHandlerService, public datepipe: DatePipe, private fb: UntypedFormBuilder, private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private primaryFormAddDialog: MatDialog
    ) {
        this.state = this.paginationService.state;
        this.paginationConfig = this.paginationService.updatePagination();
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.IncidentsLanding.join(', ');
    }

    ngOnInit(): void {
        //this.isClientTypeCreateAllowed = this.permissionsService.getPermission(PermissionList.ClientTypeCreate) ? true : false;
        this.initForm();
        this.loadIncidentsDetails();
        this.getFilterData(this.datepipe.transform(addYears(getDate(new Date()), -1), Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT), this.datepipe.transform(getDate(new Date()), Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT));
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }

    public resetFormGenericMethod() {
        this.searchForm.controls.mcOption.setValue(null);
        this.searchForm.controls.scOptionId.setValue(null);
        this.searchForm.controls.searchDate.setValue(null);
        this.searchForm.controls.searchTextArea.setValue(null);
        this.searchForm.controls.searchText.setValue(null);
        this.searchForm.controls.sectionComponent.setValue(null);
    }

    public resetStateFilters() {
        this.isDisabledForms = true;
        this.disableFormComponents();
        this.filterCriterion = {};
        this.isOpened = false;
        this.state.skip = 0;
        this.state.take = 10;
        this.isFilterApplied = false;
    }

    resetFilter() {
        this.searchField.nativeElement.value = '';
        this.resetFormGenericMethod();
        this.searchForm.controls.formHeader.setValue(null);
        this.searchForm.controls.formName.setValue(null);
        this.resetStateFilters();
        this.loadIncidentsDetails();
    }

    public invokeGlobalSearch(event) {
        this.resetFormGenericMethod();
        this.searchForm.controls.formHeader.setValue(null);
        this.searchForm.controls.formName.setValue(null);
        this.resetStateFilters();
        if (event.length > 0) {
            this.filterCriterion.filterValue = event;
        } else {
            delete this.filterCriterion.filterValue;
        }
        this.loadIncidentsDetails();
    }
    
    public searchFilter(event) {        
        this.searchSubject.next(event);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        if (this.state.sort[0]) {
            let sort = this.state.sort[0];
            this.filterCriterion.orderByColumnName = sort.field;
            this.filterCriterion.sortOrder = sort.dir;
        }
        this.loadIncidentsDetails();
    }

    openPrimaryFormAddDialog() {

        const dialogRef = this.primaryFormAddDialog.open(FormListViewComponent,{
            width: '48%',
            height: '100%',
            panelClass: 'custom-dialog-wrapper',
            position: { right: '0', top: '0' }
        });
        dialogRef.componentInstance.formCategoryId = FormCategoryType.IncidentPrimary;
        dialogRef.disableClose = true;
        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {

                if (result.id > 0) {

                    this.navigateToIncidentCreate(Number(result.id));
                }
            }

        });
    }

    public loadIncidentsDetails(filterApplied?: boolean) {
        if (filterApplied) {
            this.isFilterApplied = true;
        }
        this.isLoading = true;
        const url = this.configs.incidentsController + 'IncidentList';
        let params: any = {
            skip: this.state.skip,
            take: this.state.take,
            ...this.filterCriterion
        }

        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.incidentsList = data.returnObject.incidentListDetails;
                            this.gridDataList = data.returnObject.incidentListDetails;
                            this.gridData = { data: data.returnObject.incidentListDetails ? data.returnObject.incidentListDetails : [], total: data.returnObject.totalCount };
                            this.primaryFormList = data.returnObject.primaryFormList;
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    navigateToLink(id?: any) {
        if (id)
            this.router.navigate(['./dashboard/incidents/add', { incidentId: id }]);
        else
            this.router.navigate(['./dashboard/incidents/add']);
    }

    navigateToIncidentCreate(id?: number) {
        if (id) {
            this.router.navigate(['./dashboard/incidents/add', { formId: id }]);
        }
    }

    navigateToSecondaryForms(incidentId: number) {
        this.router.navigate(['./dashboard/incidents/secondary-forms', { incidentId: incidentId }]);
    }

    applyFilters() {
        if (this.searchForm.valid) {
            this.searchField.nativeElement.value = '';
            this.filterCriterion = {};
            this.state.skip = 0;
            this.state.take = 10;
            const model = this.searchForm.getRawValue();
            if (model != null && model != undefined) {
                model.toDate = this.datepipe.transform(model.toDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT);
                model.fromDate = this.datepipe.transform(model.fromDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT);
            }
            if (model.searchDate != null) {
                model.searchDate = this.datepipe.transform(model.searchDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT);
            }            
            if(model.sectionComponent?.sectionComponentId === null){
                model.sectionComponent = null;
            }

            model.formName =  model.formHeader.formName;
            this.filterCriterion.dynamicFormFilterRequest = model;
            this.loadIncidentsDetails(true);
        }
        else {
            this.formsHandler.formValidation(this.searchForm);
        }
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }
    

    getFilterData(fromDate: any, todate: any) {
        this.isLoading = true;
        const actionUrl = this.configs.dynamicFormFilterController + this.configs.getFormFilterDataByCategoryId;
        const params: any = {
            "formCategoryId": 4,
            "formDate": fromDate,
            "toDate": todate
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.dataForm = data.returnObject.formList;
                        this.allFormData = data.returnObject.formList;
                        this.groupedData = groupBy(data.returnObject.sectionComponents, [{ field: 'sectionName' }]);
                        this.dataComponent = data.returnObject.sectionComponents;
                        this.allComponents = data.returnObject.sectionComponents;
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

    onDateChangeHandler(){
        this.isDisabledForms = true;
        this.isDisabledComponents = true;
        this.searchForm.get('formHeader').reset();
        this.searchForm.get('sectionComponent').reset();
        this.disableFormComponents();
    }

    onChangeFromDate(fromDate: any) {
        this.onDateChangeHandler();
        const toDate = this.searchForm.get('toDate').value;
        if (toDate !== undefined && toDate !== null && fromDate !== undefined && fromDate !== null) {
            if (fromDate > toDate) {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.DynamicFilterForm.ErrorMessages.TodateSmall);
            }
            else {
                this.isDisabledForms = false;
                this.getFilterData(this.datepipe.transform(fromDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT), this.datepipe.transform(toDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT));
            }
        }
    }

    onChangeToDate(toDate: any) {
        this.onDateChangeHandler();
        const fromDate = this.searchForm.get('fromDate').value;
        if (toDate !== undefined && toDate !== null && fromDate !== undefined && fromDate !== null) {
            if (fromDate > toDate) {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.DynamicFilterForm.ErrorMessages.TodateSmall);
            }
            else {
                this.isDisabledForms = false;
                this.getFilterData(this.datepipe.transform(fromDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT), this.datepipe.transform(toDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT));
            }
        }
    }

    initForm() {
        this.searchForm = this.fb.group({
            mcOption: new UntypedFormControl(),
            scOptionId: new UntypedFormControl(),
            searchDate: new UntypedFormControl(),
            searchTextArea: new UntypedFormControl(),
            searchText: new UntypedFormControl(),
            sectionComponent: new UntypedFormControl(),
            formHeader: new UntypedFormControl(null, Validators.required),
            fromDate: new UntypedFormControl(addYears(getDate(new Date()), -1), [Validators.required]),
            toDate: new UntypedFormControl(getDate(new Date()), [Validators.required]),
            formCategoryId: new UntypedFormControl(4),
            formName: new UntypedFormBuilder()
        });
    }

    handleFormChange(value) {
        this.selectedComponent = undefined;
        this.selectedAnswer = undefined;
        this.resetFormGenericMethod();
        this.disableFormComponents();
        this.selectedForm = value;
        if (value.formName === this.defaultForm.formName) {
            this.isDisabledComponents = true;
            this.dataResultComponents = [];
        } else {
            this.isDisabledComponents = false;
            this.filterSectionComponent(value);
        }
    }

    filterSectionComponent(value: FormHeaderFiltering) {
        this.dataResultComponents = this.allComponents.filter((s) => s.formName.toLowerCase() === value.formName.toLowerCase());
        this.groupedData = groupBy(this.dataResultComponents, [{ field: 'componentTypeName' }])
    }

    handleComponentChange(value) {
        this.disableFormComponents();
        this.selectedComponent = value;
        this.selectedAnswer = undefined;
        this.enableFormComponents(value);
    }

    enableFormComponents(value: FormComponent) {
        switch (value.componentTypeId) {
            case FormComponentType.Text: {
                this.textComponet = true;
                this.searchForm.get('searchText').setValidators(Validators.required);
                break;
            }
            case FormComponentType.DatePicker: {
                this.datePicker = true;
                this.searchForm.get('searchDate').setValidators(Validators.required);
                break;
            }
            case FormComponentType.TextArea: {
                this.textAreaComponent = true;
                this.searchForm.get('searchTextArea').setValidators(Validators.required);
                break;
            }
            case FormComponentType.SingleChoice: {
                this.singleChoice = true;
                this.dataOptions = value.optionDetails;
                this.searchForm.get('scOptionId').setValidators(Validators.required);
                break;
            }
            case FormComponentType.MultiChoice: {
                this.multiChoice = true;
                this.dataOptions = value.optionDetails;
                this.searchForm.get('mcOption').setValidators(Validators.required);
                break;
            }
        }
    }

    disableFormComponents() {
        this.textComponet = false;
        this.textAreaComponent = false;
        this.datePicker = false;
        this.singleChoice = false;
        this.multiChoice = false;
        this.updateFormControl('searchText');
        this.updateFormControl('mcOption');
        this.updateFormControl('scOptionId');
        this.updateFormControl('searchDate');
        this.updateFormControl('searchTextArea');
    }

    updateFormControl(formControlName: string) {
        this.searchForm.get(formControlName).reset();
        this.searchForm.get(formControlName).clearValidators();
        this.searchForm.get(formControlName).markAsUntouched();
        this.searchForm.get(formControlName).markAsPristine();
        this.searchForm.get(formControlName).updateValueAndValidity();
    }

    handleFilterForm(value) {
        this.dataForm = this.allFormData.filter((s) => s.formName.toLowerCase().indexOf(value.toLowerCase()) !== -1);
    }

    public handleFilterComponent(query: string): void {
        const predicate = (item) => item.question.toLowerCase().indexOf(query.toLowerCase()) >= 0;
        const dataResult = this.dataResultComponents;
        this.groupedData = groupBy(dataResult.filter(predicate), [{ field: 'componentTypeName' }]);
    }
    //#endregion
}