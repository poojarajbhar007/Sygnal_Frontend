import { Component, Inject, OnInit, ViewChild } from "@angular/core";
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { LookupDetails } from "../../../../../shared/models/lookup-model-general";
import { IReferenceData, ReferenceDataTypes } from "../../../../../shared/models/reference-data.model";
import * as _ from 'underscore';
import { AgedCarePriceDetail } from "../aged-care-model/AgedCarePriceDetail";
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
import { StorageCompanyDetailsHandlerService } from "../../../../../shared/services/global/storagecompanydetailshandlerservice";
import { from as rxFrom } from 'rxjs'
import { ThemeService } from "@progress/kendo-angular-charts";

const agedCareUnits = [
    '1',
    '2'
];

@Component({
    selector: 'age-care-create',
    templateUrl: './age-care-create.component.html',
    styleUrls: ["./age-care-create.component.scss"]
})

export class AgedCareCreateComponent implements OnInit {
    public agedCareForm: UntypedFormGroup;
    public id: number;
    public isView = true;
    public unitList: LookupDetails[];
    public weekTypeList: LookupDetails[];
    public serviceTypeList: any[];
    public filteredServiceTypeList: any[];
    public categoryTypeList: LookupDetails[];
    public filteredSubsidiaryList: any;
    public allSubsidiaryList: any;
    public isAgeCareCreateAllowed: boolean = true;
    public isIntegrationAllowed: boolean = false;
    public isSubsidiaryAllSelected = false;
    public isActiveItem: boolean = true;
    private languageFileObject: any;
    private initialLineItemLength = 0;
    private errorMessage: any[] = [];
    public title;

    @ViewChild('multiselectSubsidiary') public multiselectSubsidary: MultiSelectComponent;

    constructor(private route: ActivatedRoute, private router: Router, private formBuilder: UntypedFormBuilder,
        private storageUser: StorageUserDetailsHandlerService, private blockUIService: UILoaderService,
        private configs: Configuration, private _dataService: DataService,
        private notificationService: NotificationHandlerService, private location: Location,
        public dialogRef: MatDialogRef<AgedCareCreateComponent>, private permissionsService: NgxPermissionsService,
        private companyDetails: StorageCompanyDetailsHandlerService,@Inject(MAT_DIALOG_DATA) public data: any) {
            this.languageFileObject = this.configs.languageFileObject;
            this.isIntegrationAllowed =  this.companyDetails.isKpmgBcAllowed();
    }

    ngOnInit(): void {
        this.title = (this.data.id > 0 ? this.languageFileObject.App.Dashboard.PriceList.AgedCare.Title.Edit : this.languageFileObject.App.Dashboard.PriceList.AgedCare.Title.Create);
        this.title = this.title.replace("Aged Care",this.data.clientTypeName.replace(" Price List",""));
        this.id = this.data.id;
        //create form
        this.createForm();
        if (this.id == 0) this.isView = false;
        //get ref data
        this.getReferenceData();
        //get aged care details by id
        this.loadData();
    }

    ngAfterViewInit() {
        this.handleTextFilter();
    }

