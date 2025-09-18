import { Component, EventEmitter, Inject, ViewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize, map, switchMap, tap } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { State } from '@progress/kendo-data-query';
import moment from 'moment';
import * as _ from 'underscore';
import { from } from 'rxjs';
import { ClientTypes } from '../../../../../shared/constants/constant';

@Component({
    selector: 'create-payroll-time-sheet',
    templateUrl: './create-payroll-time-sheet.component.html'
})
export class CreatePayrollTimeSheetComponent extends FormHandlerService {
    private submitCallback;
    public formGroup: UntypedFormGroup;

    public state: State = {
        skip: 0,
        take: 10
    };

    public minDate;
    public maxDate;

    public clientTypes: LookupDetails[] = [];
    public users = [];
    public subsidiaries = [];
    public allSubsidiaries = [];
    public employedSubsidiaries = [];
    public allEmployedSubsidiaries = [];
    public allEmployedSubsidiariesWithEmployeeFilter = [];
    public employees = [];
    public allEmployees: any[];
    public vendorList = [];
    public tempVendorList = [];
    public tempVendorListWithEmployeeFilter = [];
    public isUserAllSelected = false;
    public isEmployeeAllSelected = false;
    public isEmployedSubsidiaryAllSelected = false;
    public isSubsidiaryAllSelected = false;
    public isEmploymentTypesAllSelected = false;
    public isVendorAllSelected = false;
    public employmentTypes = [{ name: 'In House', value: 1 }, { name: 'Contracter', value: 2 }, { name: 'Both', value: 3 }]
    public tempEmploymentTypes = [];
    public clientCategories =[];
    public tempEmploymentTypesWithEmployeeFilter = [];
    public isEmployeesSelected: boolean = false;
    public isShiftPeriodAllSelected = true;
    public isOtherInfoAllSelected = true;
    @ViewChild('resourceList') resourceList;
    @ViewChild('subsidiariesList') subsidiariesList;
    @ViewChild('employedSubsidiariesList') employedSubsidiariesList;
    @ViewChild('shiftmangerList') shiftmangerList;
    @ViewChild('vendorFilterList') vendorFilterList;
    @ViewChild('employmentTypesList') employmentTypesList;
    public allClientCategories;
    defaultClientCategory = {
        name: "----- Select Category -----",
        value: 0
    };
    public isPrivate= false;
    public isDynamicPayrollEnable = false;
    public shiftPeriod;
    public otherInfo;
    public allshiftPeriod;
    public allotherInfo;
    constructor(public _dialogRef: MatDialogRef<CreatePayrollTimeSheetComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , public fb: UntypedFormBuilder
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
    ) {
        super();
        this.minDate = new Date(configService.configFileObject.default.KendoDatePickerConfig.MinDate);
        this.clientTypes = data.clientTypes;
        this.subsidiaries = this.allSubsidiaries = this.employedSubsidiaries = this.allEmployedSubsidiaries = data.subsidiaries;
        this.submitCallback = data.submitCallback;
        this.tempEmploymentTypes = this.employmentTypes;
        this.clientCategories = data.clientCategories;
        this.retrieveResourses();
        this.getAllVendors();       
        this.shiftPeriod = data.shiftPeriod;
        this.otherInfo = data.otherInfo;
        this.allshiftPeriod = this.shiftPeriod;
        this.allotherInfo = this.otherInfo;
        this.isDynamicPayrollEnable = data.isDynamicPayrollEnable;

    }

    ngOnInit(): void {
        this.initializeFormControls();
        this.allClientCategories = this.clientCategories;
        if (!this.isDynamicPayrollEnable) {
            this.formGroup.get('shiftPeriod').disable();
            this.formGroup.get('otherInfo').disable();
        }
        else {
            this.formGroup.get('shiftPeriod').patchValue(this.shiftPeriod);
            this.formGroup.get('otherInfo').patchValue(this.otherInfo);
        }
    }

    ngAfterViewInit() {

        this.handleTextFilter();

    }


