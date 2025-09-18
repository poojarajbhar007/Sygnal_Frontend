import { Component, Inject, OnInit } from "@angular/core";
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { LookupDetails } from "../../../../../shared/models/lookup-model-general";
import { IReferenceData, ReferenceDataTypes } from "../../../../../shared/models/reference-data.model";
import * as _ from 'underscore';
import { IcarePriceDetail } from "../icare-model/IcarePriceDetail";
import { StorageUserDetailsHandlerService } from "../../../../../shared/services/global/storageuserdetailshandler";
import { UILoaderService } from "../../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../shared/services/global/data.service";
import { finalize } from "rxjs/operators";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { Location } from '@angular/common';
import { adjustDateForTimeOffset, convertDateTimeToTimeString, convertTimeToDateObj } from "../../../../../shared/utilities/helpers/date-helper";
import moment from 'moment';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { StorageCompanyDetailsHandlerService } from "../../../../../shared/services/global/storagecompanydetailshandlerservice";

const icareUnits = [
    '1',
    '2'
];

const icareWeeklyTypes = [

    '4',
    '5',
    '6',
    '7',
    '11',
    '12'
];

@Component({
    selector: 'icare-manage',
    templateUrl: './icare-manage.component.html',
    styleUrls: ["./icare-manage.component.scss"]
})

export class IcareManageComponent implements OnInit {

    public icareForm: UntypedFormGroup;
    public id: number;
    public isView = true;
    public isIntegrationAllowed: boolean = false;
    public unitList: LookupDetails[];
    public weekTypeList: LookupDetails[];
    public codeList: LookupDetails[];
    public isICareCreateAllowed: boolean = true;
    private initialLineItemLength = 0;
    isActiveItem: boolean = true;
    private errorMessage: any[] = [];
    private languageFileObject: any;
    public title;

    constructor(private route: ActivatedRoute
        , private router: Router
        , private formBuilder: UntypedFormBuilder
        , private storageUser: StorageUserDetailsHandlerService
        , private blockUIService: UILoaderService
        , private configs: Configuration
        , private _dataService: DataService
        , private notificationService: NotificationHandlerService
        , private location: Location
        , private companyDetails: StorageCompanyDetailsHandlerService,
        public dialogRef: MatDialogRef<IcareManageComponent>,
        private permissionsService: NgxPermissionsService,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFileObject = this.configs.languageFileObject;
        this.isIntegrationAllowed = this.companyDetails.isKpmgBcAllowed()
    }

    ngOnInit(): void {
        this.title = this.data.id > 0 ? this.languageFileObject.default.App.Dashboard.PriceList.Icare.Title.Edit : this.languageFileObject.default.App.Dashboard.PriceList.Icare.Title.Create;
        this.title = this.title.replace("ICare", this.data.clientTypeName.replace(" Price List", ""));

        this.id = this.data.id;
        //create form
        this.createForm();
        if (this.id == 0) this.isView = false;
        //get ref data
        this.getReferenceData();
        //get aged care details by id
        this.loadData();
        this.isICareCreateAllowed = this.permissionsService.getPermission(PermissionList.ManageIcarePriceList) ? true : false;
    }