    loadData() {
        if (this.id) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.agedCareController + "GetById";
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

        this.agedCareForm.get('id').patchValue(data.id);
        this.agedCareForm.get('name').patchValue(data.name);
        this.agedCareForm.get('bcReferenceNumber').patchValue(data.bcReferenceNumber);
        this.agedCareForm.get('unitId').patchValue(data.unitId);
        this.agedCareForm.get('itemNo').patchValue(data.itemNo);
        this.agedCareForm.get('serviceTypeId').patchValue(data.serviceTypeId);
        this.agedCareForm.get('categoryTypeId').patchValue(data.categoryId);
        this.agedCareForm.get('weekTypeId').patchValue(data.weekTypeId);
        this.agedCareForm.get('startTime').patchValue(convertTimeToDateObj(data.startTime));
        this.agedCareForm.get('endTime').patchValue(convertTimeToDateObj(data.endTime));
        this.agedCareForm.get('isGlobalPricing').patchValue(data.isGlobalPricing);
        this.agedCareForm.get('assignedSubsidiaries').patchValue(assignedSubs);
        this.globalPricingCheck(data.isGlobalPricing);
        this.agedCareForm.get('agedCarePriceDetail').patchValue(data.agedCarePriceDetail);
        this.priceListGridData = data.agedCarePriceDetail;
        this.agedCareForm.get('isAddTravel').patchValue(data.isAddTravel);
        this.agedCareForm.get('isAddAccommodation').patchValue(data.isAddAccommodation);
        this.agedCareForm.get('isCareManagement').patchValue(data.isCareManagement);
        this.agedCareForm.get('travelDetails').patchValue(data.travelDetails);
        this.addTravelGridData = data.travelDetails;
        this.initialLineItemLength = this.priceListGridData.length;        
        this.isActiveItem = data.isActive;
        if (this.id > 0) {
            this.agedCareForm.disable();
        }
        this.onEditTravelValChange(data.isAddTravel);
        this.onEditAccommodationValChange(data.isAddAccommodation);
    }

    onEditTravelValChange(value) {
        this.agedCareForm.get('isAddTravel').patchValue(value);
        this.isAddTravel = value;
    }

    onEditAccommodationValChange(value){
        this.agedCareForm.get('isAddAccommodation').patchValue(value);
        this.isAddAccommodation = value;
    }

