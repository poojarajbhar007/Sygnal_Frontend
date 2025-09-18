import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import { MatSlideToggleChange } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { ConfirmationDialogComponent } from '../../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { AgreementPaymentMethod } from '../../../../../shared/constants/constant';
import { IReferenceData, ReferenceDataTypes } from "../../../../../shared/models/reference-data.model";
import { DataService } from '../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { EmployeeAddressPopupComponent } from 'src/app/member-portal/employee/create-employee/employee-address-popup/employee-address-popup.component';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { AddressHelper } from 'src/shared/utilities/helpers/StringHelper';

@Component({
    selector: 'debtor-create-component',
    templateUrl: './debtor-create.component.html',
    styleUrls: ['debtor-create.component.scss']
})

export class DebtorCreateComponent extends FormHandlerService implements OnInit {

    public id = 0;
    public isView = false;
    public debtorTypeId = AgreementPaymentMethod.PlanManaged;
    public clientId = 0;

    public formGroup: UntypedFormGroup;
    public model: any;
    public prevModel: any;
    public languageFile: any;
    public debtorType = [];
    public customFlags = [];
    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public weekDays: any[];
    public selectedWeekDay: number;
    public selectedAddress: any;
    private languageFileObject: any;

    constructor(private route: ActivatedRoute
        , private router: Router
        , private configs: Configuration
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public fb: UntypedFormBuilder
        , private confirmationDialog: MatDialog
        , private storageService: StorageHandlerService
        , private _dialogRef: MatDialogRef<DebtorCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any) {
        super();
        this.paginationConfig = this.paginationService.updatePagination();
        this.languageFile = configs.languageFileObject;
        this.data.debtorTypes ? this.debtorType = this.data.debtorTypes : null;
        this.data.debtorTypeId ? this.debtorTypeId = this.data.debtorTypeId : AgreementPaymentMethod.PlanManaged;
        this.clientId = this.data.clientId;
        this.data.id ? this.id = this.data.id : 0;
        this.customFlags = _.where(this.debtorType, { typeId: ReferenceDataTypes.CUSTOM_FLAGS }) as IReferenceData[];
        if (this.id == 0) this.isView = false;
        else { this.isView = this.data.isView };
        this.createForm();
        this.languageFileObject = configService.languageFileObject;
    }

    getHeader(): string {
        if (this.debtorTypeId === AgreementPaymentMethod.PlanManaged) {
            if (this.id === 0) {
                return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.AddSharedBillingContact;
            }
            else {
                if (this.isView) {
                    return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.ViewSharedBillingContact;
                }
                return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.EditSharedBillingContact;
            }
        }
        else if (this.debtorTypeId === AgreementPaymentMethod.Agency) {
            if (this.id === 0) {
                return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.AddNDISAgencyBillingContact;
            }
            else {
                if (this.isView) {
                    return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.ViewNDISAgencyBillingContact;
                }
                return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.EditNDISAgencyBillingContac;
            }
        }
        else {
            if (this.id === 0) {
                return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.AddBillingContact;
            }
            else {
                if (this.isView) {
                    return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.ViewBillingContact;
                }
                return this.languageFile.default.App.Dashboard.Settings.Debtor.Create.EditBillingContact;
            }
        }
    }

    ngOnInit(): void { 
        this.getDays();
        this.retriveData(); 
        this.loadGoogleAPIScript();
    }

