import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators, UntypedFormBuilder } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { IReferenceData } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { RegX } from 'src/shared/utilities/regex.common';

@Component({
  selector: 'app-supplier-manage',
  templateUrl: './supplier-manage.component.html',
  styleUrls: ['./supplier-manage.component.scss']
})
export class SupplierManageComponent implements OnInit {

  private readonly allOption = '-1';
  private submitCallback;

  public supplierForm: UntypedFormGroup;
  stateList: any[] = [];
  subsidiaryList: any[] = [];
  suburbList: any[] = [];
  public postcodeList: any[];
  public filteredPostcodeList: any[];
  private languageFileObject: any;

  public readonly supplierBsb = 1;
  public readonly supplierBpay = 2;
  public defaultZipCode = {
    name: 'Select Default Zipcode'
  }

  supplier: any = {};

  constructor(public dialogRef: MatDialogRef<SupplierManageComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private configService: Configuration,
    private blockUIService: UILoaderService,
    private dataService: DataService,
    public fb: UntypedFormBuilder,
    private notificationService: NotificationHandlerService) {
    this.stateList = data.stateList;
    this.subsidiaryList = data.subsidiaryList;
    this.submitCallback = data.submitCallback;
    this.languageFileObject = this.configService.languageFileObject;
  }

  ngOnInit(): void {
    this.createForm();
    if (this.data.id > 0) {
      this.getSupplier();
    }
  }

