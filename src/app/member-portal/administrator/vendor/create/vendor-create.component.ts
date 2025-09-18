import { Component, Inject, OnInit, ViewEncapsulation } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import * as _ from 'underscore';
import { DataService } from '../../../../../shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { formatCurrency } from '@angular/common';
import { RegX } from 'src/shared/utilities/regex.common';

@Component({
  selector: 'app-vendor-create',
  templateUrl: './vendor-create.component.html',
  styleUrls: ['./vendor-create.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class VendorCreateComponent extends FormHandlerService implements OnInit {

  public id = 0;
  public isView = false;
  public formGroup: UntypedFormGroup;
  public model: any;
  public prevModel: any;
  public languageFile: any;
  public gridData: GridDataResult;
  public state: State = { skip: 0, take: 10 };
  public paginationConfig: PagerSettings;
  public statesList: any[];
  public suburbs: any[];
  public allSuburbs: any[];
  public title = "";
  public defaultUserTypeSuburb = {
    name: '------ Select Suburb/City -------',
    value: null
};

public defaultUserTypeState = {
  name: '------ Select State -------',
  value: null
};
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
    , private _dialogRef: MatDialogRef<VendorCreateComponent>
    , @Inject(MAT_DIALOG_DATA) public dialogData: any,
    @Inject(MAT_DIALOG_DATA) public data: any) {
    super();
    this.paginationConfig = this.paginationService.updatePagination();
    this.languageFile = configs.languageFileObject;

  }

  getHeader() {

    if (this.id == 0) {
      this.title = this.languageFile.default.App.Dashboard.Settings.Vendor.Create.AddVendor;
    }
    else {
      if (this.isView) {
        this.title = this.languageFile.default.App.Dashboard.Settings.Vendor.Create.ViewVendor
      }
      else{
        this.title = this.languageFile.default.App.Dashboard.Settings.Vendor.Create.EditVendor
      }     
    }

  }

  ngOnInit(): void {

    this.createForm();
  }
  ngAfterViewInit() {
    this.getReferenceData(this.dialogData);
  }

  createForm() {
    this.formGroup = this.fb.group({
      id: this.id,
      name: new UntypedFormControl('', [Validators.required, Validators.maxLength(50),Validators.pattern(/^[a-zA-Z]+(?:\s+[a-zA-Z]+)*$/)]),
      registrationNumber: new UntypedFormControl('', [Validators.required, Validators.maxLength(20),Validators.pattern(/^[0-9]\d*$/)]),
      contactPerson: new UntypedFormControl('', [Validators.required, Validators.maxLength(30),Validators.pattern(/^[a-zA-Z]+(?:\s+[a-zA-Z]+)*$/)]),
      phoneNumber: new UntypedFormControl('', [Validators.required, Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
      hourlyRate: new UntypedFormControl('', [Validators.required, Validators.maxLength(4)]),
      email: new UntypedFormControl('', [Validators.required, Validators.email, Validators.maxLength(50)]),
      addressLine1: new UntypedFormControl('', [Validators.required, Validators.maxLength(20)]),
      addressLine2: new UntypedFormControl('', [Validators.required, Validators.maxLength(20)]),
      stateId: new UntypedFormControl('', [Validators.required]),
      suburbId: new UntypedFormControl('', [Validators.required]),
      zipCode: new UntypedFormControl('', [Validators.required, Validators.maxLength(30)]),
      isActive: new UntypedFormControl(true)

    });
  }

  edit() {
    this.isView = false;
    this.title = this.languageFile.default.App.Dashboard.Settings.Vendor.Create.EditVendor;
    this.formGroup.enable();

  }

  cancel() {
    this.isView = true;
    this.model = { ...this.prevModel };
    this.bindData();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.gridData = process(this.model.clientDebtors, this.state);
  }

  getReferenceData(data: any) {

    const referenceData = data.referenceDataList;
    this.statesList = _.sortBy(_.where(referenceData.states, { typeId: ReferenceDataTypes.STATES }) as IReferenceData[], 'name');
    this.id = data.Id;
    this.isView = data.isView;

    this.getHeader();

    if (this.id > 0) {
      this.retriveData();
    }
  }

  retriveData() {

    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.businessPartnerController + "GetDetails";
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

  save() {

    if (this.formGroup.valid) {

      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.businessPartnerController + 'IsVendorNameExists';
      const param = { name: this.formGroup.get('name').value, id: this.id }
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
    else { this.formValidation(this.formGroup); }

  }

  saveConfirmation() {
    const modelObject = {
      message: this.languageFile.default.App.Dashboard.Settings.Vendor.Create.ConfirmationDialog.Message,
      buttonOne: this.languageFile.default.App.Dashboard.Settings.Vendor.Create.ConfirmationDialog.Yes,
      buttonTwo: this.languageFile.default.App.Dashboard.Settings.Vendor.Create.ConfirmationDialog.No
    }
    const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
    dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.saveFunction(); } });
  }

  saveFunction() {
    const model = this.prepareModel();
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.businessPartnerController + "Save";
    this._dataService.add<any>(actionUrl, model)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data !== null) {
          if (!data.isError) {
            if(this.id > 0){
              this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
            }else{
              this.notificationService.sucess();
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

  prepareModel() {
    const model = this.formGroup.getRawValue();

    model.stateId = Number(model.stateId);
    model.suburbId = Number(model.suburbId);

    return model;
  }

  bindData() {

    if (this.isView) {
      this.formGroup.disable();
    }
    this.formGroup.patchValue(this.model);

    if (this.statesList) {
      this.formGroup.get('stateId').patchValue(this.model.stateId.toString());

    }

    if (this.model.suburbId) {
      this.getSuburbsByStateId();
    }

  }

  getSuburbsByStateId(suburbId = null) {

    const stateId = this.formGroup.get('stateId').value;

    this.suburbs = [];

    if (stateId > 0) {
      this.blockUIService.startBlockUILoader();
      const endpointUrl: string = this.configService.restServerURL + this.configService.referenceData;
      this._dataService.getAllByGetWithJson<any>(endpointUrl, [{ TypeId: ReferenceDataTypes.SUBURB, FilterId: stateId }])
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!data.isError && data.returnObject !== null) {
              this.allSuburbs = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.SUBURB }) as IReferenceData[], 'name');
              this.suburbs = this.allSuburbs;

              if (this.id > 0) {
                this.formGroup.get('suburbId').patchValue(this.model.suburbId.toString());
              }

            }
          }
          else { this.notificationService.error(null); }
        }, () => { this.notificationService.error(null); });
    }
  }

  handleFilterSuburb(value) {
    this.suburbs = this.allSuburbs.filter((s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1);
  }

  clear() {

    this.formGroup.reset();

  }

  setCurrencySymbol(value, formControl: string) {
    if (value) {
      let integerRegex = '^[0-9]*$';
      let finalValue;
      let valueWithoutCurrency = value.replaceAll('$', '');
      let valueWithoutComma = valueWithoutCurrency.replaceAll(',', '');
      if (valueWithoutComma.match(integerRegex) !== null) {
        finalValue = (valueWithoutComma.replaceAll(',', '')).length > 7 ? value : formatCurrency(+Number(valueWithoutComma), 'en-US', '$', 'AUD', '1.0');
      } else {
        finalValue = value.slice(0, -1);
      }
      formControl === "hourlyRate" ? this.formGroup.controls.hourlyRate.setValue(finalValue.replaceAll(',', '')) :
        this.formGroup.controls.hourlyRate.setValue(finalValue.replaceAll(',', ''));
    }
  }

  omit_special_char(event) {
    return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
  }

}