    loadData() {
        if (this.id) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.icareController + "GetById";
            var params: any = {
                id: this.id == null ? 0 : this.id
            };
            this._dataService.getAllByGet<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            //Bind grid data
                            if (!_.isEmpty(data.returnObject)) {
                                this.bindFormData(data.returnObject);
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
    }

    bindFormData(data: any) {
        this.icareForm.get('id').patchValue(data.id);
        this.icareForm.get('name').patchValue(data.name);
        this.icareForm.get('bcReferenceNumber').patchValue(data.bcReferenceNumber);
        this.icareForm.get('unitId').patchValue(data.unitId);
        this.icareForm.get('weekTypeId').patchValue(data.weekTypeId);
        this.icareForm.get('startTime').patchValue(convertTimeToDateObj(data.startTime));
        this.icareForm.get('endTime').patchValue(convertTimeToDateObj(data.endTime));
        this.icareForm.get('icarePriceDetail').patchValue(data.icarePriceDetail);
        this.priceListGridData = data.icarePriceDetail;
        this.icareForm.get('travelDetails').patchValue(data.travelDetails);
        this.icareForm.get('codeId').patchValue(data.codeId);
        this.icareForm.get('isCareManagement').patchValue(data.isCareManagement);
        this.addTravelGridData = data.travelDetails;
        this.initialLineItemLength = this.priceListGridData.length;
        this.isActiveItem = data.isActive;
        if (this.id > 0) {
            this.icareForm.disable();
        }
        this.onEditTravelValChange(data.isAddTravel);
        this.onEditAccommodationValChange(data.isAddAccommodation);
    }

    onEditTravelValChange(value) {
        this.icareForm.get('isAddTravel').patchValue(value);
        this.isAddTravel = value;
    }

    onEditAccommodationValChange(value) {
        this.icareForm.get('isAddAccommodation').patchValue(value);
        this.isAddAccommodation = value;
    }

    getReferenceData() {
        var referenceData = this.data.referenceData;
        if (referenceData && referenceData !== null) {
            let allunits: any[];
            let allweeklyTypes: any[];
            allunits = _.where(referenceData, { typeId: ReferenceDataTypes.UNITS }) as IReferenceData[];
            allweeklyTypes = _.where(referenceData, { typeId: ReferenceDataTypes.WEEK_TYPE }) as IReferenceData[];
            this.weekTypeList = allweeklyTypes;
            this.unitList = allunits.filter(x => icareUnits.includes(x.value));
            this.codeList = _.where(referenceData, { typeId: ReferenceDataTypes.CODE }) as IReferenceData[];
        }
        this.getAllReferences();
    }

    createForm() {
        this.icareForm = new UntypedFormGroup({
            id: new UntypedFormControl(this.id),
            name: new UntypedFormControl('', Validators.required),
            bcReferenceNumber: new UntypedFormControl(null, [Validators.maxLength(20)]),
            unitId: new UntypedFormControl('', Validators.required),
            weekTypeId: new UntypedFormControl('', Validators.required),
            startTime: new UntypedFormControl('', Validators.required),
            endTime: new UntypedFormControl('', Validators.required),
            icarePriceDetail: this.formBuilder.array([]),
            isAddTravel: new UntypedFormControl(false, Validators.required),
            isAddAccommodation: new UntypedFormControl(false, Validators.required),
            travelDetails: this.formBuilder.array([]),
            codeId: new UntypedFormControl('', Validators.required),
            isCareManagement: new UntypedFormControl(false, Validators.required)
        })
    }

    icarePriceDeatailsArray(): UntypedFormArray {
        return this.icareForm.get('icarePriceDetail') as UntypedFormArray
    }

    removePriceDeatails(index: number): void { this.icarePriceDeatailsArray().removeAt(index); }

    icareTravelDetailsArray(): UntypedFormArray {
        return this.icareForm.get('travelDetails') as UntypedFormArray
    }

    //save aged care details
    save() {
        if (!(this.priceListGridData?.length > 0)) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.PriceListGridInvalid);
        }
        if (this.icareForm.valid) {
            this.blockUIService.startBlockUILoader();
            const model = this.icareForm.getRawValue();
            let saveObj = this.dataTobeSave(model);
            saveObj.icarePriceDetail = this.priceListGridData;
            saveObj.travelDetails = this.addTravelGridData;
            _.each(saveObj.icarePriceDetail, function (obj) {
                obj.effectivFromDate = adjustDateForTimeOffset(new Date(obj.effectivFromDate));
            });
            _.each(saveObj.travelDetails, function (obj) {
                obj.effectivFromDate = adjustDateForTimeOffset(new Date(obj.effectivFromDate));
            });
            const url = this.configs.icareController + "Save";
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            if (model.id > 0) {
                                this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
                            } else {
                                this.notificationService.sucess();
                            }
                            this.id = data.returnObject;
                            this.changeToViewMode(true);
                            this.loadData();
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
        else {
            this.icareForm.markAllAsTouched();
            this.priceListForm.markAllAsTouched();
            this.addTravelformGroup.markAllAsTouched();
        }
    }

    navigate(id: any) {
        const urllist = this.router.url.split(';');
        const url = this.router.createUrlTree([urllist[0], { id: Number(id) }]).toString();
        this.location.go(url.toString());
    }

