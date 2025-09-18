import { Component, EventEmitter, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { AgreementPaymentMethod, ClientTypes } from '../../../../../shared/constants/constant';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { IReferenceData, ReferenceDataTypes } from '../../../../../shared/models/reference-data.model';
import * as _ from 'underscore';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';

@Component({
    selector: 'app-debtor-add-dialog',
    templateUrl: './debtor-add-dialog.component.html'
})
export class DebtorAddDialogComponent extends FormHandlerService {

    public formGroup: UntypedFormGroup;
    public formEnabled = true;


    private clientId = 0;

    public allDebtors = [];
    public planDebtors = [];
    public selfDebtors = [];
    public agencyDebtors = [];
    public debtors = [];
    public agreementPaymentMethods = [];
    private clientTypeId = 0;

    onAdd = new EventEmitter();

    constructor(public dialog: MatDialogRef<DebtorAddDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public fb: UntypedFormBuilder) {
        super()
        this.clientId = data.clientId;
        this.clientTypeId = Number(data.clientTypeId);
        this.retrieveAgreementPaymentMethod();
        this.retrieveDebtors();
        this.createForm(data);
    }

    //ngOnInit(): void { }

    createForm(data = undefined) {
        this.formGroup = this.fb.group({
            debtorId: new UntypedFormControl(data === undefined || data === null || data.debtorId === undefined || data.debtorId === null ? '' : data.debtorId, [Validators.required]),
            agreementPaymentMethodId: new UntypedFormControl(data === undefined || data === null || data.agreementPaymentMethodId === undefined || data.agreementPaymentMethodId === null ? '' : data.agreementPaymentMethodId, [Validators.required]),
            name: new UntypedFormControl(data === undefined || data === null || data.name === undefined || data.name === null ? '' : data.name)
        });

        // if (this.clientTypeId === ClientTypes.cdc || this.clientTypeId === ClientTypes.icare) {
        //     this.data.agreementPaymentMethodId = AgreementPaymentMethod.SelfManaged;
        //     this.formGroup.get('agreementPaymentMethodId').setValue(AgreementPaymentMethod.SelfManaged);
        //     this.formGroup.get('agreementPaymentMethodId').disable();
        //     this.bindDebtors(AgreementPaymentMethod.SelfManaged);
        // }

        if (data !== undefined && data !== null && data.isDebtorAutoPicked) {
            this.formGroup.disable();
            this.formEnabled = false;
        }
    }

    retrieveAgreementPaymentMethod() {
        this.blockUIService.startBlockUILoader();
        const endpointUrl: string = this.configService.restServerURL + this.configService.referenceData;

        this._dataService.getAllByGetWithJson<any>(endpointUrl, [{ TypeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS }])
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {

                    if (!data.isError && data.returnObject !== null) {
                        this.agreementPaymentMethods = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS }) as IReferenceData[], 'name');
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    retrieveDebtors() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.rosterController + 'GetDebtorsByClientId';
        const params = { clientId: this.clientId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.allDebtors = data.returnObject;
                        this.planDebtors = _.where(data.returnObject, { debtorTypeId: AgreementPaymentMethod.PlanManaged });
                        this.selfDebtors = _.where(data.returnObject, { debtorTypeId: AgreementPaymentMethod.SelfManaged });
                        this.agencyDebtors = _.where(data.returnObject, { debtorTypeId: AgreementPaymentMethod.Agency });
                        // if (this.data !== undefined && this.data !== null && this.data.agreementPaymentMethodId !== undefined && this.data.agreementPaymentMethodId !== null && this.data.agreementPaymentMethodId > 0) {
                        //     this.bindDebtors(this.data.agreementPaymentMethodId);
                        // }
                        this.bindDebtors(0);
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    public debtorFilterChange(filter: any): void {
        const debtorList = (AgreementPaymentMethod.PlanManaged === this.formGroup.get('agreementPaymentMethodId').value) ? [...this.planDebtors] : (AgreementPaymentMethod.SelfManaged === this.formGroup.get('agreementPaymentMethodId').value) ? [...this.selfDebtors] : [...this.agencyDebtors];
        this.debtors = debtorList.filter((s) => s.name.toLowerCase().indexOf(filter.toLowerCase()) !== -1);
    }

    public debtorSelectionChange(value: any): void {
        this.formGroup.get('agreementPaymentMethodId').patchValue(value.debtorTypeId);
        this.formGroup.get('name').patchValue(value.name);
    }

    paymentChange(val) {
        this.formGroup.get('debtorId').reset();
        this.formGroup.get('debtorId').markAsUntouched();
        this.formGroup.get('debtorId').updateValueAndValidity();
        
        this.bindDebtors(val.value);
    }

    bindDebtors(val) {
        if(val == 0)
            this.debtors = [...this.allDebtors];
        else
            this.debtors = (AgreementPaymentMethod.PlanManaged === val) ? [...this.planDebtors] : (AgreementPaymentMethod.SelfManaged === val) ? [...this.selfDebtors] : [...this.agencyDebtors];
    }

    add() {
        if (this.formGroup.valid) {
            this.onAdd.emit(this.formGroup.getRawValue());
            this.dialog.close({ event: 'Cancel' });
        }
        else this.formValidation(this.formGroup);
    }
}