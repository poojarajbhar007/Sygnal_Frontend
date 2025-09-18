import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, ViewChild, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { delay, finalize, map, switchMap, tap } from 'rxjs/operators';
import * as _ from 'underscore';
import { ReferenceDataTypes, IReferenceData } from '../../../../../shared/models/reference-data.model';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { CustomFieldDetailsDialogComponent } from './components/custom-field-details-dialog/custom-field-details-dialog.component';
import { SecondaryDetailsDialogComponent } from './components/secondary-details-dialog/secondary-details-dialog.component';
import { CustomValidators } from '../../../../../shared/services/validators/custom-validators';
import * as _lodash from 'lodash';
import { LookupDetails } from '../../../../../shared/models/lookup-model-general';
import { DataCrierion } from './constants';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { from } from 'rxjs';
import { MatSlideToggleChange } from '@angular/material/slide-toggle';

@Component({
    selector: 'item-builder-create',
    templateUrl: './item-builder-create.component.html',
    styleUrls: ["./item-builder-create.component.scss"]
})

export class ItemBuilderCreateComponent implements OnInit {

    private formControlNames = ['itemTypeId', 'itemName', 'formIncluded', 'itemHrDocuments', 'issuedDateRequired', 'expirationDateRequired', 'customFieldsNotRequired', 'secondariesNotRequired', 'uploadEvidenceNotRequired', 'customLevelDetails'];
    public itemBuilderForm: UntypedFormGroup;
    public isViewMode: boolean = false;
    public itemId: number;
    public itemBuilderDetails: any;
    public itemTypeList: LookupDetails[];
    public customFiledTypeList: LookupDetails[];
    public customFieldsDetails: any[] = [];
    public deletedCustomFieldsDetails: any[] = [];
    public secondaryDetails: any[] = [];
    public deletedSecondaryDetails: any[] = [];
    public isItemLocked = false;
    public isItemRetired = false;
    private languageFile: any;
    public formHeading: string;
    public customLevels: any[];
    public itemHrDocumentsList: any[];
    public includeHRDocument: boolean = false;    
    
    @ViewChild('multiselect') public multiselect: MultiSelectComponent;

    //grid configurations
    public gridDataCustomFields: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;

