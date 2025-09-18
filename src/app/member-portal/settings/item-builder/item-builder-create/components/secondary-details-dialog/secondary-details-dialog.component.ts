import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import * as _ from 'underscore';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormHandlerService } from '../../../../../../../shared/services/global/form-handler.service';
import { ItemListUniqueValidator } from '../../services/item-list-unique-values.validator';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';

@Component({
    selector: 'secondary-details-dialog',
    templateUrl: './secondary-details-dialog.component.html'
})

export class SecondaryDetailsDialogComponent implements OnInit {

    private formControlNames = ['fieldName'];
    public secondaryDetailsForm: UntypedFormGroup;
    public isViewMode: boolean = false;
    public isCustomFieldOptionsVisible: boolean = false;
    public tertiaryList: any[] = [];
    public secondaryData: any;
    public headerLabels: string = 'Add';
    public isDeleteAllowed: boolean = true;
    private secondaryList: any[] = [];
    private itemId: boolean = false;
    private languageFile: any;
    private isNewItemEdit: boolean;

    constructor(private route: ActivatedRoute, private blockUIService: UILoaderService, private router: Router, private formHandlerService: FormHandlerService,
        public dialogRef: MatDialogRef<SecondaryDetailsDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {

        
        this.initializeFormControls();
        this.secondaryData = this.data.secondaryData;
        this.isNewItemEdit = this.secondaryData ? true : false;
        this.secondaryList = this.data.secondaryList;
        this.isDeleteAllowed = !(this.data.isItemLocked && this.secondaryData?.id > 0);
        this.itemId = !_.isEmpty(this.secondaryData) ? this.secondaryData['id'] : 0;
        this.bindInitialData();
        this.bindDataToBeEdited();
    }

    private initializeFormControls() {

        this.secondaryDetailsForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            this.secondaryDetailsForm.addControl(controlName, new UntypedFormControl('', [Validators.required]));
        }, this);
    }

    private bindInitialData() {
        this.headerLabels = this.data.headerLabels;
    }

    bindDataToBeEdited() {
        if (!_.isEmpty(this.secondaryData)) {
            this.secondaryDetailsForm.patchValue(this.secondaryData);
            this.tertiaryList = this.secondaryData.tertiaries;

            _.each(this.tertiaryList, function (tertiary, i) {
                tertiary.tertiaryId = tertiary.id ? tertiary.id : tertiary.tertiaryId;
                this.secondaryDetailsForm.addControl('tertiary_' + tertiary.tertiaryId, new UntypedFormControl(tertiary.fieldName, [Validators.required]));
            }, this);
        }
    }

    addSecondary() {
        this.formHandlerService.formValidation(this.secondaryDetailsForm);
        if (this.secondaryDetailsForm.valid) {

            var saveObj = this.secondaryDetailsForm.getRawValue();
            var isUnique = ItemListUniqueValidator.isListUnique(saveObj, this.tertiaryList, 'tertiary_', 'tertiaryId');

            var isSecondaryFieldUnique = ItemListUniqueValidator.isItemUnique(saveObj['fieldName'], this.secondaryList, 'fieldName', this.itemId, this.isNewItemEdit);

            //Checks if Secondary is unique
            if (!isSecondaryFieldUnique)
                this.notificationService.error(this.languageFile.default.App.Dashboard.FormBuilder.SecondaryFieldUniqueNameErrorMsg);
            else if (!isUnique)
                this.notificationService.error(this.languageFile.default.App.Dashboard.FormBuilder.TertiaryUniqueNameErrorMsg);
            else {
                var processedData = this.processGridData(saveObj);

                this.closeDialog(processedData);
            }
        }
    }

    addTertiaries() {
        var maxOption = { tertiaryId: 0, isNew: true };
        if (!_.isEmpty(this.tertiaryList) && this.tertiaryList.length != 0)
            maxOption = _.max(this.tertiaryList, function (o) { return o.tertiaryId; });

        var nextOptionId = maxOption?.tertiaryId + 1;
        this.secondaryDetailsForm.addControl('tertiary_' + nextOptionId, new UntypedFormControl('', [Validators.required]));
        this.tertiaryList?.push({ tertiaryId: nextOptionId, isNew: true });
    }

    deleteTertiary(tertiary: any) {
        if (tertiary['id'] > 0)
            tertiary.isDeleted = true;
        else
            this.tertiaryList = _.reject(this.tertiaryList, function (d) { return d.tertiaryId === tertiary.tertiaryId; });

        this.secondaryDetailsForm.removeControl('tertiary_' + tertiary.tertiaryId);
    }

    processGridData(data: any) {

        var saveObj = {};
        saveObj = data;

        var tertiaryDetails = [];
        _.each(this.tertiaryList, function (tertiary, i) {            
            tertiary.fieldName = data['tertiary_' + tertiary.tertiaryId];
            tertiary.tertiaryId = tertiary.tertiaryId;
            tertiaryDetails.push(tertiary);
        }, this);

        saveObj['tertiaries'] = tertiaryDetails;

        return saveObj;
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}