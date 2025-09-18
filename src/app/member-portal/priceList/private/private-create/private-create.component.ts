import { Component, OnInit, Inject, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { LookupDetails } from "../../../../../shared/models/lookup-model-general";
import { IReferenceData, ReferenceDataTypes } from "../../../../../shared/models/reference-data.model";
import * as _ from 'underscore';
import { PrivatePriceDetail } from "../private-model/PrivatePriceDetail";
import { StorageUserDetailsHandlerService } from "../../../../../shared/services/global/storageuserdetailshandler";
import { UILoaderService } from "../../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../shared/services/global/data.service";
import { finalize, map, switchMap } from "rxjs/operators";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { Location } from '@angular/common';
import { adjustDateForTimeOffset, convertDateTimeToTimeString, convertTimeToDateObj } from "../../../../../shared/utilities/helpers/date-helper";
import { MultiSelectComponent } from "@progress/kendo-angular-dropdowns";
import moment from 'moment';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { from as rxFrom } from 'rxjs'
import { StorageCompanyDetailsHandlerService } from "../../../../../shared/services/global/storagecompanydetailshandlerservice";

const privateUnits = [
    '1',
    '2'
];

@Component({
    selector: 'app-private-create',
    templateUrl: './private-create.component.html',
    styleUrls: ['./private-create.component.scss']
})

export class PrivateCreateComponent implements OnInit {

    public privateForm: FormGroup;
    public id: number;
    public isView = true;
    public unitList: LookupDetails[];
    public weekTypeList: LookupDetails[];
    public filteredSubsidiaryList: any;
    public allSubsidiaryList: any;
    public isPrivateCreateAllowed: boolean = true;
    public isSubsidiaryAllSelected = false;
    public isActiveItem: boolean = true;
    private languageFileObject: any;
    private initialLineItemLength = 0;
    private errorMessage: any[] = [];
    public isIntegrationAllowed: boolean = false;
    public title;

    @ViewChild('multiselectSubsidiary') public multiselectSubsidary: MultiSelectComponent;

    constructor(private route: ActivatedRoute, private router: Router, private formBuilder: FormBuilder,
        private storageUser: StorageUserDetailsHandlerService, private blockUIService: UILoaderService,
        private configs: Configuration, private _dataService: DataService,
        private notificationService: NotificationHandlerService, private location: Location,
        public dialogRef: MatDialogRef<PrivatePriceDetail>, private permissionsService: NgxPermissionsService,
        private companyDetails: StorageCompanyDetailsHandlerService, @Inject(MAT_DIALOG_DATA) public data: any) {
            this.languageFileObject = this.configs.languageFileObject;
            this.isIntegrationAllowed =  this.companyDetails.isKpmgBcAllowed();
    }

    ngOnInit(): void {
        this.title = (this.data.id > 0 ? this.languageFileObject.App.Dashboard.PriceList.Private.Title.Edit : this.languageFileObject.App.Dashboard.PriceList.Private.Title.Create);
        this.title = this.title.replace("Other",this.data.clientTypeName.replace(" Price List",""));
        this.id = this.data.id;
        //create form
        this.createForm();
        if (this.id == 0) this.isView = false;
        //get ref data
        this.getReferenceData();
        //get aged care details by id
        this.loadData();

        this.isPrivateCreateAllowed = this.permissionsService.getPermission(PermissionList.ManagePrivatePriceList) ? true : false;
    }

    ngAfterViewInit() {
        this.handleTextFilter();
    }

    loadData() {
        if (this.id) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.privateController + "GetById";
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
        const assignedSubs = this.filteredSubsidiaryList.filter(s => data.assignedSubsidiaries.includes(+s.value));

        this.privateForm.get('id').patchValue(data.id);
        this.privateForm.get('name').patchValue(data.name);
        this.privateForm.get('unitId').patchValue(data.unitId);
        this.privateForm.get('bcReferenceNumber').patchValue(data.bcReferenceNumber);
        this.privateForm.get('weekTypeId').patchValue(data.weekTypeId);
        this.privateForm.get('startTime').patchValue(convertTimeToDateObj(data.startTime));
        this.privateForm.get('endTime').patchValue(convertTimeToDateObj(data.endTime));
        this.privateForm.get('isGlobalPricing').patchValue(data.isGlobalPricing);
        this.privateForm.get('assignedSubsidiaries').patchValue(assignedSubs);
        this.globalPricingCheck(data.isGlobalPricing);
        this.privateForm.get('privatePriceDetail').patchValue(data.privatePriceDetail);
        this.priceListGridData = data.privatePriceDetail;
        this.privateForm.get('isAddTravel').patchValue(data.isAddTravel);
        this.privateForm.get('isAddAccommodation').patchValue(data.isAddAccommodation);
        this.privateForm.get('travelDetails').patchValue(data.travelDetails);
        this.privateForm.get('isCareManagement').patchValue(data.isCareManagement);
        this.addTravelGridData = data.travelDetails;
        this.initialLineItemLength = this.priceListGridData.length;
        this.isActiveItem = data.isActive;
        if (this.id > 0) {
            this.privateForm.disable();
        }
        this.onEditTravelValChange(data.isAddTravel);
        this.onEditAccommodationValChange(data.isAddAccommodation)
    }

    onEditTravelValChange(value) {
        this.privateForm.get('isAddTravel').patchValue(value);
        this.isAddTravel = value;
    }

    onEditAccommodationValChange(value) {
        this.privateForm.get('isAddAccommodation').patchValue(value);
        this.isAddAccommodation = value;
    }

    getReferenceData() {
        var referenceData = this.data.referenceData;
        if (referenceData && referenceData !== null) {
            this.allSubsidiaryList = this.filteredSubsidiaryList = _.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[];
            let allunits: any[];
            allunits = _.where(referenceData, { typeId: ReferenceDataTypes.UNITS }) as IReferenceData[];
            this.weekTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.WEEK_TYPE }) as IReferenceData[];
            this.unitList = allunits.filter(x => privateUnits.includes(x.value));
        }
        this.getAllReferences();
    }

    createForm() {
        this.privateForm = new FormGroup({
            id: new FormControl(this.id),
            name: new FormControl('', Validators.required),
            unitId: new FormControl('', Validators.required),
            bcReferenceNumber : new FormControl(null,[Validators.maxLength(20)]),
            weekTypeId: new FormControl('', Validators.required),
            startTime: new FormControl('', Validators.required),
            endTime: new FormControl('', Validators.required),
            isGlobalPricing: new FormControl(false, Validators.required),
            assignedSubsidiaries: new FormControl('', Validators.required),
            privatePriceDetail: this.formBuilder.array([]),
            isAddTravel: new FormControl(false, Validators.required),
            isAddAccommodation: new FormControl(false, Validators.required),
            travelDetails: this.formBuilder.array([]),
            isCareManagement: new FormControl(false, Validators.required),
        })
    }

    get privatePriceDeatailsArray(): FormArray {
        return this.privateForm.get('privatePriceDetail') as FormArray
    }

    removePriceDeatails(index: number): void { this.privatePriceDeatailsArray.removeAt(index); }

    get privateTravelDetailsArray(): FormArray {
        return this.privateForm.get('travelDetails') as FormArray
    }

    //save aged care details
    save() {
        if(!(this.priceListGridData?.length > 0)) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.PriceListGridInvalid);
        }
        if (this.privateForm.valid) {
            this.blockUIService.startBlockUILoader();
            const model = this.privateForm.getRawValue();
            let saveObj = this.dataTobeSave(model);
            saveObj.privatePriceDetail = this.priceListGridData;
            saveObj.travelDetails = this.addTravelGridData;
            _.each(saveObj.privatePriceDetail, function (obj) {
                obj.effectiveFromDate = adjustDateForTimeOffset(new Date(obj.effectiveFromDate));
            });
            _.each(saveObj.travelDetails, function (obj) {
                obj.effectiveFromDate = adjustDateForTimeOffset(new Date(obj.effectiveFromDate));
            });
            const url = this.configs.privateController + "Save";
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            if(model.id > 0){
                                this.notificationService.sucess({customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                            }else{
                                this.notificationService.sucess(null);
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
            this.privateForm.markAllAsTouched();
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
        obj['assignedSubsidiaries'] = this.privateForm.get('assignedSubsidiaries').value.map(({ value }) => +value);
        return obj;
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/priceList/aged-care']);
    }

    changeToViewMode(isView: boolean) {
        // show edit button
        this.isView = isView;
        // disable form controls
        // remove newly added aged care price list details
        this.privateForm.disable();
        this.privateForm.get('name').enable();
        this.privateForm.get('bcReferenceNumber').enable();
        this.privateForm.get('isGlobalPricing').enable();
        this.globalPricingCheck(this.privateForm.get('isGlobalPricing').value);
        this.privateForm.get('isCareManagement').disable();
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

    public isSubsidaryItemSelected(itemValue: string): boolean {
        return this.privateForm.get('assignedSubsidiaries').value?.some(item => item.value === itemValue);
    }

    checked(subsidiaries: any[], subsidiary: any) {
        return subsidiaries.some(s => s.name == subsidiary.name);
    }

    subsidiaryValueChange(event: any): void {
        this.isSubsidiaryAllSelected = event.length === this.filteredSubsidiaryList.length;
    }

    public toggleSubsidiarySelection(event): void {
        this.toggleAllSubsidiarySelection(event.target.checked, true);
    }

    private toggleAllSubsidiarySelection(state: boolean, force = false): void {
        this.isSubsidiaryAllSelected = state;
        if (state) {
            this.privateForm.get('assignedSubsidiaries').setValue(this.filteredSubsidiaryList);
        }
        else if (force) {
            this.privateForm.get('assignedSubsidiaries').setValue(null);
        }
    }

    public onIsGlobalPricingChange(value) {
        this.globalPricingCheck(value.checked);
    }

    private globalPricingCheck(state: boolean) {
        if (state) {
            this.privateForm.get('assignedSubsidiaries').disable();
            this.toggleAllSubsidiarySelection(true);
        }
        else if (!this.isView) {
            this.privateForm.get('assignedSubsidiaries').enable();
        }
    }

    //#region price list grid

    public priceListForm: FormGroup;
    public priceListGridData: any[] = [];
    private editedRowIndex_pricelist: number;

    public createPriceListFormGroup(dataItem: any, mode: any) {
        this.priceListForm = new FormGroup({
            id: mode == 'add' ? new FormControl(0) : new FormControl(dataItem.id),
            hccTPriceListHeaderPrivateId: mode == 'add' ? new FormControl(0) : new FormControl(dataItem.hccTPriceListHeaderPrivateId),
            unitAmount: mode == 'add' ? new FormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]) : new FormControl(dataItem.unitAmount, [Validators.required,Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            effectiveFromDate: mode == 'add' ? new FormControl('', Validators.required) : dataItem.id == 0 ? new FormControl(dataItem.effectiveFromDate, Validators.required) : new FormControl({ value: new Date(dataItem.effectiveFromDate), disabled: true }),
            createdByName: new FormControl({ value: dataItem.createdByName, disabled: true })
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
        this.privatePriceDeatailsArray.removeAt(rowIndex);
        this.priceListForm = undefined;
    }

    public addHandlerPriceList({ sender }) {
        this.closeEditor_pricelist(sender);
        let newObj = new PrivatePriceDetail();
        newObj.id = 0;
        newObj.createdByName = this.storageUser.getLoggedInDisplayName();
        this.createPriceListFormGroup(newObj, 'add');
        sender.addRow(this.priceListForm);
    }

    public cancelHandlerPriceList({ sender, rowIndex }) {
        this.closeEditor_pricelist(sender, rowIndex);
    }

    public saveHandlerPriceList({ sender, rowIndex, formGroup, isNew }) {
        if(this.priceListForm?.invalid) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidPricingDetails);
        }
        const item = formGroup.getRawValue();
        if (isNew) {
            this.priceListGridData.push(item);
        }
        else {
            this.priceListGridData[rowIndex] = item;
        }
        this.privatePriceDeatailsArray.push(this.priceListForm);
        sender.closeRow(rowIndex);
    }

    public removeHandlerPriceList({ dataItem }) {
        const index: number = this.priceListGridData.indexOf(dataItem);
        let indexArray = this.privatePriceDeatailsArray.controls.findIndex( // Find item from controls.
            (x) => x.value == dataItem
        );
        if (index !== -1) {
            this.priceListGridData.splice(index, 1);
            this.priceListGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
            this.privatePriceDeatailsArray.removeAt(indexArray);
        }
        if (this.priceListGridData.length == 0) {
            this.priceListForm.reset;
        }
    }

    getMinDateForPriceLineItem(): Date {
        if (this.id > 0 && this.initialLineItemLength > 0){
            return moment().startOf('day').toDate();
        }
        else{
            return undefined;
        }
    }

    getMinDateForTravelPriceLineItem(): Date {
        if (this.addTravelGridData.length > 0){
            return moment().startOf('day').toDate();
        }
        else{
            return undefined;
        }
    }

    //#endregion

    // #region add travel

    public referenceValues: any[];
    isAddTravel: boolean = false;
    isAddAccommodation: boolean = false;
    public addTravelGridData: any[] = [];
    public addTravelformGroup: FormGroup;
    private editedRowIndex: number;

    private closeTravelEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.privateTravelDetailsArray.removeAt(rowIndex);
        this.editedRowIndex = undefined;
        this.addTravelformGroup = undefined;
    }

    public addTravelHandler({ sender }): void {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new FormGroup({
            'effectiveDate': new FormControl('', Validators.required),
            'id': new FormControl(0),
            'hccTPriceListHeaderPrivateRefId': new FormControl('', Validators.required),
            'kmrate': new FormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            'createdByName': new FormControl({ value: this.storageUser.getLoggedInDisplayName(), disabled: true }),
            'hccTPriceListHeaderPrivateId': new FormControl(this.id ? this.id : 0)
        });
        sender.addRow(this.addTravelformGroup);

        this.privateForm.get('isAddTravel').disable();
        this.privateForm.get('isAddAccommodation').disable();
    }

    public removeAddTravelHandler({ dataItem }) {
        const index: number = this.addTravelGridData.indexOf(dataItem);
        let indexArray = this.privateTravelDetailsArray.controls.findIndex( // Find item from controls.
            (x) => x.value == dataItem
        );
        if (index !== -1) {
            this.addTravelGridData.splice(index, 1);
            this.addTravelGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
            this.privateTravelDetailsArray.removeAt(indexArray);
        }
        if (this.addTravelGridData.length == 0) {
            this.privateForm.get('isAddTravel').enable();
             this.privateForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }
    
    public saveAddTravelHandler({ sender, rowIndex, formGroup, isNew }) {
        if(this.addTravelformGroup?.invalid) {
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
        this.privateTravelDetailsArray.push(this.addTravelformGroup);
        sender.closeRow(rowIndex);
    }

    public cancelAddTravelHandler({ sender, rowIndex }) {
        this.closeTravelEditor(sender, rowIndex);
        if (this.addTravelGridData.length == 0) {
            this.privateForm.get('isAddTravel').enable();
            this.privateForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }

    public editAddTravelHandler({ sender, rowIndex, dataItem }) {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new FormGroup({
            'effectiveDate': dataItem.id == 0 ? new FormControl(new Date(dataItem.effectiveDate), Validators.required) : new FormControl({ value: new Date(dataItem.effectiveDate), disabled: true }),
            'id': new FormControl(dataItem.id),
            'hccTPriceListHeaderPrivateRefId': new FormControl(dataItem.hccTPriceListHeaderPrivateRefId),
            'kmrate': new FormControl(dataItem.kmrate, Validators.pattern(/^\d+(\.\d{1,2})?$/)),
            'createdByName': new FormControl({ value: dataItem.createdByName, disabled: true }),
            'hccTPriceListHeaderPrivateId': new FormControl(dataItem.hccTPriceListHeaderPrivateId)
        });


        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.addTravelformGroup);
        this.privateForm.get('isAddTravel').disable();
        this.privateForm.get('isAddAccommodation').disable();
    }

    onAddTravelValChange(value) {
        this.isAddTravel = value.checked;
            if (this.isAddTravel && this.isAddAccommodation) {
            this.isAddAccommodation = !value.checked;
            this.privateForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.privateForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

        onAddAccommodationValChange(value) {
        this.isAddAccommodation = value.checked;
        if (this.isAddAccommodation && this.isAddTravel) {
            this.isAddTravel = !value.checked;
            this.privateForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.privateForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    public getAllReferences() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.privateController + this.configs.getAllReferences;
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
        return this.referenceValues.find((x) => x.hccTPriceListHeaderPrivateRefId === id);
    }

    showSelectedReferenceText() {
        let selected = this.referenceValues.find(val => val.hccTPriceListHeaderPrivateRefId === this.addTravelformGroup.get('hccTPriceListHeaderPrivateRefId').value);
        return selected ? selected.referenceValue : null;
    }

    handleTextFilter(){
        const subsidiaryContains = value => s => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.multiselectSubsidary.filterChange.asObservable().pipe(
            switchMap(value => rxFrom([this.allSubsidiaryList]).pipe(
                map((data) => data.filter(subsidiaryContains(value)))
            ))
        )
            .subscribe(x => {
                this.filteredSubsidiaryList = x;
        });
    }
    // #endregion
}