    dataTobeSave(model: any) {
        var obj = model;
        obj['startTime'] = convertDateTimeToTimeString(model.startTime);
        obj['endTime'] = convertDateTimeToTimeString(model.endTime);
        return obj;
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/priceList/icare']);
    }

    changeToViewMode(isView: boolean) {
        // show edit button
        this.isView = isView;
        this.icareForm.disable();
        this.icareForm.get('name').enable();
        this.icareForm.get('bcReferenceNumber').enable();
        this.icareForm.get('isCareManagement').disable();
    }

    cancel() {
        this.isView = true;
        this.loadData();

    }

    removefromPricelist() {
        this.priceListGridData.forEach((item, index) => {
            if (item.id === 0) this.priceListGridData.splice(index, 1);
        });
    }

    //#region price list grid

    public priceListForm: UntypedFormGroup;
    public priceListGridData: any[] = [];
    public priceListGridDataNewRecords: any[] = [];
    private editedRowIndex_pricelist: number;

    public createPriceListFormGroup(dataItem: any, mode: any) {
        this.priceListForm = new UntypedFormGroup({
            id: mode == 'add' ? new UntypedFormControl(0) : new UntypedFormControl(dataItem.id),
            hccTPriceListHeaderICareId: mode == 'add' ? new UntypedFormControl(0) : new UntypedFormControl(dataItem.hccTPriceListHeaderICareId),
            unitAmount: mode == 'add' ? new UntypedFormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]) : new UntypedFormControl(dataItem.unitAmount, [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            effectivFromDate: mode == 'add' ? new UntypedFormControl('', Validators.required) : dataItem.id == 0 ? new UntypedFormControl(dataItem.effectivFromDate, Validators.required) : new UntypedFormControl({ value: new Date(dataItem.effectivFromDate), disabled: true }),
            createdByName: new UntypedFormControl({ value: dataItem.createdByName, disabled: true })
        });

    }

    public editHandlerPriceList({ sender, rowIndex, dataItem }) {
        this.closeEditor_pricelist(sender);
        this.createPriceListFormGroup(dataItem, 'edit');
        this.editedRowIndex_pricelist = rowIndex;
        sender.editRow(rowIndex, this.priceListForm);
    }

    private closeEditor_pricelist(grid, rowIndex = this.editedRowIndex_pricelist) {
        grid.closeRow(rowIndex);
        this.editedRowIndex_pricelist = undefined;
        this.icarePriceDeatailsArray().removeAt(rowIndex);
        this.priceListForm = undefined;
    }

    public addHandlerPriceList({ sender }) {
        this.closeEditor_pricelist(sender);
        let newObj = new IcarePriceDetail();
        newObj.id = 0;
        newObj.createdByName = this.storageUser.getLoggedInDisplayName();
        this.createPriceListFormGroup(newObj, 'add');
        sender.addRow(this.priceListForm);
    }

    public cancelHandlerPriceList({ sender, rowIndex }) {
        this.closeEditor_pricelist(sender, rowIndex);
    }

