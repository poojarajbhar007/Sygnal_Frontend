import { Component, Inject, OnInit, ViewChild, ViewEncapsulation } from "@angular/core";
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from "@angular/material/dialog";
import moment from "moment";
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { StorageHandlerService } from "src/shared/services/global/storagehandler.service";
import { UserType } from "../../roster/roster-view/base-components/scheduler/constants";
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import { ClientOffBoardingDialogComponent } from "../../client/manage/client-off-boarding-dialog/client-off-boarding-dialog.component";

@Component({
    selector: "user-manage-component",
    templateUrl: "./user-manage.component.html",
    styleUrls: ["./user-manage.component.scss"]
})
export class UserManageComponent implements OnInit {

    public get dialogRef(): MatDialogRef<UserManageComponent> {
        return this._dialogRef;
    }
    public set dialogRef(value: MatDialogRef<UserManageComponent>) {
        this._dialogRef = value;
    }


    @ViewChild('multiselectRole') public multiselect: MultiSelectComponent;
    @ViewChild('multiselectSubsidiary') public multiselectSubsidary: MultiSelectComponent;

    public userForm: UntypedFormGroup;
    private formControlNames = ['firstName', 'lastName', 'email', 'assingedRoles', 'assignedSubsidiaries', 'assignedSubsidiary', 'isOtpenabled', 'isActive', 'is2FaEnabled', 'updatedBy', 'updatedDate'];

    public filteredRoleList: any;
    public filteredSubsidiaryList: any;

    public localUserObjId: number = 0;
    localUserUniqueId: any;

    public userTypeId: number = 0;
    isView: boolean = false;
    enableCancelButton: boolean = false;
    subsidariesList: any;
    assingedRoles: any;
    isLoginEnabled: boolean = true;
    isUpdated: boolean = false;
    allSubsidiariesPermission: boolean = false;
    prevAssignedSubsidiaries = [];
    public is2FaEnabled: boolean = false;
    public userTypes = UserType;
    defaultSubsidiary = {
        name: "----- Select Subsidiary -----",
        value: null
    };
    public isMfaConfigEnabled: boolean;
    private languageFileObject: any;
    public offboardingDate: any;
    public onboardingDate: any;
    public clientFullName: any;
    public userStatus;

    constructor(private route: ActivatedRoute, private formsHandler: FormHandlerService, private blockUIService: UILoaderService, private configs: Configuration, private dataService: DataService, private notificationService: NotificationHandlerService, private router: Router, private permissionsService: NgxPermissionsService,
        private _dialogRef: MatDialogRef<UserManageComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any, private storageService: StorageHandlerService, private dialog: MatDialog) {
        this.is2FaEnabled = JSON.parse(this.storageService.getLocalStorage('is2FaEnabled'));
        this.languageFileObject = this.configs.languageFileObject;
    }

    ngOnInit() {
        this.allSubsidiariesPermission = this.permissionsService.getPermission(PermissionList.ViewAllSubsidiaryAssignedUsers) ? true : false;
        this.intializeComponents();
        this.getReferenceData();
        this.getSavedUser();
        this.setupToggleLogic();
        this.isMfaConfigEnabled = this.configs.isMfaConfigEnabled;
    }

