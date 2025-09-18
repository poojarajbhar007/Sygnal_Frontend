import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { GroupResult, groupBy } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { FormComponentType } from '../../../../shared/constants/constant';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { FormAnswer } from './models/form-answer';
import { FormHeaderFiltering } from './models/form-header';
import { FormComponent } from './models/form-section-component';
import { getDate, addYears } from '@progress/kendo-date-math';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { Constants } from '../../../../shared/constants/constant'

@Component({
    selector: 'app-form-dynamic-filtering-directive',
    templateUrl: './form-dynamic-filtering.component.html',
    styleUrls: ['./form-dynamic-filtering.component.scss']
})
export class FormDynamicFilteringComponent implements OnInit {
    @Input() formCategoryId: number;
    @Output() searchEvent = new EventEmitter<string>();
    @Output() resetEvent = new EventEmitter<string>();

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
    //#endregion

    constructor(private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService,
        private _dataService: DataService,
        private configService: Configuration,
        private fb: UntypedFormBuilder,
        public datepipe: DatePipe
        , private formsHandler: FormHandlerService) {
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {
        this.getFilterData(this.datepipe.transform(addYears(getDate(new Date()), -1), Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT), this.datepipe.transform(getDate(new Date()), Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT));
        this.initForm();
    }

    getFilterData(fromDate: any, todate: any) {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.dynamicFormFilterController + this.configService.getFormFilterDataByCategoryId;
        const params: any = {
            "formCategoryId": this.formCategoryId,
            "formDate": fromDate,
            "toDate": todate
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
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

    onChangeFromDate(fromDate: any) {
        this.isDisabledForms = true;
        this.isDisabledComponents = true;
        this.searchForm.get('formHeader').reset();
        this.searchForm.get('sectionComponent').reset();
        this.disableFormComponents();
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
        this.isDisabledForms = true;
        this.isDisabledComponents = true;
        this.searchForm.get('formHeader').reset();
        this.searchForm.get('sectionComponent').reset();
        this.disableFormComponents();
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
            formCategoryId: new UntypedFormControl(this.formCategoryId),
            formName: new UntypedFormControl()
        });
    }

    clear() {
        this.searchForm.reset();
        this.isDisabledForms = true;
        this.disableFormComponents();
        this.resetEvent.emit("reset");
    }

    public defaultForm: FormHeaderFiltering = { formName: 'Select form', formHeaderId: null };
    public defaultFormSelect: { formName: string } = { formName: '----- Select form -----' };
    public defaultComponent: { question: string, sectionComponentId: number } = { question: 'Select component', sectionComponentId: null };
    public defaultComponentSelect : { question: string } = { question: '----- Select component -----' };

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

    handleFormChange(value) {
        this.selectedComponent = undefined;
        this.selectedAnswer = undefined;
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

    search() {
        if (this.searchForm.valid) {
            const model = this.searchForm.getRawValue();
            if (model != null && model != undefined) {
                model.toDate = this.datepipe.transform(model.toDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT);
                model.fromDate = this.datepipe.transform(model.fromDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT);
            }
            if (model.searchDate != null) {
                model.searchDate = this.datepipe.transform(model.searchDate, Constants.DATE_FMT_DYNAMIC_FILTERING_COMPONENT);
            }
            this.searchEvent.emit(model);
        }
        else {
            this.formsHandler.formValidation(this.searchForm);
        }
    }

    handleFilterForm(value) {
        this.dataForm = this.allFormData.filter((s) => s.formName.toLowerCase().indexOf(value.toLowerCase()) !== -1);
    }

    public handleFilterComponent(query: string): void {
        const predicate = (item) => item.question.toLowerCase().indexOf(query.toLowerCase()) >= 0;
        const dataResult = this.dataResultComponents;
        this.groupedData = groupBy(dataResult.filter(predicate), [{ field: 'componentTypeName' }]);
    }
}