  createForm(): void {
    this.supplierForm = this.fb.group({
      name: new UntypedFormControl('', [Validators.required, Validators.maxLength(150)]),
      contactPerson: new UntypedFormControl('', [Validators.required, Validators.maxLength(30)]),
      phoneNumber: new UntypedFormControl('', [Validators.required, Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
      emailId: new UntypedFormControl('', [Validators.required, Validators.email]),
      stateId: new UntypedFormControl('', [Validators.required]),
      zipCode: new UntypedFormControl({ value: '', disabled: true }, [Validators.required]),
      suburbId: new UntypedFormControl({ value: '', disabled: true }, [Validators.required]),
      subsidiaryIds: new UntypedFormControl('', [Validators.required]),
      addressLine1: new UntypedFormControl('', [Validators.required, Validators.maxLength(30)]),
      addressLine2: new UntypedFormControl('', [Validators.maxLength(30)]),
      billPaymentTypeId: new UntypedFormControl(this.supplierBsb),
      bsbBpay: new UntypedFormControl('', [Validators.required, Validators.maxLength(10)]),
      accountNo: new UntypedFormControl('', [Validators.required, Validators.maxLength(15)]),
      isActive: new UntypedFormControl(true)
    });
  }

  getSupplier(): void {
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.supplierController + this.configService.getSupplier;
    const params: any = {
      "id": this.data.id
    };

    this.dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.supplier = data.returnObject;
            this.supplierForm.patchValue(this.supplier);
            this.supplierForm.get('stateId').patchValue(this.supplier.stateId.toString());
            this.generatePostcodesByState(this.supplier.stateId);
            this.supplierForm.get('zipCode').patchValue(this.supplier.zipCode.toString());
            this.getSuburbsByPostCode(this.supplier.zipCode);
            this.supplierForm.get('suburbId').patchValue(this.supplier.suburbId.toString());

            if(this.supplier.subsidiaryIds.length === this.subsidiaryList.filter(s => s['value'] !== this.allOption).length){
              this.supplierForm.get('subsidiaryIds').patchValue(this.subsidiaryList.filter(x => x.value == this.allOption));
            }
            else{
              this.supplierForm.get('subsidiaryIds').patchValue(this.subsidiaryList.filter(x => this.supplier.subsidiaryIds.includes(parseInt(x.value))));
            }
            this.updateBillPayTypeInfo(this.supplier.billPaymentTypeId);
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

  cancel(): void {
    this.dialogRef.close();
  }

  submitForm(): void {
    this.supplierForm.markAllAsTouched();
    if (this.supplierForm.valid) {
      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.supplierController;
      let newSupplier = this.supplierForm.getRawValue();
      delete newSupplier['clientInfo'];

      if (this.data.id > 0 && !!this.supplier) {
        newSupplier['id'] = this.data.id;
      }

      if(newSupplier.subsidiaryIds.filter(s => s.value == this.allOption).length){
        newSupplier.subsidiaryIds = this.subsidiaryList.filter(s => s.value !== this.allOption).map(s => parseInt(s.value)); 
      }else{
        newSupplier.subsidiaryIds = newSupplier.subsidiaryIds.map(s => parseInt(s.value))
      }
      this.dataService.getAllByPost<any>(actionUrl, newSupplier)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              
              if(this.data.id){
                this.notificationService.sucess({customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
              }else{
                this.notificationService.sucess(null);                
              }
              
              if (!!this.submitCallback) {
                this.submitCallback(true);
              }
              this.dialogRef.close();
            }
            else {
              this.notificationService.error(data.messages[0].description);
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
    
  }

  stateChange(event): void {
    this.resetValues(['zipCode', 'suburbId']);
    this.suburbList = [];
    const stateId = Number(event.value);
    this.generatePostcodesByState(stateId);
  }

  generatePostcodesByState(stateId): void {
    if (stateId > 0) {
      this.blockUIService.startBlockUILoader();
      const url = this.configService.stateController + this.configService.getPostcodesByState;
      const params: any = { stateId: stateId };
      this.dataService.getAllByGet<any>(url, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!data.isError && data.returnObject !== null) {
              this.postcodeList = _.sortBy(_.where(data.returnObject) as IReferenceData[], 'name');
              this.filteredPostcodeList = this.postcodeList;
              this.supplierForm.controls['zipCode'].enable();
            }
          }
          else { this.notificationService.error(null); }
        }, () => { this.notificationService.error(null); });
    }
  }

  changeBillTypeInfo(event): void {
    this.updateBillPayTypeInfo(event.value);
    this.supplierForm.get('bsbBpay').patchValue(null);
  }

  updateBillPayTypeInfo(clientVal): void {
    this.supplierForm.get('accountNo').clearValidators();
    if (clientVal === this.supplierBsb) {
      this.supplierForm.get('accountNo').setValidators([Validators.required, Validators.maxLength(15)]);
    }
    else {
      this.supplierForm.get('accountNo').patchValue(null);
    }
    this.supplierForm.get('accountNo').updateValueAndValidity();
  }

  handleFilterPostcodes(value): void {
    this.filteredPostcodeList = this.postcodeList.filter((s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1);
  }

  getSuburbsByPostCode(event): void {
    this.resetValues(['suburbId']);
    const stateId = this.supplierForm.get('stateId').value;
    const postcode = event;
    if (stateId > 0 && postcode > 0) {
      this.blockUIService.startBlockUILoader();
      const url = this.configService.stateController + this.configService.getSuburbsByPostCode;
      const params: any = { stateId: stateId, postCode: postcode };
      this.dataService.getAllByGet<any>(url, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!data.isError && data.returnObject !== null) {
              this.suburbList = _.sortBy(_.where(data.returnObject) as IReferenceData[], 'name');
              this.supplierForm.controls['suburbId'].enable();
            }
          }
          else { this.notificationService.error(null); }
        }, () => { this.notificationService.error(null); });
    }
  }

  getLabelValue(): string{
    if(this.supplierForm.get('billPaymentTypeId').value === this.supplierBsb){
      return 'App.Dashboard.Settings.Supplier.BSB';
    }
    else{
      return 'App.Dashboard.Settings.Supplier.BPay';
    }
  }

  resetValues(formNames: string[], disable: boolean = true): void {
    formNames.forEach((name) => {
      this.supplierForm.get(name).reset();
      this.supplierForm.get(name).updateValueAndValidity();
      this.supplierForm.get(name).markAsUntouched();

      if (disable) {
        this.supplierForm.controls[name].disable();
      }
    });
  }

  omit_special_char(event) {
    //  k = event.keyCode;  (Both can be used)
    return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
  }
  
}
