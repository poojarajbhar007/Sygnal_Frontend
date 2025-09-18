import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, ViewChild, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, UntypedFormBuilder } from '@angular/forms';
import { finalize, switchMap, delay, tap, map } from 'rxjs/operators';
import * as _ from 'underscore';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import * as _lodash from 'lodash';
import { from } from 'rxjs';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { UserGroupSearchDialogComponent } from './user-group-search-dialog/user-group-search-dialog.component';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { StatusCategory, StatusType } from 'src/shared/constants/constant';
import { CustomValidators } from 'src/shared/services/validators/custom-validators';
import { StatusCommonSearchDialogComponent } from './status-common-search-dialog/status-common-search-dialog.component';

@Component({
    selector: 'dynamic-status-create',
    templateUrl: './dynamic-status-create.component.html'
})

export class DynamicStatusCreateComponent implements OnInit {

    public employeeStatusForm: UntypedFormGroup;
    public isViewMode: boolean = false;
    public employeeStatusId: number;
    public statusTypeId: number;
    public existingOtherStatus: any;
    public filteredStatusList: any;
    public value: any;
    private languageFile: any;
    public formHeading: string;
    public selectedUserGroups: any[] = [];
    public statuses: any[];
    public statusHeaderFormHeader = [];
    public statusHeaderItem = [];
    @ViewChild('multiselect') public multiselect: MultiSelectComponent;

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };

    public gridDataItems: GridDataResult;
    public itemState: State = {
        skip: 0,
        take: 10
    };

    public gridDataRFI: GridDataResult;
    public stateRFI: State = {
        skip: 0,
        take: 10
    };

    public paginationConfig: PagerSettings;
    public itemTypeRefData = [];

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService,
        private customFieldDialog: MatDialog, private fb: UntypedFormBuilder, private paginationService: PaginationConfigService, private userGroupSearchDialog: MatDialog,
        private commonSearchDialog: MatDialog, private _dialogRef: MatDialogRef<DynamicStatusCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        //commented due to new popup not working
        //this.itemTypeRefData = this.route.snapshot.data['referenceData']['returnObject'];
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.itemTypeRefData.map(a => a.itemTypeId = Number(a.value));
        this.data.statusTypeId ? this.statusTypeId = this.data.statusTypeId : this.statusTypeId = 0;
    }

    ngAfterViewInit() {
        const contains = value => s => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1;

        this.multiselect.filterChange.bind(
            switchMap(value => from([this.existingOtherStatus]).pipe(
                tap(() => this.multiselect.loading = true),
                delay(1000),
                map((data: any) => data.filter(contains(value)))
            ))
        )
            .subscribe(x => {
                this.multiselect.loading = false;
            });
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {
            this.employeeStatusId = params['employeeStatusId'];
        })
        this.formHeading = this.employeeStatusId ? this.languageFile.default.App.Dashboard.DynamicStatus.Create.EditDynamicStatus : this.languageFile.default.App.Dashboard.DynamicStatus.Create.CreateDynamicStatus;

        if (this.employeeStatusId > 0) {
            this.isViewMode = true;
        }

        this.initializeFormControls();
        this.getReferenceData();
        this.changeFormViewMode();
        this.loadEmployeeStatusDetails();
    }

    private initializeFormControls() {

        this.employeeStatusForm = this.fb.group({
            name: ['', Validators.required],
            statusId: new UntypedFormControl(0),
            authorizedEmployeeStatus: new UntypedFormControl('')
        });
    }

    getReferenceData() {
        this.getStatuses();
    }

    changeFormViewMode() {
        if (this.isViewMode) {
            this.employeeStatusForm.disable();
        }
        else {
            this.employeeStatusForm.enable();
        }
    }

    getStatuses() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.masterDataController + this.configs.getStatuses;
        const params: any = {
            id: this.statusTypeId == StatusType.EmployeeStatus ? StatusCategory.EmployeementStatus : StatusCategory.PlacementStatus
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {

                        this.statuses = data.returnObject;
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

    loadEmployeeStatusDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + 'GetDynamicStatusById';
        var params: any = {
            employeeStatusId: this.employeeStatusId == null ? 0 : this.employeeStatusId,
            statusTypeId: this.statusTypeId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindInitialFormData(data.returnObject);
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

    bindInitialFormData(data: any) {

        if (!_.isEmpty(data)) {
            if (!_.isEmpty(data.dynamicStatusDetails)) {
                this.employeeStatusForm.patchValue(data.dynamicStatusDetails);

                this.employeeStatusForm.get('statusId').setValue(data.dynamicStatusDetails.statusId == null ? 0 : data.dynamicStatusDetails.statusId);

                this.selectedUserGroups = data.dynamicStatusDetails?.userGroupDetails;
                this.gridData = process(this.selectedUserGroups, this.state);

                this.statusHeaderFormHeader = data.dynamicStatusDetails?.statusHeaderFormHeader;
                this.gridDataRFI = process(this.statusHeaderFormHeader, this.stateRFI);

                this.statusHeaderItem = data.dynamicStatusDetails?.statusHeaderItem;
                this.gridDataItems = process(this.statusHeaderItem, this.itemState);
            }
            this.existingOtherStatus = data.otherAvailableStatus;
        }
    }

    public isItemSelected(itemValue: string): boolean {

        if (this.employeeStatusForm.get('authorizedEmployeeStatus').value)
            return this.employeeStatusForm.get('authorizedEmployeeStatus').value?.some(item => item.id === itemValue);
        else
            return false;
    }

    assignUserGroups() {
        const dialogRef = this.userGroupSearchDialog.open(UserGroupSearchDialogComponent, {             
        width: '48%',
        height: '100%',
        position: { right: '0', top: '0' } });
        dialogRef.componentInstance.selectedUserGroups = this.selectedUserGroups;

        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {
            }
        });

        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.selectedUserGroups.push(result);
            this.gridData = process(this.selectedUserGroups, this.state);
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.selectedUserGroups, this.state);
    }

    public removeUserGroup(userGroup: any) {
        if (userGroup['userGroupId']) {
            const refinedUsers = _.reject(this.selectedUserGroups, function (d) { return d.userGroupId === userGroup['userGroupId']; });
            this.selectedUserGroups = refinedUsers;
            this.gridData = process(this.selectedUserGroups, this.state);
        }
    }

    assignItem() {
        const dialogRef = this.userGroupSearchDialog.open(StatusCommonSearchDialogComponent, { data: { 'dialogType': 'item', 'adddedData': this.statusHeaderItem, 'itemType': this.itemTypeRefData },         width: '48%',
        height: '100%',
        position: { right: '0', top: '0' } });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.statusHeaderItem = [];
            result.forEach(a => { this.statusHeaderItem.push(a); });
            this.gridDataItems = process(this.statusHeaderItem, this.itemState);
            dialogRef.close();
        });
    }

    public removeItem(dataItem: any) {
        const refinedItem = _.reject(this.statusHeaderItem, function (d) { return d.itemId === dataItem.itemId; });
        this.statusHeaderItem = refinedItem;
        this.gridDataItems = process(this.statusHeaderItem, this.itemState);
    }

    public dataStateChangeItem(state: DataStateChangeEvent): void {
        this.itemState = state;
        this.gridDataItems = process(this.statusHeaderItem, this.itemState);
    }


    assignRFIForm() {
        const dialogRef = this.userGroupSearchDialog.open(StatusCommonSearchDialogComponent, { data: { 'dialogType': 'rfi', 'adddedData': this.statusHeaderFormHeader },         width: '48%',
        height: '100%',
        position: { right: '0', top: '0' } });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.statusHeaderFormHeader = [];
            result.forEach(a => {this.statusHeaderFormHeader.push(a); });
            this.gridDataRFI = process(this.statusHeaderFormHeader, this.stateRFI);
            dialogRef.close();
        });
    }

    public removeRFIForm(dataItem: any) {
        const refinedRFIForms = _.reject(this.statusHeaderFormHeader, function (d) { return d.formHeaderId === dataItem.formHeaderId; });
        this.statusHeaderFormHeader = refinedRFIForms;
        this.gridDataRFI = process(this.statusHeaderFormHeader, this.stateRFI);
    }

    public dataStateChangeRFI(state: DataStateChangeEvent): void {
        this.stateRFI = state;
        this.gridDataRFI = process(this.statusHeaderFormHeader, this.stateRFI);
    }


    bindDataToBeSaved(saveData: any) {
        const saveDataObj = {};
        saveDataObj['statusTypeId'] = this.statusTypeId == StatusType.EmployeeStatus ? StatusCategory.EmployeementStatus : StatusCategory.PlacementStatus;
        saveDataObj['id'] = this.employeeStatusId;
        saveDataObj['userGroupDetails'] = this.selectedUserGroups;
        saveDataObj['name'] = saveData['name'];
        saveDataObj['statusId'] = saveData['statusId'] === 0 ? null : saveData['statusId'];
        saveDataObj['authorizedEmployeeStatus'] = saveData['authorizedEmployeeStatus'] ? saveData['authorizedEmployeeStatus'] : [];
        saveDataObj['statusHeaderFormHeader'] = this.statusHeaderFormHeader;
        saveDataObj['statusHeaderItem'] = this.statusHeaderItem;
        return saveDataObj;
    }

    public saveEmployeeStatusDetails() {

        this.formHandlerService.formValidation(this.employeeStatusForm);
        if (this.employeeStatusForm.valid) {
            if (this.selectedUserGroups.length === 0) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.DynamicStatus.Create.NoUserGroupSelectedErrorMsg);
            }
            else {
                this.blockUIService.startBlockUILoader();
                const saveObj = this.employeeStatusForm.getRawValue();
                const dataToBeSaved = this.bindDataToBeSaved(saveObj);
                const url = this.configs.dynamicStatusController + 'SaveDynamicStatus';
                this._dataService.add<any>(url, dataToBeSaved)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data !== null) {
                            if (!data.isError) {
                                this.notificationService.sucess();

                                if (!this.employeeStatusId) {
                                    this.employeeStatusId = data.returnObject.id;

                                  //  this.navigateToRoute(true);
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
        }
    }

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/settings/dynamic-status/add', { employeeStatusId: this.employeeStatusId, statusTypeId: this.statusTypeId }]);
        else
            this.router.navigate(['./dashboard/settings/dynamic-status/status', { statusTypeId: this.statusTypeId }]);
    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}