    public saveHandlerPriceList({ sender, rowIndex, formGroup, isNew }) {
        if (this.priceListForm?.invalid) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidPricingDetails);
        }
        const item = formGroup.getRawValue();
        if (isNew) {
            this.priceListGridData.push(item);
        }
        else {
            this.priceListGridData[rowIndex] = item;
        }
        this.icarePriceDeatailsArray().push(this.priceListForm);
        sender.closeRow(rowIndex);
    }

    public removeHandlerPriceList({ dataItem }) {
        const index: number = this.priceListGridData.indexOf(dataItem);
        let indexArray = this.icarePriceDeatailsArray().controls.findIndex( // Find item from controls.
            (x) => x.value == dataItem
        );
        if (index !== -1) {
            this.priceListGridData.splice(index, 1);
            this.priceListGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
            this.icarePriceDeatailsArray().removeAt(indexArray);
        }
        if (this.priceListGridData.length == 0) {
            this.priceListForm.reset;
        }
    }

    getMinDateForPriceLineItem(): Date {
        if (this.id > 0 && this.initialLineItemLength > 0) {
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

    //#endregion

    // #region add travel

    public referenceValues: any[];
    isAddTravel: boolean = false;
    isAddAccommodation: boolean = false;
    public addTravelGridData: any[] = [];
    public addTravelformGroup: UntypedFormGroup;
    private editedRowIndex: number;

    private closeTravelEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.icareTravelDetailsArray().removeAt(rowIndex);
        this.editedRowIndex = undefined;
        this.addTravelformGroup = undefined;
    }

    public addTravelHandler({ sender }): void {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new UntypedFormGroup({
            'effectiveDate': new UntypedFormControl('', Validators.required),
            'id': new UntypedFormControl(0),
            'hccTPriceListHeaderICareRefId': new UntypedFormControl('', Validators.required),
            'kmrate': new UntypedFormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            'createdByName': new UntypedFormControl({ value: this.storageUser.getLoggedInDisplayName(), disabled: true }),
            'hccTPriceListHeaderICareId': new UntypedFormControl(this.id ? this.id : 0)
        });
        sender.addRow(this.addTravelformGroup);

        this.icareForm.get('isAddTravel').disable();
        this.icareForm.get('isAddAccommodation').disable();
    }

    public removeAddTravelHandler({ dataItem }) {
        const index: number = this.addTravelGridData.indexOf(dataItem);
        let indexArray = this.icareTravelDetailsArray().controls.findIndex( // Find item from controls.
            (x) => x.value == dataItem
        );
        if (index !== -1) {
            this.addTravelGridData.splice(index, 1);
            this.addTravelGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
            this.icareTravelDetailsArray().removeAt(indexArray);
        }
        if (this.addTravelGridData.length == 0) {
            this.icareForm.get('isAddTravel').enable();
            this.icareForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }

    public saveAddTravelHandler({ sender, rowIndex, formGroup, isNew }) {
        if (this.addTravelformGroup?.invalid) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidTravelDetails);
        }
        const item = formGroup.getRawValue();
        item.effectiveDate = adjustDateForTimeOffset(new Date(item.effectiveDate));
        if (isNew) {
            this.addTravelGridData.push(item);
        }
        else {
            this.addTravelGridData[rowIndex] = item;
        }
        sender.closeRow(rowIndex);
    }

    public cancelAddTravelHandler({ sender, rowIndex }) {
        this.closeTravelEditor(sender, rowIndex);
        if (this.addTravelGridData.length == 0) {
            this.icareForm.get('isAddTravel').enable();
            this.icareForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }

    public editAddTravelHandler({ sender, rowIndex, dataItem }) {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new UntypedFormGroup({
            'effectiveDate': dataItem.id == 0 ? new UntypedFormControl(new Date(dataItem.effectiveDate), Validators.required) : new UntypedFormControl({ value: new Date(dataItem.effectiveDate), disabled: true }),
            'id': new UntypedFormControl(dataItem.id),
            'hccTPriceListHeaderICareRefId': new UntypedFormControl(dataItem.hccTPriceListHeaderICareRefId),
            'kmrate': new UntypedFormControl(dataItem.kmrate, Validators.pattern(/^\d+(\.\d{1,2})?$/)),
            'createdByName': new UntypedFormControl({ value: dataItem.createdByName, disabled: true }),
            'hccTPriceListHeaderICareId': new UntypedFormControl(dataItem.hccTPriceListHeaderICareId)
        });


        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.addTravelformGroup);
        this.icareForm.get('isAddTravel').disable();
        this.icareForm.get('isAddAccommodation').disable();
    }

    onAddTravelValChange(value) {
        this.isAddTravel = value.checked;
        if (this.isAddTravel && this.isAddAccommodation) {
            this.isAddAccommodation = !value.checked;
            this.icareForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.icareForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    onAddAccommodationValChange(value) {
        this.isAddAccommodation = value.checked;
        if (this.isAddAccommodation && this.isAddTravel) {
            this.isAddTravel = !value.checked;
            this.icareForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.icareForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    public getAllReferences() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.icareController + this.configs.getAllReferences;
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
        return this.referenceValues.find((x) => x.hccTPriceListHeaderICareRefId === id);
    }

    showSelectedReferenceText() {
        let selected = this.referenceValues.find(val => val.hccTPriceListHeaderICareRefId === this.addTravelformGroup.get('hccTPriceListHeaderICareRefId').value);
        return selected ? selected.referenceValue : null;
    }
    // #endregion

}