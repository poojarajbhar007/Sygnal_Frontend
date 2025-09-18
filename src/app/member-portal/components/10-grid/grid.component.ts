import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { DataStateChangeEvent, GridDataResult } from '@progress/kendo-angular-grid';
import { State, process, CompositeFilterDescriptor, filterBy } from '@progress/kendo-data-query';
import { Observable } from 'rxjs';
import { ComponentBase } from '../common/component-base.component';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';

@Component({
    selector: 'grid-directive',
    templateUrl: './grid.component.html'
})

export class GridComponent extends ComponentBase implements OnInit {

    @Input() component: UntypedFormGroup;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;
    public columns: any[];
    public gridData: any;


    public view: GridDataResult;
    public gridState: State = {
        sort: [],
        skip: 0,
        take: 5
    };

    public formGroup: UntypedFormGroup;
    private editedRowIndex: number;

    constructor(public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        const columnlist = this.component.get('formHeaderViewSectionComponentOption').value;
        this.columns = [];
        this.columns.push({ 'field': 'RowIndex', 'title': 'Index', 'required': false, 'disabled': true, 'type': 'int' });
        columnlist.forEach(item => { this.columns.push({ 'field': item.formHeaderSectionComponentOptionId.toString(), 'title': item.optionDisplayName, 'required': false, 'disabled': false, 'type': 'string' }); });
        this.bindModel();
        this.addBranchingControllers(this.component);
    }

    bindModel() {
        this.gridData = [];
        const answers = this.component.get('formHeaderViewAnswerGridDetails').value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            this.gridData = answers;
            this.bindGridData();
        }
    }

    bindGridData() {
        this.view = process(this.gridData, this.gridState);
        this.component.get([this.controllerName]).patchValue(this.gridData);
        this.component.get('formHeaderViewAnswerGridDetails').patchValue(this.gridData);
    }

    public onStateChange(state: DataStateChangeEvent) {
        this.gridState = state;
        const data = this.gridData;
        this.view = process(data, this.gridState);
    }

    public addHandler({ sender }) {
        this.closeEditor(sender);
        this.formGroup = new UntypedFormGroup({});
        this.columns.forEach(column => {
            this.formGroup.addControl(column['field'], column['required'] ? new UntypedFormControl('', Validators.required) : new UntypedFormControl(''));
            if (column['disabled']) { this.formGroup.get(column['field']).disable(); }
        });
        const index = this.gridData?.length + 1;
        this.formGroup.get('RowIndex').patchValue(index);
        sender.addRow(this.formGroup);
    }

    public editHandler({ sender, rowIndex, dataItem }) {
        this.closeEditor(sender);
        this.formGroup = new UntypedFormGroup({});
        this.columns.forEach(column => {
            const value = dataItem[column['field']]?.toString();
            this.formGroup.addControl(column['field'], column['required'] ? new UntypedFormControl(value, Validators.required) : new UntypedFormControl(value));
            if (column['disabled']) { this.formGroup.get(column['field']).disable(); }
        });

        this.editedRowIndex = rowIndex;
        sender.editRow(rowIndex, this.formGroup);
    }

    public cancelHandler({ sender, rowIndex }) {
        this.closeEditor(sender, rowIndex);
    }

    public saveHandler({ sender, rowIndex, formGroup, isNew }) {
        const item = formGroup.getRawValue();
        if (isNew) { this.gridData.push(item); }
        else { this.gridData[rowIndex] = item; }
        this.bindGridData();
        sender.closeRow(rowIndex);
    }

    public removeHandler({ dataItem }) {
        const index: number = this.gridData.indexOf(dataItem);
        if (index !== -1) {
            this.gridData.splice(index, 1);
            this.gridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
        }
        this.bindGridData();
    }

    private closeEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.formGroup = undefined;
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
}