    public gridDataSecondaries: GridDataResult;
    public stateSecondaries: State = {
        skip: 0,
        take: 10
    };

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService,
        private customFieldDialog: MatDialog, private paginationService: PaginationConfigService, private _dialogRef: MatDialogRef<ItemBuilderCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.languageFile = configs.languageFileObject;        
    }

    ngOnInit(): void {
        this.initializeFormControls();
        this.itemId = this.data.itemId;
        this.getAvailableHrForms();
        this.loadItemBuilderDetails();

        this.formHeading = this.itemId ? this.languageFile.default.App.Dashboard.FormBuilder.ToolTips.ViewItem : this.languageFile.default.App.Dashboard.FormBuilder.CreateItem;

        this.enableControlls(this.itemId && this.itemId > 0 ? false : true);

        this.onValueChanges();

    }

    private initializeFormControls() {

        this.itemBuilderForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName == 'itemTypeId')
                this.itemBuilderForm.addControl(controlName, new UntypedFormControl('', [CustomValidators.invalidValueValidator]));
            else if (controlName == 'formIncluded')
                this.itemBuilderForm.addControl(controlName, new UntypedFormControl(false));
            else
                this.itemBuilderForm.addControl(controlName, new UntypedFormControl());
        }, this);
    }

    enableControlls(isEnable: boolean) {

        this.isViewMode = !isEnable;

        isEnable ? this.itemBuilderForm.enable() : this.itemBuilderForm.disable();

        if (this.itemId)
            this.itemBuilderForm.get('formIncluded').disable();
    }

    loadItemBuilderDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.itemBuilderController + 'GetItemBuilderDetails';
        var params: any = {
            isSummary: false,
            ItemDetailsId: this.itemId == null ? 0 : this.itemId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.itemBuilderDetails = response;
                            this.isItemLocked = response.isItemLocked;
                            this.isItemRetired = response?.itemDetails?.isRetired;
                            this.customLevels = response.customLevelDetails;
                            this.includeHRDocument = response?.itemDetails?.formIncluded;

                            this.getReferenceData();
                            this.bindInitialFormData(response);
                        }
                    }
                    this.blockUIService.stopBlockUILoader();
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    ngAfterViewInit() {
        const contains = value => s => s.customLevelName.toLowerCase().indexOf(value?.toLowerCase()) !== -1;
        this.multiselect.filterChange.bind(
            switchMap(value => from([this.customLevels]).pipe(
                tap(() => this.multiselect.loading = true),
                delay(1000),
                map((data: any) => data.filter(contains(value)))
            ))
        )
            .subscribe(x => {
                this.multiselect.loading = false;
            });
    }

    public isItemSelected(itemValue: string, controlName: string): boolean {
        if (this.itemBuilderForm.get(controlName).value) {
            if (controlName == "customLevelDetails")
                return this.itemBuilderForm.get(controlName).value?.some(item => item.customLevelId === itemValue);
            else if (controlName == "itemHrDocuments")
                return this.itemBuilderForm.get(controlName).value?.some(item => item.formHeaderId === itemValue);
        }
        else
            return null;
    }

    cleanFormData() {
        this.deletedCustomFieldsDetails = [];
        this.deletedSecondaryDetails = [];
    }

    bindInitialFormData(data: any) {

        this.bindInitialValues(data);
        if (!_.isEmpty(data)) {
            if (!_.isEmpty(data.itemDetails)) {
                data.itemDetails.issuedDateRequired = !data.itemDetails.issuedDateRequired;
                data.itemDetails.expirationDateRequired = !data.itemDetails.expirationDateRequired;

                this.itemBuilderForm.patchValue(data.itemDetails);

                if (data.itemDetails.customFieldDetails.length > 0) {
                    this.customFieldsDetails = data.itemDetails.customFieldDetails;
                    this.gridDataCustomFields = process(this.customFieldsDetails, this.state);
                }
                if (data.itemDetails.secondaryDetails.length > 0) {
                    this.secondaryDetails = data.itemDetails.secondaryDetails;
                    this.gridDataSecondaries = process(this.secondaryDetails, this.stateSecondaries);
                }

                const savedHrForms = [];
                _.each(data.itemDetails.itemHrDocuments, function (item) {
                    const filteredHrDocument = this.itemHrDocumentsList.filter(f => f.id === item.formHeaderId);
                    if (filteredHrDocument !== null && filteredHrDocument.length > 0) {
                        const obj = { formHeaderId: filteredHrDocument[0].id, name: filteredHrDocument[0].name };
                        savedHrForms.push(obj);
                    }
                }, this);

                this.itemBuilderForm.get('itemHrDocuments').patchValue(savedHrForms);

            }
        }
    }

    bindInitialValues(data: any) {

        this.itemBuilderForm.get('itemTypeId').patchValue(0);
    }

    getReferenceData() {
        var referenceData = this.itemBuilderDetails.referenceData;

        this.itemTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.ITEM_TYPES }) as IReferenceData[];
        this.customFiledTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.CUSTOM_FIELD_TYPES }) as IReferenceData[];

    }

    bindDataToBeSaved(saveData: any, isSubmitted: boolean) {
        var saveDataObj = {};
        saveData['id'] = this.itemId == null ? 0 : Number(this.itemId);

        if (saveData['formIncluded']) {

            saveData['customFieldDetails'] = [];
            saveData['secondaryDetails'] = [];
        }
        else {

            var customFileds = this.processAssociatedCustomFieldDetails();
            var secondaries = this.processAssociatedSecondaryDetails();
            saveData['customFieldDetails'] = customFileds;
            saveData['secondaryDetails'] = secondaries;
            saveData['itemHrDocuments'] = [];
        }
        saveData['expirationDateRequired'] = !saveData['expirationDateRequired'];
        saveData['issuedDateRequired'] = !saveData['issuedDateRequired'];
        saveDataObj['itemDetails'] = saveData;

        return saveDataObj;
    }

    processAssociatedCustomFieldDetails() {

        var copiedData = _lodash.cloneDeep(this.customFieldsDetails);
        _.each(copiedData, function (item, i) {

            if (item['id'] > 0) {
                var deletedItems = this.deletedCustomFieldsDetails.filter(f => f.customFieldId == item['id']);
                if (deletedItems.length > 0) {

                    _.each(deletedItems, function (option, i) {
                        item.customFieldOptions.push(option);
                    })
                }
            }
        }, this);
        return copiedData;
    }

    processAssociatedSecondaryDetails() {

        var copiedData = _lodash.cloneDeep(this.secondaryDetails);

        _.each(copiedData, function (item, i) {

            if (item['id'] > 0) {
                var deletedItems = this.deletedSecondaryDetails.filter(f => f.secondaryFieldsId == item['id']);
                if (deletedItems.length > 0) {

                    _.each(deletedItems, function (option, i) {
                        item.tertiaries.push(option);
                    })
                }
            }
        }, this);

        return copiedData;
    }

    saveItemBuilderDetails(isSubmitted: boolean) {
        this.formHandlerService.formValidation(this.itemBuilderForm);
        if (this.itemBuilderForm.valid) {
            this.blockUIService.startBlockUILoader();
            var saveObj = this.itemBuilderForm.getRawValue();

            var dataToBeSaved = this.bindDataToBeSaved(saveObj, isSubmitted);
            const url = this.configs.itemBuilderController + 'SaveItemBuilderDetails';

            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {                                                                                   
                            if (this.itemId == null) {
                                this.notificationService.sucess();
                                this.itemId = data.returnObject?.itemDetails.id;
                            }
                            else {                                
                                this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                                //Load form details
                                this.cleanFormData();
                                this.loadItemBuilderDetails();
                            }
                            this.enableControlls(false);
                            this._dialogRef.close(true);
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

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridDataCustomFields = process(this.customFieldsDetails.filter(f => !f.isDeleted), this.state);
    }

    public dataStateChangeSecondaries(state: DataStateChangeEvent): void {
        this.stateSecondaries = state;
        this.gridDataSecondaries = process(this.secondaryDetails.filter(f => !f.isDeleted), this.stateSecondaries);
    }

    addCustomFileds() {
        const dialogRef = this.customFieldDialog.open(CustomFieldDetailsDialogComponent, {
            data: { customFieldTypes: this.customFiledTypeList, headerLabels: this.languageFile.default.Shared.FormHeadings.Add, customFieldList: this.customFieldsDetails }, width: '48%',
            height: '100%',
            position: { right: '0', top: '0' },
            panelClass: ['side-popup','responsive-dialog'],
        });

        dialogRef.afterClosed().subscribe(result => {
            if (!_.isEmpty(result)) {
                this.customFieldsDetails.push(result.data);
                this.gridDataCustomFields = process(this.customFieldsDetails.filter(f => !f.isDeleted), this.state);
            }
        })
    }

    conditionalTemplateDisplay(dataItem: any) {
        return dataItem.customFieldOptions.length > 0;
    }

    conditionalSecondaryTemplateDisplay(dataItem: any) {
        return dataItem.tertiaries.length > 0;
    }

    editCustomField(dataItem: any) {

        var copiedCustomFieldData = _lodash.cloneDeep(dataItem);
        const dialogRef = this.customFieldDialog.open(CustomFieldDetailsDialogComponent,
            {
                data: { customFieldTypes: this.customFiledTypeList, customFieldData: copiedCustomFieldData, headerLabels: this.languageFile.default.Shared.FormHeadings.Save, isItemLocked: this.isItemLocked, customFieldList: this.customFieldsDetails },
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' },
                panelClass: ['side-popup','responsive-dialog']
            });

        dialogRef.afterClosed().subscribe(result => {
            if (!_.isEmpty(result)) {

                dataItem.fieldName = result.data.fieldName;
                dataItem.customFieldTypeId = result.data.customFieldTypeId;
                dataItem.customFieldOptions = result.data.customFieldOptions.filter(f => !f.isDeleted);

                var deletedItems = result.data.customFieldOptions.filter(f => f.isDeleted);
                if (deletedItems.length > 0) {
                    _.each(deletedItems, function (deletedItem, i) {
                        this.deletedCustomFieldsDetails.push(deletedItem);
                    }, this);
                }
            }
        })
    }

    deleteCustomFiled(dataItem: any, index) {
        if (dataItem['id'] > 0) {
            var customField = _.filter(this.customFieldsDetails, function (item) {
                return item.id === dataItem['id'];
            });
            if (customField.length > 0) {
                customField[0].isDeleted = true;
                this.customFieldsDetails[index] = customField[0];
            }
        }
        else
            this.customFieldsDetails.splice(index, 1);

        this.gridDataCustomFields = process(this.customFieldsDetails.filter(f => !f.isDeleted), this.state);
    }

    addSecondaries() {
        const dialogRef = this.customFieldDialog.open(SecondaryDetailsDialogComponent, {
            data: { headerLabels: this.languageFile.default.Shared.FormHeadings.Add, secondaryList: this.secondaryDetails },
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' },
            panelClass: ['side-popup','responsive-dialog']
        });

        dialogRef.afterClosed().subscribe(result => {
            if (!_.isEmpty(result)) {
                this.secondaryDetails.push(result.data);
                this.gridDataSecondaries = process(this.secondaryDetails.filter(f => !f.isDeleted), this.stateSecondaries);
            }
        })
    }

    editSecondary(dataItem: any) {
        var copiedSecondaryData = _lodash.cloneDeep(dataItem);

        const dialogRef = this.customFieldDialog.open(SecondaryDetailsDialogComponent, {
            data: { secondaryData: copiedSecondaryData, headerLabels: this.languageFile.default.Shared.FormHeadings.Save, isItemLocked: this.isItemLocked, secondaryList: this.secondaryDetails }, width: '48%',
            height: '100%',
            position: { right: '0', top: '0' },
            panelClass: ['side-popup','responsive-dialog']
        });
        dialogRef.afterClosed().subscribe(result => {
            if (!_.isEmpty(result)) {
                dataItem.fieldName = result.data?.fieldName;
                dataItem.tertiaries = result.data.tertiaries.filter(f => !f.isDeleted);

                var deletedItems = result.data.tertiaries.filter(f => f.isDeleted);
                if (deletedItems.length > 0) {
                    _.each(deletedItems, function (deletedItem, i) {
                        this.deletedSecondaryDetails.push(deletedItem);
                    }, this);
                }
            }
        })
    }

    deleteSecondary(dataItem: any, index) {
        if (dataItem['id'] > 0) {
            var secondary = _.filter(this.secondaryDetails, function (item) {
                return item.id === dataItem['id'];
            });
            if (secondary.length > 0) {
                secondary[0].isDeleted = true;
                this.secondaryDetails[index] = secondary[0];
            }
        }
        else
            this.secondaryDetails.splice(index, 1);

        this.gridDataSecondaries = process(this.secondaryDetails.filter(f => !f.isDeleted), this.stateSecondaries);
    }

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/settings/item-builder/add', { itemId: this.itemId, }]);
        else
            this.router.navigate(['./dashboard/settings/item-builder']);
    }

    sortItemsBeRetained(dataType: number) {
        if (dataType == DataCrierion.CustomFields) {
            if (this.itemId == null) {
                this.customFieldsDetails = [];
                this.deletedCustomFieldsDetails = [];
                this.gridDataCustomFields = process(this.customFieldsDetails.filter(f => !f.isDeleted), this.state);
            }
            else {
                var existingCustomFields: any[] = [];
                _.each(this.customFieldsDetails, function (item, i) {
                    if (item['id'] != 0 && item['id'] != undefined) {
                        existingCustomFields.push(item);
                    }
                }, this);

                this.customFieldsDetails = existingCustomFields;
                this.gridDataCustomFields = process(this.customFieldsDetails.filter(f => !f.isDeleted), this.state);
            }
        }
        else if (dataType == DataCrierion.Secondaries) {
            if (this.itemId == null) {
                this.secondaryDetails = [];
                this.deletedSecondaryDetails = [];
                this.gridDataSecondaries = process(this.secondaryDetails.filter(f => !f.isDeleted), this.state);
            }
            else {
                var existingSecondaryDetails: any[] = [];

                _.each(this.secondaryDetails, function (item, i) {
                    if (item['id'] != 0 && item['id'] != undefined) {
                        existingSecondaryDetails.push(item);
                    }
                }, this);

                this.secondaryDetails = existingSecondaryDetails;
                this.gridDataSecondaries = process(this.secondaryDetails.filter(f => !f.isDeleted), this.state);
            }
        }
    }

    onValueChanges(): void {
        this.itemBuilderForm.get('customFieldsNotRequired').valueChanges.subscribe(val => {
            if (val)
                this.sortItemsBeRetained(DataCrierion.CustomFields);

        });

        this.itemBuilderForm.get('secondariesNotRequired').valueChanges.subscribe(val => {
            if (val)
                this.sortItemsBeRetained(DataCrierion.Secondaries);

        });
    }

    formIncludedOnChange(event: MatSlideToggleChange) {

        if (event.checked)
            this.includeHRDocument = true;
        else
            this.includeHRDocument = false;
    }

    getAvailableHrForms() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.hrFormController + this.configs.getAvailableHrForms;
        const params: any = {
            "id": 0
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.itemHrDocumentsList = data.returnObject;
                        _.each(this.itemHrDocumentsList, function (item, i) {
                            item.formHeaderId = item.id
                        });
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

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}