    createForm() {
        this.formGroup = this.fb.group({
            id: this.id,
            debtorTypeId: new UntypedFormControl({ value: this.debtorTypeId, disabled: true }),
            name: new UntypedFormControl(null, [Validators.required, Validators.maxLength(100)]),
            code: new UntypedFormControl(null),
            email: new UntypedFormControl(null, [Validators.required, Validators.email]),
            mobileNo: new UntypedFormControl(null, [Validators.required, Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
            phoneNo: new UntypedFormControl(null, [Validators.required, Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
            addressLine1: new UntypedFormControl(null),
            addressLine2: new UntypedFormControl(null),
            businessName: new UntypedFormControl(null),
            businessNo: new UntypedFormControl(null),
            customFlagsId: new UntypedFormControl(null, [Validators.maxLength(20)]),
            isPerShift: new UntypedFormControl(false),
            isActive: new UntypedFormControl(true),
        });
    }

    retriveData() {
        if (this.id > 0) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.debtorController;
            const params = { id: this.id };
            const actionCustomFlagsUrl = this.configService.referenceData;
            this._dataService.getAllByGet<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.model = data.returnObject;
                            this.prevModel = { ...data.returnObject };
                            this.bindData();
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
        }
    }

    bindData() {
        this.formGroup.get('debtorTypeId').patchValue(this.model.debtorTypeId);
        this.formGroup.get('name').patchValue(this.model.name);
        this.formGroup.get('code').patchValue(this.model.code);
        this.formGroup.get('email').patchValue(this.model.email);
        this.formGroup.get('mobileNo').patchValue(this.model.mobileNo);
        this.formGroup.get('phoneNo').patchValue(this.model.phoneNo);
        this.formGroup.get('addressLine1').patchValue(this.model.addressLine1);
        this.formGroup.get('addressLine2').patchValue(this.model.addressLine2);
        this.formGroup.get('businessName').patchValue(this.model.businessName);
        this.formGroup.get('businessNo').patchValue(this.model.businessNo);
        this.formGroup.get('isActive').patchValue(this.model.isActive);
        this.formGroup.get('customFlagsId').patchValue(this.model.customFlagsId);
        this.formGroup.get('isPerShift').patchValue(!this.model.isPerShift);
        this.selectedWeekDay = this.model.isPerShift ? undefined : this.model.dayId;

        this.gridData = process(this.model.clientDebtors, this.state);

        if (this.isView) this.formGroup.disable();
        else this.formGroup.enable();

        this.formGroup.get('debtorTypeId').disable();
    }

    save() {
        if (this.formGroup.valid && this.isBillingTypeValid()) {
            if (this.debtorTypeId === AgreementPaymentMethod.SelfManaged || this.debtorTypeId === AgreementPaymentMethod.Agency) {
                this.saveFunction();
            }
            else {
                this.blockUIService.startBlockUILoader();
                const actionUrl = this.configService.debtorController + 'IsDebtorNameExists';
                const param = {
                    name: this.formGroup.get('name').value,
                    id: this.formGroup.get('id').value
                }               
                this._dataService.getAllByGet<any>(actionUrl, param)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data !== null) {
                            if (!data.isError) {
                                if (data.returnObject) { this.saveConfirmation(); }
                                else { this.saveFunction(); }
                            }
                            else {
                                this.notificationService.error(data.messages[0].description);
                            }
                        }
                        else {
                            this.notificationService.error(null);
                        }
                    }, () => { this.notificationService.error(null); });
            }
        }
        else { this.formValidation(this.formGroup); }
    }