    getReferenceData() {
        var referenceData = this.data.referenceData;
        if (referenceData && referenceData !== null) {
            this.allSubsidiaryList = this.filteredSubsidiaryList = _.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[];
            let allunits: any[];
            allunits = _.where(referenceData, { typeId: ReferenceDataTypes.UNITS }) as IReferenceData[];
            this.weekTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.WEEK_TYPE }) as IReferenceData[];
            this.serviceTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.SERVICE_TYPE }) as IReferenceData[];
            this.categoryTypeList = _.where(referenceData, { typeId: ReferenceDataTypes.CATEGORY_TYPE }) as IReferenceData[];
            this.unitList = allunits.filter(x => agedCareUnits.includes(x.value));
            this.filteredServiceTypeList = this.serviceTypeList;
        }
        this.getAllReferences();
    }

    createForm() {
        this.agedCareForm = new UntypedFormGroup({
            id: new UntypedFormControl(this.id),
            name: new UntypedFormControl('', Validators.required),
            itemNo: new UntypedFormControl('', Validators.required),
            serviceTypeId: new UntypedFormControl('', Validators.required),
            categoryTypeId: new UntypedFormControl('', Validators.required),
            bcReferenceNumber: new UntypedFormControl(null,[Validators.maxLength(20)]),
            unitId: new UntypedFormControl('', Validators.required),
            weekTypeId: new UntypedFormControl('', Validators.required),
            startTime: new UntypedFormControl('', Validators.required),
            endTime: new UntypedFormControl('', Validators.required),
            isGlobalPricing: new UntypedFormControl(false, Validators.required),
            assignedSubsidiaries: new UntypedFormControl('', Validators.required),
            agedCarePriceDetail: this.formBuilder.array([]),
            isAddTravel: new UntypedFormControl(false, Validators.required),
            isAddAccommodation: new UntypedFormControl(false, Validators.required),
            travelDetails: this.formBuilder.array([]),
            isCareManagement: new UntypedFormControl(false, Validators.required) 
        })
    }

    get agedCarePriceDeatailsArray(): UntypedFormArray {
        return this.agedCareForm.get('agedCarePriceDetail') as UntypedFormArray
    }

    removePriceDeatails(index: number): void { this.agedCarePriceDeatailsArray.removeAt(index); }

    get agedCareTravelDetailsArray(): UntypedFormArray {
        return this.agedCareForm.get('travelDetails') as UntypedFormArray
    }

    //save aged care details
    save() {
        if(!(this.priceListGridData?.length > 0)) {
            return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.PriceListGridInvalid);
        }
        if (this.agedCareForm.valid) {
            this.blockUIService.startBlockUILoader();
            const model = this.agedCareForm.getRawValue();
            let saveObj = this.dataTobeSave(model);
            saveObj.agedCarePriceDetail = this.priceListGridData;
            saveObj.travelDetails = this.addTravelGridData;
            _.each(saveObj.agedCarePriceDetail, function (obj) {
                obj.effectivFromDate = adjustDateForTimeOffset(new Date(obj.effectivFromDate));
            });
            _.each(saveObj.travelDetails, function (obj) {
                obj.effectivFromDate = adjustDateForTimeOffset(new Date(obj.effectivFromDate));
            });
            const url = this.configs.agedCareController + "Save";
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            if(model.id > 0){
                                this.notificationService.sucess({customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                            }else{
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
            this.agedCareForm.markAllAsTouched();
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
        obj['assignedSubsidiaries'] = this.agedCareForm.get('assignedSubsidiaries').value.map(({ value }) => +value);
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
        this.agedCareForm.disable();
        this.agedCareForm.get('name').enable();
        this.agedCareForm.get('bcReferenceNumber').enable();
        this.agedCareForm.get('isGlobalPricing').enable();
        this.globalPricingCheck(this.agedCareForm.get('isGlobalPricing').value);
        this.agedCareForm.get('isCareManagement').disable();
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
        return this.agedCareForm.get('assignedSubsidiaries').value?.some(item => item.value === itemValue);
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
            this.agedCareForm.get('assignedSubsidiaries').setValue(this.filteredSubsidiaryList);
        }
        else if (force) {
            this.agedCareForm.get('assignedSubsidiaries').setValue(null);
        }
    }

    public onIsGlobalPricingChange(value) {
        this.globalPricingCheck(value.checked);
    }

    private globalPricingCheck(state: boolean) {
        if (state) {
            this.agedCareForm.get('assignedSubsidiaries').disable();
            this.toggleAllSubsidiarySelection(true);
        }
        else if (!this.isView) {
            this.agedCareForm.get('assignedSubsidiaries').enable();
        }
    }

    //#region price list grid

    public priceListForm: UntypedFormGroup;
    public priceListGridData: any[] = [];
    private editedRowIndex_pricelist: number;

    public createPriceListFormGroup(dataItem: any, mode: any) {
        this.priceListForm = new UntypedFormGroup({
            id: mode == 'add' ? new UntypedFormControl(0) : new UntypedFormControl(dataItem.id),
            hccTPriceListHeaderAgedCareId: mode == 'add' ? new UntypedFormControl(0) : new UntypedFormControl(dataItem.hccTPriceListHeaderAgedCareId),
            unitAmount: mode == 'add' ? new UntypedFormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]) : new UntypedFormControl(dataItem.unitAmount, [Validators.required,Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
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
        this.agedCarePriceDeatailsArray.removeAt(rowIndex);
        this.priceListForm = undefined;
    }

    public addHandlerPriceList({ sender }) {
        this.closeEditor_pricelist(sender);
        let newObj = new AgedCarePriceDetail();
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
        this.agedCarePriceDeatailsArray.push(this.priceListForm);
        sender.closeRow(rowIndex);
    }

    public removeHandlerPriceList({ dataItem }) {
        const index: number = this.priceListGridData.indexOf(dataItem);
        let indexArray = this.agedCarePriceDeatailsArray.controls.findIndex( // Find item from controls.
            (x) => x.value == dataItem
        );
        if (index !== -1) {
            this.priceListGridData.splice(index, 1);
            this.priceListGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
            this.agedCarePriceDeatailsArray.removeAt(indexArray);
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
    isAddAccommodation: boolean =false;
    public addTravelGridData: any[] = [];
    public addTravelformGroup: UntypedFormGroup;
    private editedRowIndex: number;

    private closeTravelEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.agedCareTravelDetailsArray.removeAt(rowIndex);
        this.editedRowIndex = undefined;
        this.addTravelformGroup = undefined;
    }

    public addTravelHandler({ sender }): void {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new UntypedFormGroup({
            'effectiveDate': new UntypedFormControl('', Validators.required),
            'id': new UntypedFormControl(0),
            'hccTPriceListHeaderAgedCareRefId': new UntypedFormControl('', Validators.required),
            'kmrate': new UntypedFormControl('', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            'createdByName': new UntypedFormControl({ value: this.storageUser.getLoggedInDisplayName(), disabled: true }),
            'hccTPriceListHeaderAgedCareId': new UntypedFormControl(this.id ? this.id : 0)
        });
        sender.addRow(this.addTravelformGroup);

        this.agedCareForm.get('isAddTravel').disable();
        this.agedCareForm.get('isAddAccommodation').disable();
    }

    public removeAddTravelHandler({ dataItem }) {
        const index: number = this.addTravelGridData.indexOf(dataItem);
        let indexArray = this.agedCareTravelDetailsArray.controls.findIndex( // Find item from controls.
            (x) => x.value == dataItem
        );
        if (index !== -1) {
            this.addTravelGridData.splice(index, 1);
            this.addTravelGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
            this.agedCareTravelDetailsArray.removeAt(indexArray);
        }
        if (this.addTravelGridData.length == 0) {
            this.agedCareForm.get('isAddTravel').enable();
            this.agedCareForm.get('isAddAccommodation').enable();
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
        this.agedCareTravelDetailsArray.push(this.addTravelformGroup);
        sender.closeRow(rowIndex);
    }

    public cancelAddTravelHandler({ sender, rowIndex }) {
        this.closeTravelEditor(sender, rowIndex);
        if (this.addTravelGridData.length == 0) {
            this.agedCareForm.get('isAddTravel').enable();
            this.agedCareForm.get('isAddAccommodation').enable();
            this.addTravelformGroup.reset;
        }
    }

    public editAddTravelHandler({ sender, rowIndex, dataItem }) {
        this.closeTravelEditor(sender);

        this.addTravelformGroup = new UntypedFormGroup({
            'effectiveDate': dataItem.id == 0 ? new UntypedFormControl(new Date(dataItem.effectiveDate), Validators.required) : new UntypedFormControl({ value: new Date(dataItem.effectiveDate), disabled: true }),
            'id': new UntypedFormControl(dataItem.id),
            'hccTPriceListHeaderAgedCareRefId': new UntypedFormControl(dataItem.hccTPriceListHeaderAgedCareRefId),
            'kmrate': new UntypedFormControl(dataItem.kmrate, Validators.pattern(/^\d+(\.\d{1,2})?$/)),
            'createdByName': new UntypedFormControl({ value: dataItem.createdByName, disabled: true }),
            'hccTPriceListHeaderAgedCareId': new UntypedFormControl(dataItem.hccTPriceListHeaderAgedCareId)
        });


        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.addTravelformGroup);
        this.agedCareForm.get('isAddTravel').disable();
        this.agedCareForm.get('isAddAccommodation').disable();
    }

    onAddTravelValChange(value) {
        this.isAddTravel = value.checked;
          if (this.isAddTravel && this.isAddAccommodation) {
            this.isAddAccommodation = !value.checked;
            this.agedCareForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.agedCareForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    onAddAccommodationValChange(value){
        this.isAddAccommodation = value.checked;
        if (this.isAddAccommodation && this.isAddTravel) {
            this.isAddTravel = !value.checked;
            this.agedCareForm.get('isAddTravel').patchValue(this.isAddTravel);
            this.agedCareForm.get('isAddAccommodation').patchValue(this.isAddAccommodation);
        }
    }

    public getAllReferences() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.agedCareController + this.configs.getAllReferences;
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
        return this.referenceValues.find((x) => x.hccTPriceListHeaderAgedCareRefId === id);
    }

    showSelectedReferenceText() {
        let selected = this.referenceValues.find(val => val.hccTPriceListHeaderAgedCareRefId === this.addTravelformGroup.get('hccTPriceListHeaderAgedCareRefId').value);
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

    onCategoryTypeChange(event){
        this.filteredServiceTypeList = this.serviceTypeList.filter(x=>x.filterId == event.value);
    }
    // #endregion
}