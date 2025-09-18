import { Component, Inject, OnInit } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { ReferenceDataTypes, IReferenceData } from "../../../../../shared/models/reference-data.model";
import * as _ from 'underscore';
import { UntypedFormGroup, UntypedFormControl, Validators } from "@angular/forms";
import { finalize } from 'rxjs/operators';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { CustomValidators } from '../../../../../shared/services/validators/custom-validators';
import { LookupDetails } from '../../../../../shared/models/lookup-model-general';
import { GridComponent } from '@progress/kendo-angular-grid';
import { StorageUserDetailsHandlerService } from "../../../../../shared/services/global/storageuserdetailshandler";
import { adjustDateForTimeOffset } from "../../../../../shared/utilities/helpers/date-helper";
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from "@angular/material/dialog";
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import moment from 'moment';
import { StorageCompanyDetailsHandlerService } from "../../../../../shared/services/global/storagecompanydetailshandlerservice";

@Component({
    selector: 'line-item-create',
    templateUrl: './line-item-create.component.html',
    styleUrls: ["./line-item-create.component.scss"]
})

export class LineItemCreateComponent implements OnInit {
    public get dialogRef(): MatDialogRef<LineItemCreateComponent> {
        return this._dialogRef;
    }
    public set dialogRef(value: MatDialogRef<LineItemCreateComponent>) {
        this._dialogRef = value;
    }

    private formControlNames = ['supportCategoryId', 'registrationGroupId', 'itemNumber', 'itemDescription', 'bcReferenceNumber', 'unitId', 'weekTypeId', 'ratioId', 'priceListTypeId', 'isTtp', 'isAddTravel', 'isAddAccommodation', 'isCareManagement'];
    public pricingTypeList: any[];
    public unitList: LookupDetails[];
    public ratioList: LookupDetails[];
    public weekTypeList: any[]; // = [{ name: "Weekdays", value: "Weekdays" }, { name: "Weekday shift", value: "Weekday shift"}, { name: "Saturday", value: "Saturday" }, { name: "Sunday", value: "Sunday" }, { name: "Public Holiday", value: "Public Holiday" }];
    public supportCategories: LookupDetails[];
    public agreementPricingAddForm: UntypedFormGroup;
    public priceListHeaderId: number;
    isEditView: boolean = false;
    public registrationGroups: any;
    public registrationGroupsList: any;
    isActiveForFuture: boolean = true;
    priceListPriceHeaderModel: any[] = [];
    public editFormGroup: UntypedFormGroup;
    private editedRowIndex: number;
    columns: any[] = [];
    private initialLineItemLength = 0;
    private errorMessage: any[] = [];
    private languageFileObject: any;
    public title;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration,
        private blockUIService: UILoaderService, private notificationService: NotificationHandlerService,
        private router: Router, private formHandlerService: FormHandlerService, private companyDetails: StorageCompanyDetailsHandlerService,
        private storageUser: StorageUserDetailsHandlerService, private confirmationDialog: MatDialog,