    private initializeFormControls() {
        this.formGroup = this.fb.group({
            clientTypeId: new UntypedFormControl('', [Validators.required]),
            users: new UntypedFormControl(),
            fromDate: new UntypedFormControl('', [Validators.required]),
            toDate: new UntypedFormControl('', [Validators.required]),
            subsidiaries: new UntypedFormControl(),
            employedSubsidiaries: new UntypedFormControl(),
            employees: new UntypedFormControl(),
            employmentTypes: new UntypedFormControl(),
            vendors: new UntypedFormControl(),
            pageId: 1,
            pageSize: this.state.take,
            clientCategories: new UntypedFormControl(),
            shiftPeriod:new UntypedFormControl(),
            otherInfo:new UntypedFormControl(),
        });

        this.formGroup.controls['fromDate'].valueChanges.subscribe(value => {
            this.minDate = value;
        });

        this.formGroup.controls['toDate'].valueChanges.subscribe(value => {
            this.maxDate = value;
        });

        this.formGroup.controls['subsidiaries'].valueChanges.subscribe(value => {
            this.formGroup.get('employees').setValue(null);
            this.formGroup.get('employedSubsidiaries').setValue(null);
            this.formGroup.get('employmentTypes').setValue(null);
            this.formGroup.get('vendors').setValue(null);
            this.isEmployeeAllSelected = false;
            this.isEmployedSubsidiaryAllSelected = false;
            this.isEmploymentTypesAllSelected = false;
            this.isVendorAllSelected = false;
            this.isShiftPeriodAllSelected = false;
            this.isOtherInfoAllSelected = false;
            this.filterEmpoloyeeBySubsidiary();

        });

        this.formGroup.controls['employees'].valueChanges.subscribe(value => {
            this.formGroup.get('employedSubsidiaries').setValue(null);
            this.formGroup.get('employmentTypes').setValue(null);
            this.formGroup.get('vendors').setValue(null);
            this.isEmployedSubsidiaryAllSelected = false;
            this.isEmploymentTypesAllSelected = false;
            this.isVendorAllSelected = false;
            this.isShiftPeriodAllSelected = false;
            this.isOtherInfoAllSelected = false;
        });
    }