    saveFunction() {
        const model = this.prepareModel();
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.debtorController;
        this._dataService.add<any>(actionUrl, model)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject) {
                        this.model = data.returnObject;
                        this.prevModel = { ...data.returnObject };
                        this.bindData();
                        if (this.id === 0) {
                            this.notificationService.sucess();
                            this.id = this.model.id;
                        }
                        else {
                            this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                        }
                        this._dialogRef.close(true);                        
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    saveConfirmation() {
        const modelObject = {
            message: this.languageFile.default.App.Dashboard.Settings.Debtor.Create.ConfirmationDialog.Message,
            buttonOne: this.languageFile.default.App.Dashboard.Settings.Debtor.Create.ConfirmationDialog.Yes,
            buttonTwo: this.languageFile.default.App.Dashboard.Settings.Debtor.Create.ConfirmationDialog.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.saveFunction(); } });
    }

    prepareModel() {
        const model = this.formGroup.getRawValue();
        model.isPerShift = !model.isPerShift;
        if (!model.isPerShift){
            model.dayId = this.selectedWeekDay;
        }

        if ((this.debtorTypeId === AgreementPaymentMethod.SelfManaged || this.debtorTypeId === AgreementPaymentMethod.Agency) && this.id === 0) {
            model['clientDebtors'] = [];
            model['clientDebtors'].push({ 'clientId': this.clientId });
        }

        return model;
    }

    edit() {
        this.isView = false;
        this.formGroup.enable();
        this.formGroup.get('debtorTypeId').disable();
    }

    cancel() {
        this.isView = true;
        this.model = { ...this.prevModel };
        this.bindData();
    }

    navigateToBack() {
        if (this.debtorTypeId === AgreementPaymentMethod.PlanManaged) { this.router.navigate(['./dashboard/settings/debtor']); }
        // else { this.router.navigate(['./dashboard/client/manage', { clientId: this.clientId, tabIndex: 1 }]); }
        else { this.router.navigate([`./dashboard/client/manage/${this.clientId}`]); }
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.model.clientDebtors, this.state);
    }

    getNameFromString(name) { return name.substring(0, 2); }

    setToggleValue(id: number): boolean { return this.selectedWeekDay == id; }

    daySelection(day: number) {
        if (!this.isView) {
            this.selectedWeekDay = day;
        }
    }

    isPerShiftChange(event: MatSlideToggleChange) {
        if(event.checked)
            this.selectedWeekDay = 0;
        else
            this.selectedWeekDay = undefined;
    }

    isBillingTypeValid(){
        if(this.formGroup.get('isPerShift').value && this.selectedWeekDay == 0)
            return false;
        else
            return true;
    }

    getDays() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.masterDataController + this.configService.getDays;
        const params: any = {};

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.weekDays = data.returnObject;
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

    loadGoogleAPIScript() {
        const script = document.createElement('script')
        script.src = this.configs.googleBaseAPI + this.storageService.getLocalStorage('googleAPIKey') + '&libraries=places&language=en'
        document.head.append(script);
    }

    public toggleAddressForm(){
        const dialogRef = this.confirmationDialog.open(EmployeeAddressPopupComponent, {
            data: 'Billing',
            width: "48%",
            height: "100%",
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            position: { right: "0", top: "0" },
          });
      
          dialogRef.afterClosed().subscribe((result) => {
            if (result && result.title == "Billing") {
              this.selectedAddress = result.data;
              let adressLine1 = '';
              let adressLine2 = '';
              let door = '';
              let street = '';
              let locality = '';
              let postalCode =  '';
              let state = '';
              let country = '';
              let area = '';
              if(this.selectedAddress.door){
                door = this.selectedAddress.door;
              }
              if(this.selectedAddress.street){
                street = this.selectedAddress.street;
              }
              if(this.selectedAddress.locality){
                locality = this.selectedAddress.locality;
              }
              if(this.selectedAddress.postalCode){
                postalCode = this.selectedAddress.postalCode;
              }
              if(this.selectedAddress.state){
                state = this.selectedAddress.state;
              }
              if(this.selectedAddress.country){
                country = this.selectedAddress.country;
              }
              if(this.selectedAddress.area){
                area = this.selectedAddress.area;
              }

              adressLine1 = AddressHelper.concatenate(door, street, area, postalCode);
              adressLine2 = AddressHelper.concatenate(locality, state, country);
              this.formGroup.get('addressLine1').patchValue(adressLine1);
              this.formGroup.get('addressLine2').patchValue(adressLine2);
            }
          });
    }
    
    public numberOnly(event){
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57)) {
          return false;
        }
        return true;
    }

    changeStatusToggle(event: any) {
        if (!event.checked) {
            const modelObject = {
                message: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DebtorDeleteConfirmationDialog.Message,
                buttonOne: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DebtorDeleteConfirmationDialog.Yes,
                buttonTwo: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DebtorDeleteConfirmationDialog.No
            }
            const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, {
                data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd"
            });
            dialogRef.afterClosed().toPromise().then((result) => {
                console.log(result)
                if (!result) {
                    event.source.checked = !event.source.checked;
                    this.formGroup.controls.isActive.setValue(event.source.checked)
                }
            });
        }
    }
}