    intializeComponents() {

        this.userForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'updatedBy' || controlName === 'updatedDate') {
                this.userForm.addControl(controlName, new UntypedFormControl(null));
                this.userForm.get(controlName).disable();
            } else if (controlName === 'firstName' || controlName === 'lastName') {
                this.userForm.addControl(controlName, new UntypedFormControl(null, [Validators.required, Validators.maxLength(50)]));
            }
            else
                this.userForm.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
        }, this);
    }

    handleFormEnable() {

        if (this.isView) {
            this.userForm.disable();
        }
        else {
            if (this.userForm.get('isActive').value) {
                this.userForm.enable();
                if (this.localUserUniqueId)
                    this.userForm.get('email').disable();
                if (this.localUserUniqueId && !this.isLoginEnabled)
                    this.userForm.get('isOtpenabled').disable();
                if (this.userTypeId == UserType.Clients)
                    this.userForm.get('assignedSubsidiary').disable();
                this.userForm.get('updatedBy').disable();
                this.userForm.get('updatedDate').disable();

                if (!this.is2FaEnabled) {
                    this.userForm.get('is2FaEnabled')?.disable();
                }
                else {
                    this.userForm.get('is2FaEnabled')?.enable();
                }
            }
            else {
                this.userForm.get('isActive').enable();
            }
        }
    }

    setViewMode(val: any) {
        this.isView = val;
        this.handleFormEnable();
    }

    public isItemSelected(itemValue: string): boolean {
        return this.userForm.get('assingedRoles').value?.some(item => item.value === itemValue);
    }

    public assingedRolesFilter(searchValue: string): void {
        const filteredRoles = this.assingedRoles;
        if (searchValue != "") {
            if (this.filteredRoleList.length > 0) {
                this.filteredRoleList = [];
            }
            _.each(filteredRoles, function (val) {
                const rolesName = val.name.toLowerCase();
                if (rolesName.indexOf(searchValue.toLowerCase()) !== -1) {
                    this.filteredRoleList.push(val);
                }
            }, this);

        } else {
            this.filteredSubsidiaryList = [];
            this.filteredRoleList = this.assingedRoles;
        }
    }

    public subsidiariesFilter(searchValue: string): void {
        const filteredSubsidiary = this.subsidariesList;
        if (searchValue != "") {
            if (this.filteredSubsidiaryList.length > 0) {
                this.filteredSubsidiaryList = [];
            }
            _.each(filteredSubsidiary, function (val) {
                const subsidariName = val.name.toLowerCase();
                if (subsidariName.indexOf(searchValue.toLowerCase()) !== -1) {
                    this.filteredSubsidiaryList.push(val);
                }
            }, this);

        } else {
            this.filteredSubsidiaryList = [];
            this.filteredSubsidiaryList = this.subsidariesList;
        }
    }


    public subsidiariesAll(): void {
        if (this.subsidariesList.length != this.filteredSubsidiaryList.length) {
            this.filteredSubsidiaryList = [];
            this.filteredSubsidiaryList = this.subsidariesList;
        }
    }

    public assingedRolesAll(): void {
        if (this.assingedRoles.length != this.filteredRoleList.length) {
            this.filteredRoleList = [];
            this.filteredRoleList = this.assingedRoles;
        }
    }

    public isSubsidaryItemSelected(itemValue: string): boolean {
        return this.userForm.get('assignedSubsidiaries').value?.some(item => item.value === itemValue);
    }

    getReferenceData() {

        var referenceData = this.data.referenceData;
        if (referenceData && referenceData !== null) {
            this.filteredRoleList = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.ROLES }) as IReferenceData[], 'name');
            this.filteredSubsidiaryList = this.allSubsidiariesPermission ? _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUBSIDIARIES }) as IReferenceData[], 'name') : _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[], 'name');
        }

        this.userForm.get('isActive').patchValue(true);
        this.subsidariesList = this.filteredSubsidiaryList;
        this.assingedRoles = this.filteredRoleList;

    }

    getSavedUser() {
        this.localUserUniqueId = this.data.id;
        if (this.localUserUniqueId !== undefined) {
            this.isView = true;
            this.enableCancelButton = true;
            this.getSavedUserApi(this.localUserUniqueId);
        }
    }

    public getSavedUserApi(userUniqueId: any) {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.userController + 'FindLocalUserByUniqueId';
        var params: any = {
            UniqueId: userUniqueId
        };

        this.dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data

                        if (!_.isEmpty(data.returnObject)) {

                            this.bindSavedValues(data);
                            this.handleFormEnable();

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

    bindSavedValues(data) {

        this.localUserObjId = data.returnObject.id;
        this.userTypeId = data.returnObject.userTypeId;
        //if (!_.isEmpty(data.clientTypeDetails?.agreementFormTypeDetailsList)) {
        const savedRoles = [];
        _.each(data.returnObject.assingedRoles, function (roleObj) {
            const filteredRole = this.filteredRoleList.filter(f => f.value === roleObj.toString());
            if (filteredRole !== null && filteredRole.length > 0) {
                const obj = { value: String(filteredRole[0].value), name: filteredRole[0].name };
                savedRoles.push(obj);
            }
        }, this);

        const savedSubsidiaries = [];
        _.each(data.returnObject.assignedSubsidiaries, function (item) {
            const filteredSubsidiary = this.filteredSubsidiaryList.filter(f => f.value === item.toString());
            if (!this.subsidariesList.some(val => val.value == item)) {
                this.prevAssignedSubsidiaries.push(item);
            }
            if (filteredSubsidiary !== null && filteredSubsidiary.length > 0) {
                const obj = { value: String(filteredSubsidiary[0].value), name: filteredSubsidiary[0].name };
                if (this.subsidariesList.some(val => val.value === obj.value)) {
                    savedSubsidiaries.push(obj);
                }
            }
        }, this);

        this.onboardingDate = data.returnObject.onboardingDate;
        this.offboardingDate = data.returnObject.offboardingDate;
        this.clientFullName = data.returnObject.fullName;
        this.isLoginEnabled = data.returnObject.isLoginEnabled;
        this.userForm.get('email').patchValue(data.returnObject.email);
        this.userForm.get('firstName').patchValue(data.returnObject.firstName);
        this.userForm.get('lastName').patchValue(data.returnObject.lastName);
        this.userForm.get('isActive').patchValue(data.returnObject.isActive);
        this.userStatus = data.returnObject.isActive;
        this.userForm.get('isOtpenabled').patchValue(data.returnObject.isOtpenabled);
        this.userForm.get('is2FaEnabled').patchValue(data.returnObject.is2FaEnabled);
        this.userForm.get('assingedRoles').patchValue(savedRoles);
        if (this.userTypeId !== UserType.Clients) {
            this.userForm.get('assignedSubsidiaries').patchValue(savedSubsidiaries);
        }
        else {
            const subsidiary = this.subsidariesList.find(val => Number(val.value) === data.returnObject.assignedSubsidiaries[0]);
            subsidiary ? this.userForm.controls.assignedSubsidiary.setValue(subsidiary.value) :
                this.userForm.controls.assignedSubsidiary.setValue(null);
        }

        if (data.returnObject.updatedByFullName) {
            this.userForm.get('updatedBy').patchValue(data.returnObject.updatedByFullName);
            this.isUpdated = true;
        }
        if (data.returnObject.updatedDate) {
            const dateTimeOffset = moment.utc(data.returnObject.updatedDate).toDate();
            const dateTimeString = moment(dateTimeOffset).local().toISOString();
            this.userForm.get('updatedDate').patchValue(new Date(dateTimeString));
        }
    }

    prepDataToSave() {
        var saveDataObj = {};
        saveDataObj = this.userForm.getRawValue();
        saveDataObj['offBoardingDate'] = this.userForm.get('isActive').value ? null : this.offboardingDate ?? null;
        saveDataObj['assingedRoles'] = this.userForm.get('assingedRoles').value.map(({ value }) => Number(value));
        if (this.userTypeId === UserType.Clients) {
            saveDataObj['assignedSubsidiaries'] = [Number(this.userForm.get('assignedSubsidiary').value)];
        }
        else {
            saveDataObj['assignedSubsidiaries'] = this.userForm.get('assignedSubsidiaries').value.map(({ value }) => Number(value));
        }

        if (this.localUserObjId > 0) {
            saveDataObj['id'] = this.localUserObjId
        }
        return saveDataObj;
    }

    saveHandler() {

        if (this.userTypeId === UserType.Clients) {
            this.userForm.removeControl("assignedSubsidiaries");
        } else {
            this.userForm.removeControl("assignedSubsidiary");
        }

        if (this.userForm.valid) {

            this.blockUIService.startBlockUILoader();
            var dataToSave = this.prepDataToSave();

            const url = this.configs.userController + 'SaveLocalUser';

            this.dataService.add<any>(url, dataToSave)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this._dialogRef.close(true);

                            //create success
                            this.localUserObjId = data.returnObject.id;

                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                    else {
                        // this.notificationService.error(data.messages[0].description);
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });

        }

        else {
            this.formsHandler.formValidation(this.userForm);
        }


    }

    redirectToList() {
        this.router.navigate(['./dashboard/user/user-landing']);
    }

    setupToggleLogic(): void {
        this.userForm.get('isOtpenabled')?.valueChanges.subscribe((isActive) => {
            if (isActive) {
                this.userForm.get('is2FaEnabled')?.setValue(false, { emitEvent: false });
            }
        });

        this.userForm.get('is2FaEnabled')?.valueChanges.subscribe((is2FaEnabled) => {
            if (is2FaEnabled) {
                this.userForm.get('isOtpenabled')?.setValue(false, { emitEvent: false });
            }
        });
    }

    public showConfirmationDialog() {
        const isActive = this.userForm.controls.isActive.value;
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: this.userStatus !== isActive ? (this.userTypeId !== this.userTypes.Clients ?
                    (isActive ? this.languageFileObject.default.App.Dashboard.User.StatusChangeConfirmation
                        : this.languageFileObject.default.Shared.ConfirmationPopupMessage.DeactivateMessage) :
                    (isActive ? this.languageFileObject.default.App.Dashboard.User.StatusChangeConfirmation
                        : this.languageFileObject.default.App.Dashboard.ClientHeader.ConfirmationPopupMessage.DeactivateMessage))
                    : this.languageFileObject.default.App.Dashboard.User.SaveConfirmation,
                alertMsg: this.userTypeId === this.userTypes.Clients && (this.userStatus !== isActive && isActive) ? this.languageFileObject.default.App.Dashboard.ClientManage.AlertMsg : "",
                buttonOne: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.Yes,
                buttonTwo: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.No
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result != true) {
                if (this.userStatus !== isActive) {
                    this.userForm.controls.isActive.patchValue(!this.userForm.controls.isActive.value);
                }
            }
            else {
                if (!isActive && this.userTypeId === this.userTypes.Clients) {
                    const dialogRef = this.dialog.open(ClientOffBoardingDialogComponent, {
                        width: '40%',
                        maxWidth: '500px',
                        height: 'auto',
                        panelClass: 'client-offboarding-dialog',
                        data: {
                            clientName: this.clientFullName,
                            clientId: this.localUserObjId,
                            onboardingDate: this.onboardingDate,
                            offboardingDate: this.offboardingDate
                        }
                    });

                    dialogRef.componentInstance.onAdd.subscribe((result) => {
                        if (result) {
                            this.offboardingDate = moment(result).utcOffset(0, true).format();
                            this.saveHandler();
                            dialogRef.close();
                        }
                        else {
                            this.userForm.controls.isActive.patchValue(!this.userForm.controls.isActive.value);
                        }
                    });
                }
                else {
                    this.saveHandler();
                }
            }
        });
    }
}