    retrieveResourses() {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.payrollTimeSheetController + 'GetResources';
        this._dataService.getAllByGet<any>(url, {})
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.allEmployees = [...data.returnObject];
                        // this.users = [...data.returnObject];
                        this.employees = this.allEmployees.slice();
                        this.users = this.allEmployees.slice();
                    }
                    else { this.notificationService.error(data.messages[0].description); }
                }
            }, error => () => { console.log('error'); this.notificationService.error(null); });
    }

    getAllVendors() {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.businessPartnerController;

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.vendorList =[...data.returnObject];
                            this.tempVendorList = this.vendorList.slice();
                            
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


    public isUserSelected(value: number): boolean {
        const values = this.formGroup.get('users').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleUserSelection(event): void {
        this.isUserAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.users.map(a => a.id);
            this.formGroup.get('users').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('users').setValue(null);
        }
    }

    toggleUserSingleSelection(event): void {
        const selected = this.formGroup.get('users').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isUserAllSelected = (selectedLength === this.users.length);
    }

    public isEmployeeSelected(value: number): boolean {
        const values = this.formGroup.get('employees').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleEmployeeSelection(event): void {
        this.isEmployeeAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.employees.map(a => a.id);
            this.formGroup.get('employees').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('employees').setValue(null);
        }
    }

    toggleEmployeeSingleSelection(event): void {

        const selected = this.formGroup.get('employees').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isEmployeeAllSelected = (selectedLength === this.employees.length);

    }

    public isSubsidiarySelected(value: number): boolean {
        const values = this.formGroup.get('subsidiaries').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleSubsidiarySelection(event): void {
        this.isSubsidiaryAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.subsidiaries.map(a => a.value);
            this.formGroup.get('subsidiaries').setValue(selectAllUsers);

        }
        else {
            this.formGroup.get('subsidiaries').setValue(null);

        }


    }

    toggleSubsidiarySingleSelection(event): void {
        const selected = this.formGroup.get('subsidiaries').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isSubsidiaryAllSelected = (selectedLength === this.subsidiaries.length);

    }

    public isEmployedSubsidiarySelected(value: number): boolean {
        const values = this.formGroup.get('employedSubsidiaries').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleEmployedSubsidiarySelection(event): void {
        this.isEmployedSubsidiaryAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.subsidiaries.map(a => a.value);
            this.formGroup.get('employedSubsidiaries').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('employedSubsidiaries').setValue(null);
        }

    }

    toggleEmployedSubsidiarySingleSelection(event): void {
        const selected = this.formGroup.get('employedSubsidiaries').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isEmployedSubsidiaryAllSelected = (selectedLength === this.subsidiaries.length);
    }

    public toggleEmployementTypeSelection(event): void {

        this.isEmploymentTypesAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllEmployementType = this.employmentTypes.map(a => a.value);
            this.formGroup.get('employmentTypes').setValue(selectAllEmployementType);
        }
        else {
            this.formGroup.get('employmentTypes').setValue(null);
        }
    }

    toggleEmployementTypeSingleSelection(event): void {
        const selected = this.formGroup.get('employmentTypes').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isEmploymentTypesAllSelected = (selectedLength === this.employmentTypes.length);
    }

    public isEmployementTypeSelected(value: number): boolean {
        const values = this.formGroup.get('employmentTypes').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleVendorSelection(event): void {

        this.isVendorAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllVendors = this.vendorList.map(a => a.id);
            this.formGroup.get('vendors').setValue(selectAllVendors);
        }
        else {
            this.formGroup.get('vendors').setValue(null);
        }
    }

    toggleVendorSingleSelection(event): void {
        const selected = this.formGroup.get('vendors').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isVendorAllSelected = (selectedLength === this.vendorList.length);
    }

    public isVendorSelected(value: number): boolean {
        const values = this.formGroup.get('vendors').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    filterEmpoloyeeBySubsidiary() {

        const values = this.formGroup.get('subsidiaries').value;

        if (values !== undefined && values !== null && values.length > 0) {

            var userSubs = this.users.map(r => r.assignedSubsidiaries);
            var flatarray = Array.prototype.concat(...values);

            this.employees = this.users.filter((el) => {
                return flatarray.some((f) => {
                    return el.assignedSubsidiaries.includes(f.value);
                });
            });

        }
        else {
            this.retrieveResourses();
        }
    }


    changeEmployeeFilter(): void {

        const selected = this.formGroup.get('employees').value.map(a => a.id);

        if (selected.length > 0) {

            this.isEmployeesSelected = true;

            var selectedResources = this.users.filter(r => selected.includes(r.id));

            //vendor
            var resourceVendors = selectedResources.map(r => r.assignedVendors);
            var flatArr = Array.prototype.concat(...resourceVendors);
            this.tempVendorListWithEmployeeFilter = this.tempVendorList = this.vendorList.filter(f => flatArr.includes(f.id));

            //Employed Subsidiary
            var resourceSubsidiaries = selectedResources.map(r => r.assignedSubsidiaries);
            var resourceFlatArr = Array.prototype.concat(...resourceSubsidiaries);
            this.allEmployedSubsidiariesWithEmployeeFilter = this.employedSubsidiaries = this.subsidiaries.filter(f => resourceFlatArr.includes(f.value));

            const selectedSubsidiaries = this.formGroup.get('subsidiaries').value?.map(x => x.value);

            if (selectedSubsidiaries.length > 0) {
                this.allEmployedSubsidiariesWithEmployeeFilter = this.employedSubsidiaries = this.employedSubsidiaries.filter(r => selectedSubsidiaries.includes(r.value));
            }

            //Emplooye Type
            var resourceEmpTypes = selectedResources.map(r => r.employeeTypes);
            var typeFlatArr = Array.prototype.concat(...resourceEmpTypes);
            this.tempEmploymentTypesWithEmployeeFilter = this.tempEmploymentTypes = this.employmentTypes.filter(f => typeFlatArr.includes(f.value));


        } else {

            this.tempVendorList = this.vendorList;
            this.employedSubsidiaries = this.subsidiaries;
            this.tempEmploymentTypes = this.employmentTypes;
        }
    }

    public resetFiltrationParams() {
        this.formGroup.get('clientTypeId').patchValue(null);
        this.formGroup.get('fromDate').patchValue(null);
        this.formGroup.get('toDate').patchValue(null);
        this.formGroup.get('users').setValue(null);
        this.formGroup.get('subsidiaries').setValue(null);
        this.formGroup.get('employedSubsidiaries').setValue(null);
        this.formGroup.get('employees').setValue(null);
    }

    download() {
        if (this.formGroup.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.backgroundTaskController + 'DownloadPayrollTimeSheet';
            const params = { ...this.formGroup.getRawValue(), ...this.state };
            params['employees'] = this.formGroup.get('employees')?.value?.map(x => x.id) || [];
            params['subsidiaries'] = this.formGroup.get('subsidiaries')?.value?.map(x => x.value) || [];
            params['employedSubsidiaries'] = this.formGroup.get('employedSubsidiaries')?.value?.map(x => x.value) || [];
            params['employmentTypes'] = this.formGroup.get('employmentTypes')?.value?.map(x => x.value) || null;
            params['vendors'] = this.formGroup.get('vendors')?.value?.map(x => x.id) || null;
            params['users'] = this.formGroup.get('users')?.value?.map(x => x.id) || [];
            params['fromDate'] = moment(params['fromDate']).utcOffset(0, true).format();
            params['toDate'] = moment(params['toDate']).utcOffset(0, true).format();
            params['isDynamicPayrollEnable'] = this.isDynamicPayrollEnable;
            params['shiftPeriod'] = this.formGroup.get('shiftPeriod')?.value?.map(x => x.value) || null;
            params['otherInfo'] = this.formGroup.get('otherInfo')?.value?.map(x => x.value) || null;
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            if (!!this.submitCallback) {
                                this.submitCallback(true);
                            }
                            this._dialogRef.close();
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
        else this.formValidation(this.formGroup);
    }

    handleTextFilter(){
        const resourceContains = value => s => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.resourceList.filterChange.asObservable().pipe(
            switchMap(value => from([this.allEmployees]).pipe(

                map((data) => data.filter(resourceContains(value)))
            ))
        )
            .subscribe(x => {
                this.employees = x;
        });

        const shiftMangerContains = value => s => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.shiftmangerList.filterChange.asObservable().pipe(
            switchMap(value => from([this.allEmployees]).pipe(

                map((data) => data.filter(shiftMangerContains(value)))
            ))
        )
            .subscribe(x => {
                this.users = x;
        });

        const subsidiaryContains = value => s => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.subsidiariesList.filterChange.asObservable().pipe(
            switchMap(value => from([this.allSubsidiaries]).pipe(
                map((data) => data.filter(subsidiaryContains(value)))
            ))
        )
            .subscribe(x => {
                this.subsidiaries = x;
        });

        const employeeSubsidiaryContains = value => s => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.employedSubsidiariesList.filterChange.asObservable().pipe(
            switchMap(value => from([this.isEmployeesSelected ?this.allEmployedSubsidiariesWithEmployeeFilter: this.allEmployedSubsidiaries]).pipe(
                map((data) => data.filter(employeeSubsidiaryContains(value)))
            ))
        )
            .subscribe(x => {
                this.employedSubsidiaries = x;
        });

        const vendorContains = value => s => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.vendorFilterList.filterChange.asObservable().pipe(
            switchMap(value => from([this.isEmployeesSelected ?this.tempVendorListWithEmployeeFilter: this.vendorList]).pipe(

                map((data) => data.filter(vendorContains(value)))
            ))
        )
            .subscribe(x => {
                this.tempVendorList = x;
        });
        const employmentContains = value => s => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1;
        this.employmentTypesList.filterChange.asObservable().pipe(
            switchMap(value => from([this.isEmployeesSelected ?this.tempEmploymentTypesWithEmployeeFilter: this.employmentTypes]).pipe(

                map((data) => data.filter(employmentContains(value)))
            ))
        )
            .subscribe(x => {
                this.tempEmploymentTypes = x;
        });
    }

    removeTagedItem(control, dataItem, valueName){
        control.setValue(control.value.filter(item => item !== dataItem?.[valueName]));
    }

    handleFilterCategoryType(value)
    {
        this.clientCategories = this.allClientCategories.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    handleClientCategory(value)
    {
      if(value.value == ClientTypes.private)
      {
        this.isPrivate = true;
        this.clientCategories =  this.clientCategories.filter(x=>x.filterId == 2 ||x.filterId ==0)
        this.allClientCategories = this.clientCategories;
      }
      else{
        this.isPrivate = false;
        this.formGroup.controls.clientCategories.reset();
      }
    }

    handleFilterShiftPeriod(value) {
        this.shiftPeriod = this.allshiftPeriod.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    handleFilterOtherInfo(value) {
        this.otherInfo = this.allotherInfo.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    public toggleShiftPeriodSelection(event): void {
        this.isShiftPeriodAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllShiftPeriod = this.shiftPeriod.map(a => a.value);
            this.formGroup.get('shiftPeriod').setValue(selectAllShiftPeriod);
        }
        else {
            this.formGroup.get('shiftPeriod').setValue(null);
        }
    }

    public toggleSingleShiftPeriodSelection(event): void {
        const selected = this.formGroup.get('shiftPeriod').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isShiftPeriodAllSelected = (selectedLength === this.shiftPeriod.length);
    }

    public isShiftPeriodSelected(value): boolean {
        const values = this.formGroup.get('shiftPeriod').value;
        if (values !== undefined && values !== null)
            return values.some(item => item == value);
        else return false;
    }

    public toggleOtherInfoSelection(event): void {
        this.isOtherInfoAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllOtherInfo = this.otherInfo.map(a => a.value);
            this.formGroup.get('otherInfo').setValue(selectAllOtherInfo);
        }
        else {
            this.formGroup.get('otherInfo').setValue(null);
        }
    }

    public toggleSingleOtherInfoSelection(event) {
        const selected = this.formGroup.get('otherInfo').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isOtherInfoAllSelected = (selectedLength === this.otherInfo.length);
    }

    public isOtherInfoSelected(value: number): boolean {
        const values = this.formGroup.get('otherInfo').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }
}