        private _dialogRef: MatDialogRef<LineItemCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFileObject = this.configs.languageFileObject;
        this.isIntegrationAllowed = this.companyDetails.isKpmgBcAllowed();
    }

    ngOnInit(): void {
        this.title = (this.data.id > 0 ? this.languageFileObject.App.Dashboard.Settings.PriceList.EditTitle : this.languageFileObject.App.Dashboard.Settings.PriceList.CreateTitle);
        this.title = this.title.replace("NDIS", this.data.clientTypeName.replace(" Price List", ""));

        this.priceListHeaderId = this.data.id;

        this.getReferenceData();

        this.initializeFormControls();

        this.agreementPricingAddForm.controls["priceListTypeId"].valueChanges
            .subscribe(typeId => {

                this.createSubsequentFormControls(typeId);
            });

        this.agreementPricingAddForm.controls["supportCategoryId"].valueChanges
            .subscribe(supportCatId => {

                this.registrationGroups = this.registrationGroupsList.filter(x => x.supportCategoryId == supportCatId);
            });

        if (this.priceListHeaderId && this.priceListHeaderId > 0)
            this.loadLineItemDetails();

    }

    private initializeFormControls() {
        this.agreementPricingAddForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'priceListTypeId' || controlName === 'unitId' || controlName === 'ratioId') {
                this.agreementPricingAddForm.addControl(controlName, new UntypedFormControl('', [CustomValidators.invalidValueValidator]));
            } else if (controlName === 'bcReferenceNumber') {
                this.agreementPricingAddForm.addControl(controlName, new UntypedFormControl(null, [Validators.maxLength(20)]));
            } else
                this.agreementPricingAddForm.addControl(controlName, new UntypedFormControl('', Validators.required));
        }, this);

        this.bindInitialFormData();

        this.enableControlls(this.priceListHeaderId && this.priceListHeaderId > 0 ? false : true);

    }

    getReferenceData() {
        var referenceData = this.data.referenceData;
        if (referenceData && referenceData !== null) {

            this.pricingTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.PRICE_LIST_TYPES }) as IReferenceData[];
            this.unitList = _.where(referenceData, { typeId: ReferenceDataTypes.UNITS }) as IReferenceData[];
            this.ratioList = _.where(referenceData, { typeId: ReferenceDataTypes.RATIOS }) as IReferenceData[];
            var refSupportCategories = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUPPORT_CATEGORY }) as IReferenceData[], 'name');
            this.supportCategories = refSupportCategories;
            this.weekTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.WEEK_TYPE }) as IReferenceData[];
            this.weekTypeList.map(a => a.value = Number(a.value));
        }
        this.getAllReferences();
        this.getPriceListTypes();
        this.getRegistrationGroups();
    }

    bindInitialFormData() {
        this.agreementPricingAddForm.get('unitId').patchValue(0);
        this.agreementPricingAddForm.get('bcReferenceNumber').patchValue('');
        this.agreementPricingAddForm.get('priceListTypeId').patchValue(0);
        this.agreementPricingAddForm.get('supportCategoryId').patchValue('');
        this.agreementPricingAddForm.get('registrationGroupId').patchValue('');
        this.agreementPricingAddForm.get('ratioId').patchValue(0);
        this.agreementPricingAddForm.get('isTtp').patchValue('');
        this.agreementPricingAddForm.get('weekTypeId').patchValue('');
        this.agreementPricingAddForm.get('isAddTravel').patchValue(false);
        this.agreementPricingAddForm.get('isAddAccommodation').patchValue(false);
        this.agreementPricingAddForm.get('isCareManagement').patchValue(false);
    }

    createSubsequentFormControls(typeId: number) {

        if (typeId == 1) {
            this.columns = this.pricingTypeList.find(x => x.id == 1).priceListTypeDetails;
        }
        else if (typeId == 2) {
            this.columns = this.pricingTypeList.find(x => x.id == 2).priceListTypeDetails;
        }
        else {
            this.columns = [];
        }
    }

    loadLineItemDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.agreementPricingDetailsController;

        var params: any = { priceListHeaderId: this.priceListHeaderId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindSavedData(data.returnObject);
                            let registrationGroupId = this.agreementPricingAddForm.get('registrationGroupId').value;

                            let supportCatId = this.registrationGroupsList.find(x => x.id == registrationGroupId).supportCategoryId;

                            this.agreementPricingAddForm.get('supportCategoryId').patchValue(supportCatId);
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    getPriceListTypes() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.agreementPricingDetailsController + this.configs.getPriceListTypes;
        const params: any = {
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.pricingTypeList = data.returnObject;
                        let typeId = this.agreementPricingAddForm.get('priceListTypeId').value;
                        this.createSubsequentFormControls(typeId);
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

    getRegistrationGroups() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.registrationGroupController + this.configs.getRegistrationGroups;
        const params: any = {
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.registrationGroupsList = data.returnObject;
                        this.registrationGroups = this.registrationGroupsList;

                        let registrationGroupId = this.agreementPricingAddForm.get('registrationGroupId').value;
                        let supportCatId = this.registrationGroupsList.find(x => x.id == registrationGroupId).supportCategoryId;
                        this.agreementPricingAddForm.get('supportCategoryId').patchValue(supportCatId);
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

    bindSavedData(data: any) {

        this.agreementPricingAddForm.patchValue(data[0]);
        this.priceListHeaderId = data[0].id;
        this.isActiveForFuture = data[0].isActiveForFuture;

        this.priceListPriceHeaderModel.length = 0;
        let priceListPriceHeaders = data[0].priceListPriceHeaders;

        priceListPriceHeaders.forEach(element => {

            let priceListPriceHeader: any = {};
            priceListPriceHeader.id = element.id;
            priceListPriceHeader.fromDay = element.fromDay;
            priceListPriceHeader.isActive = element.isActive;
            priceListPriceHeader.createdByName = element.createdByName;
            priceListPriceHeader.priceListHeaderId = data[0].id;

            element.priceListPriceHeaderDetails.forEach(priceListPriceHeaderDetail => {
                priceListPriceHeader[priceListPriceHeaderDetail.priceListTypeDetail.code] = priceListPriceHeaderDetail.unitPrice;
            });
            this.priceListPriceHeaderModel.push(priceListPriceHeader);
        });
        this.initialLineItemLength = this.priceListPriceHeaderModel.length;
        this.isAddTravel = data[0].isAddTravel;
        this.isAddAccommodation = data[0].isAddAccommodation;
        this.addTravelGridData.length = 0;
        let addtravelData = data[0].hccTPriceListHeaderTravelDetailsHccTPriceListHeader;

        addtravelData.forEach(element => {

            let addTravel: any = {};
            addTravel.id = element.id;
            addTravel.effectiveDate = element.effectiveDate;
            addTravel.kmrate = element.kmrate;
            addTravel.isActiveForFuture = element.isActiveForFuture;
            addTravel.createdBy = element.createdBy;
            addTravel.hccTPriceListHeaderId = data[0].id;
            addTravel.hccTPriceListHeaderRefId = element.hccTPriceListHeaderRefId;
            this.addTravelGridData.push(addTravel);
        });
    }

    checkaddtravelformgroupvalid() {
        if (this.addTravelformGroup != undefined) {
            if (!this.addTravelformGroup.invalid) {
                return true;
            }
            else {
                this.addTravelformGroup.markAllAsTouched();
                return false;
            }
        }
        return true;
    }

    saveAgreementPricingDetails() {
        this.formHandlerService.formValidation(this.agreementPricingAddForm);

        if (!(this.priceListPriceHeaderModel?.length > 0) && this.agreementPricingAddForm.controls.priceListTypeId.value !== 3 && this.agreementPricingAddForm.controls.priceListTypeId.value !== 4) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.PriceListGridInvalid);
        } else if (!(this.addTravelGridData?.length > 0) && this.agreementPricingAddForm.controls.priceListTypeId.value !== 1 && this.agreementPricingAddForm.controls.priceListTypeId.value !== 2) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.TravelDetailsInvalid);
        }

        if (!this.agreementPricingAddForm.invalid) {
            if (this.checkaddtravelformgroupvalid()) {
                var saveObj = this.agreementPricingAddForm.getRawValue();
                this.blockUIService.startBlockUILoader();
                const url = this.configs.agreementPricingDetailsController;
                var dataToBeSaved = this.bindDataToBeSaved(saveObj);
                dataToBeSaved.jsonPriceListPriceHeaders = this.priceListPriceHeaderModel;
                dataToBeSaved.hccTPriceListHeaderTravelDetailsHccTPriceListHeader = this.addTravelGridData;
                _.each(dataToBeSaved.jsonPriceListPriceHeaders, function (obj) {
                    obj.effectivFromDate = adjustDateForTimeOffset(new Date(obj.effectivFromDate));
                });
                _.each(dataToBeSaved.hccTPriceListHeaderTravelDetailsHccTPriceListHeader, function (obj) {
                    obj.effectivFromDate = adjustDateForTimeOffset(new Date(obj.effectivFromDate));
                });
                this._dataService.add<any>(url, dataToBeSaved)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data != null) {
                            if (!data.isError) {
                                let returnDataList: any[] = [];
                                returnDataList.push(data.returnObject);
                                this.bindSavedData(returnDataList);
                                this.editView(false);
                                if (dataToBeSaved.id > 0) {
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
                                } else {
                                    this.notificationService.sucess(null);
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
            else {
                this.notificationService.error("Please fill all required data");
            }
        }

    }

    bindDataToBeSaved(saveData: any) {

        saveData.id = this.priceListHeaderId ? this.priceListHeaderId : 0
        return saveData;
    }

    editView(setEditView: boolean) {
        this.isEditView = setEditView;
        this.enableControlls(false);
    }

    enableControlls(isEnable: boolean) {

        isEnable ? this.agreementPricingAddForm.enable() : this.agreementPricingAddForm.disable();
        if (this.data.Id > 0)
            this.agreementPricingAddForm.get('isCareManagement').disable();
        if (this.isEditView && this.isActiveForFuture) {
            this.agreementPricingAddForm.get('itemDescription').enable();
            this.agreementPricingAddForm.get('bcReferenceNumber').enable();
        }
    }

    getMinDateForPriceLineItem(): Date {
        if (this.priceListHeaderId > 0 && this.initialLineItemLength > 0) {
            return moment().startOf('day').toDate();
        }
        else {
            return undefined;
        }
    }

    getMinDateForTravelPriceLineItem(): Date {
        if (this.addTravelGridData.length > 0) {
            return moment().startOf('day').toDate();
        }
        else {
            return undefined;
        }
    }

    navigateToPreviousStage() {
        if (this.isEditView) {
            this.editView(false);
        }
        else {
            this.router.navigate(['./dashboard/priceList/line-items']);
        }
    }

    public addHandler({ sender }) {

        this.closeEditor(sender);

        this.editFormGroup = new UntypedFormGroup({
            'fromDay': new UntypedFormControl('', Validators.required),
            'id': new UntypedFormControl(0),
            'priceListHeaderId': new UntypedFormControl(this.priceListHeaderId ? this.priceListHeaderId : 0),
            'isActive': new UntypedFormControl(true),
            'createdByName': new UntypedFormControl({ value: this.storageUser.getLoggedInDisplayName(), disabled: true })
        });
        this.columns.forEach(item => {
            this.editFormGroup.addControl(item.code, new UntypedFormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]));
        });
        sender.addRow(this.editFormGroup);
        this.agreementPricingAddForm.get('priceListTypeId').disable();
    }

    public editHandler({ sender, rowIndex, dataItem }) {

        this.closeEditor(sender);

        this.editFormGroup = new UntypedFormGroup({
            'fromDay': dataItem.id == 0 ? new UntypedFormControl(new Date(dataItem.fromDay), Validators.required) : new UntypedFormControl({ value: new Date(dataItem.fromDay), disabled: true }),
            'id': new UntypedFormControl(dataItem.id),
            'priceListHeaderId': new UntypedFormControl(dataItem.priceListHeaderId),
            'isActive': new UntypedFormControl(dataItem.isActive),
            'createdByName': new UntypedFormControl({ value: dataItem.createdByName, disabled: true })
        });

        this.columns.forEach(item => {
            this.editFormGroup.addControl(item.code, new UntypedFormControl(dataItem[item.code], [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]));
        });

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.editFormGroup);
        this.agreementPricingAddForm.get('priceListTypeId').disable();
    }

    public cancelHandler({ sender, rowIndex }) {
        this.closeEditor(sender, rowIndex);
        if (!this.isEditView)
            this.agreementPricingAddForm.get('priceListTypeId').enable();
    }

    public saveHandler({ sender, rowIndex, formGroup, isNew }) {
        if (this.editFormGroup?.invalid) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidPricingDetails);
        }
        const item = formGroup.getRawValue();
        if (isNew) {
            item.fromDay = adjustDateForTimeOffset(new Date(item.fromDay));
            this.priceListPriceHeaderModel.push(item);
        }
        else { this.priceListPriceHeaderModel[rowIndex] = item; }
        sender.closeRow(rowIndex);
        if (!this.isEditView)
            this.agreementPricingAddForm.get('priceListTypeId').enable();
    }

    public removeHandler({ dataItem }) {
        const index: number = this.priceListPriceHeaderModel.indexOf(dataItem);
        if (index !== -1) {
            this.priceListPriceHeaderModel.splice(index, 1);
            this.priceListPriceHeaderModel.forEach((item, i) => { item['RowIndex'] = i + 1; })
        }
    }

    private closeEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.editFormGroup = undefined;
    }

    // #region add travel

    public referenceValues: any[];
    isAddTravel: boolean = false;
    isAddAccommodation: boolean = false;
    isIntegrationAllowed: boolean = false;
    public addTravelGridData: any[] = [];
    public addTravelformGroup: UntypedFormGroup;
    private grid: GridComponent;
    private isNew: boolean;

    public createAddTravelFormGroup = (dataItem) =>
        new UntypedFormGroup({
            id: new UntypedFormControl(0),
            effectiveDate: new UntypedFormControl(dataItem.effectiveDate, Validators.required),
            createdBy: new UntypedFormControl({ value: dataItem.createdBy, disabled: true }),
            hccTPriceListHeaderRefId: new UntypedFormControl(dataItem.hccTPriceListHeaderRefId, Validators.required),
            kmrate: new UntypedFormControl(dataItem.kmrate, Validators.required),
            hccTPriceListHeaderId: new UntypedFormControl(dataItem.hccTPriceListHeaderId)
        });

    private closeTravelEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.addTravelformGroup = undefined;
    }

    public addTravelHandler({ sender }): void {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new UntypedFormGroup({
            'effectiveDate': new UntypedFormControl('', Validators.required),
            'id': new UntypedFormControl(0),
            'hccTPriceListHeaderRefId': new UntypedFormControl('', Validators.required),
            'kmrate': new UntypedFormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            'isActiveForFuture': new UntypedFormControl(false, Validators.required),
            'createdBy': new UntypedFormControl({ value: this.storageUser.getLoggedInDisplayName(), disabled: true }),
            'hccTPriceListHeaderId': new UntypedFormControl(this.priceListHeaderId ? this.priceListHeaderId : 0)
        });
        sender.addRow(this.addTravelformGroup);
        this.agreementPricingAddForm.get('isAddTravel').disable();
        this.agreementPricingAddForm.get('isAddAccommodation').disable();

    }

    public removeAddTravelHandler({ dataItem }) {
        const index: number = this.addTravelGridData.indexOf(dataItem);
        if (index !== -1) {
            this.addTravelGridData.splice(index, 1);
            this.addTravelGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
        }
        if (this.addTravelGridData.length == 0) {
            this.agreementPricingAddForm.get('isAddTravel').enable();
            this.agreementPricingAddForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }

    public saveAddTravelHandler({ sender, rowIndex, formGroup, isNew }) {
        if (this.addTravelformGroup?.invalid) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidTravelDetails);
        }
        const item = formGroup.getRawValue();
        item.effectiveDate = adjustDateForTimeOffset(new Date(item.effectiveDate));
        if (isNew) { this.addTravelGridData.push(item); }
        else { this.addTravelGridData[rowIndex] = item; }
        sender.closeRow(rowIndex);
    }

    public cancelAddTravelHandler({ sender, rowIndex }) {
        this.closeTravelEditor(sender, rowIndex);
        if (this.addTravelGridData.length == 0) {
            this.agreementPricingAddForm.get('isAddTravel').enable();
            this.agreementPricingAddForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }

    public editAddTravelHandler({ sender, rowIndex, dataItem }) {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new UntypedFormGroup({
            'effectiveDate': dataItem.id == 0 ? new UntypedFormControl(new Date(dataItem.effectiveDate), Validators.required) : new UntypedFormControl({ value: new Date(dataItem.effectiveDate), disabled: true }),
            'id': new UntypedFormControl(dataItem.id),
            'hccTPriceListHeaderRefId': new UntypedFormControl(dataItem.hccTPriceListHeaderRefId),
            'kmrate': new UntypedFormControl(dataItem.kmrate, Validators.pattern(/^\d+(\.\d{1,2})?$/)),
            'isActiveForFuture': new UntypedFormControl(dataItem.isActiveForFuture),
            'createdBy': new UntypedFormControl({ value: dataItem.createdBy, disabled: true }),
            'hccTPriceListHeaderId': new UntypedFormControl(dataItem.hccTPriceListHeaderId)
        });

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.addTravelformGroup);
        this.agreementPricingAddForm.get('isAddTravel').disable();
        this.agreementPricingAddForm.get('isAddAccommodation').disable();
    }

    onAddTravelValChange(value) {
        this.isAddTravel = value.checked;
        if (this.isAddTravel && this.isAddAccommodation) {
            this.isAddAccommodation = !value.checked;
            this.agreementPricingAddForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.agreementPricingAddForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    onAddAccommodatoinValChange(value) {
        this.isAddAccommodation = value.checked;
        if (this.isAddAccommodation && this.isAddTravel) {
            this.isAddTravel = !value.checked;
            this.agreementPricingAddForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.agreementPricingAddForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    public getAllReferences() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.agreementPricingDetailsController + this.configs.getAllReferences;
        const params: any = {
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.referenceValues = data.returnObject;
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

    public reference(id: number): any {
        return this.referenceValues.find((x) => x.hccTPriceListHeaderRefId === id);
    }

    retireTravelItem(id: number) {
        const index = this.addTravelGridData.findIndex(d => d.id == id);
        this.addTravelGridData[index].isActiveForFuture = true;
    }

    retireTravelItemConfirmation(id: number) {
        let modelObject = {
            message: "Are you sure you want this Travel Item to be retired?",
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.retireTravelItem(id);
            }
        });
    }

    showSelectedReferenceText() {
        let selected = this.referenceValues.find(val => val.hccTPriceListHeaderRefId === this.addTravelformGroup.get('hccTPriceListHeaderRefId').value);
        return selected ? selected.referenceValue : null;
    }
    // #endregion   
}