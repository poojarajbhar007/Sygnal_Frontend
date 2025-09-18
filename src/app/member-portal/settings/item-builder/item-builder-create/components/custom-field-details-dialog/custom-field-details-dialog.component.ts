import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import * as _ from 'underscore';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormHandlerService } from '../../../../../../../shared/services/global/form-handler.service';
import { CustomValidators } from '../../../../../../../shared/services/validators/custom-validators';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { ItemListUniqueValidator } from '../../services/item-list-unique-values.validator';
import { Configuration } from '../../../../../../../shared/utilities/configuration';
import { LookupDetails } from '../../../../../../../shared/models/lookup-model-general';

@Component({
    selector: 'custom-field-details-dialog',
    templateUrl: './custom-field-details-dialog.component.html'
})

export class CustomFieldDetailsDialogComponent implements OnInit {

    private formControlNames = ['customFieldTypeId', 'fieldName'];
    public customFieldsForm: UntypedFormGroup;
    public isViewMode: boolean = false;
    public customFiledTypeList: LookupDetails[];
    public isCustomFieldOptionsVisible: boolean = false;
    public optionList: any[] = [];
    public customFieldData: any;
    public headerLabels: string = 'Add';
    public isDeleteAllowed: boolean = true;
    public customFieldList: any[] = [];
    private itemId: boolean = false;
    private languageFile: any;
    private isNewItemEdit: boolean;

    constructor(private route: ActivatedRoute, private blockUIService: UILoaderService, private router: Router, private formHandlerService: FormHandlerService,
        public dialogRef: MatDialogRef<CustomFieldDetailsDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {

        this.initializeFormControls();
        this.customFiledTypeList = this.data.customFieldTypes;
        this.customFieldData = this.data.customFieldData;
        this.isNewItemEdit = this.customFieldData ? true : false;
        this.customFieldList = this.data.customFieldList;
        this.isDeleteAllowed = !(this.data.isItemLocked && this.customFieldData?.id > 0);
        this.itemId = !_.isEmpty(this.customFieldData) ? this.customFieldData['id'] : 0;
        this.bindInitialValues();

        this.customFieldsForm.controls["customFieldTypeId"].valueChanges
            .subscribe(fieldType => {
                this.changeFieldOptionVisibility(fieldType);
         });
    }

    bindDataToBeEdited() {
        this.customFieldsForm.patchValue(this.customFieldData);
        if (this.customFieldData.customFieldTypeId == 2)
            this.changeFieldOptionVisibility(2);
            
        this.optionList = this.customFieldData.customFieldOptions;
        _.each(this.optionList, function (option, i) {
            option.optionId = option.id ? option.id : option.optionId;
            this.customFieldsForm.addControl('option_' + option.optionId, new UntypedFormControl(option.optionName, [Validators.required]));
        }, this);
    }

    private changeFieldOptionVisibility(fieldType: any) {
        if (fieldType == 2)
            this.isCustomFieldOptionsVisible = true;
        else {
            this.isCustomFieldOptionsVisible = false;
            _.each(this.optionList, function (option, i) {
                this.deleteOption(option);
            }, this);
        }
    }

    addCustomFieldOptions() {
        var maxOption = { optionId: 0, isNew: true };
        if (!_.isEmpty(this.optionList) && this.optionList.length != 0)
            maxOption = _.max(this.optionList, function (o) { return o.optionId; });
        var nextOptionId = maxOption?.optionId + 1;
        this.customFieldsForm.addControl('option_' + nextOptionId, new UntypedFormControl('', [Validators.required]));
        this.optionList?.push({ optionId: nextOptionId, isNew: true });
    }

    private initializeFormControls() {

        this.customFieldsForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName == 'customFieldTypeId')
                this.customFieldsForm.addControl(controlName, new UntypedFormControl('', [CustomValidators.invalidValueValidator]));
            else
                this.customFieldsForm.addControl(controlName, new UntypedFormControl('', [Validators.required]));
        }, this);
    }

    deleteOption(option: any) {

        if (option['id'] > 0)        
            option.isDeleted = true;
        else
            this.optionList = _.reject(this.optionList, function (d) { return d.optionId === option.optionId; });

        this.customFieldsForm.removeControl('option_' + option.optionId);
    }

    bindInitialValues() {
        this.headerLabels = this.data.headerLabels;

        this.customFieldsForm.get('customFieldTypeId').patchValue(0);

        if (!this.isDeleteAllowed)
            this.customFieldsForm.get('customFieldTypeId').disable();

        if (!_.isEmpty(this.customFieldData))
            this.bindDataToBeEdited();
    }

    processGridData(data: any) {

        var saveObj = {};
        saveObj = data;

        var optionDetails = [];
        _.each(this.optionList, function (option, i) {           
            option.optionName = data['option_' + option.optionId];
            option.optionId = option.optionId;
            optionDetails.push(option);
        }, this);

        saveObj['customFieldOptions'] = optionDetails;

        return saveObj;
    }

    addCustomField() {
        this.formHandlerService.formValidation(this.customFieldsForm);
        if (this.customFieldsForm.valid) {
            var saveObj = this.customFieldsForm.getRawValue();

            var isUnique = ItemListUniqueValidator.isListUnique(saveObj, this.optionList, 'option_', 'optionId');

            var customFieldTypeId = saveObj['customFieldTypeId'];
            var validOptionsList = this.optionList.filter(f => !f.isDeleted);

            var isCustomFieldUnique = ItemListUniqueValidator.isItemUnique(saveObj['fieldName'], this.customFieldList, 'fieldName', this.itemId, this.isNewItemEdit);
            
            //Checks if Custom Field is unique
            if (!isCustomFieldUnique)
                this.notificationService.error(this.languageFile.default.App.Dashboard.FormBuilder.CustomFieldUniqueNameErrorMsg);
            else if (customFieldTypeId == 2 && validOptionsList.length == 0)
                this.notificationService.error(this.languageFile.default.App.Dashboard.FormBuilder.RequireAtleastOneOptionErrorMsg);
            else if (!isUnique)
                this.notificationService.error(this.languageFile.default.App.Dashboard.FormBuilder.CustomFieldOptionUniqueNameErrorMsg);
            else{
                var processedData = this.processGridData(saveObj);

                this.closeDialog(processedData);
            }
        }
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}