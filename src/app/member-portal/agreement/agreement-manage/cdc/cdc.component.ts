import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSelectChange } from '@angular/material/select';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { CdcServicesDialogComponent } from './cdc-services-dialog/cdc-services-dialog.component';
import { DateAdapter } from '@angular/material/core';
import { DateFormat } from '../../../../../shared/constants/constant';

@Component({
  selector: 'app-cdc',
  templateUrl: './cdc.component.html',
  styleUrls: ['./cdc.component.scss']
})
export class CdcComponent implements OnInit {

  @Input('formGroup') hcpFormGroup: UntypedFormGroup;
  @Input('userId') userId: number;

  private formControlNames = ['hcpHeaderId', 'careManagementLevel', 'purposeStatement', 'nextReviewDate', 'unspentPackageBalance', 'carriedForwardUnspentFunds', 'governmentSubsidy', 'subsidy1', 'subsidy2', 'subsidy3', 'customName', 'maritalStatusId', 'basicDailyCareFee', 'packageManagementFee', 'contingencyFee', 'paymentMethod'];
  public cdcGeneralHeader: any = {};
  hcpFeeTypes: any[];
  hcpHeaders: any[];
  currentHcpFeeHeaders: any[];
  currentHcpFeeHeaderDetails: any[];

  careManagementLevels: any[];
  governmentSubsidys: any[];
  subsidys1: any[];
  subsidys2: any[];
  subsidys3: any[];
  customNames: any[];
  basicDailyCareFees: any[];
  packageManagementFees: any[];
  contingencyFees: any[];
  paymentMethods: any[];

  yesNoOptions: any[];
  isViewMode: boolean = false;

  public minDate: Date = new Date();

  goalsModel: any = [];
  servicesModel: any = [];

  public serviceCategories: any[];
  public serviceShedules: any[];

  public formGroup: UntypedFormGroup;
  private editedRowIndex: number;

  public aggregates: any[] = [{ field: 'annual', aggregate: 'sum' }];

  constructor(private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private route: ActivatedRoute,
      public dialog: MatDialog,
      private dateAdapter: DateAdapter<Date>)
  {
      this.dateAdapter.setLocale(DateFormat);
  }

  ngOnInit(): void {

    this.initializeFormControls();
    this.getReferenceData();
    this.loadData();
  }

  loadData() {
    this.getHcpPriceList();
    this.getMaritalStatus();
    this.getHcpFeeTypes();
  }

  private initializeFormControls() {

    _.each(this.formControlNames, function (controlName, i) {
      this.hcpFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    for (let i = 1; i < 25; i++) {
      this.hcpFormGroup.addControl('annualValue' + i, new UntypedFormControl({ value: 0, disabled: false }, [Validators.required]));
      this.hcpFormGroup.addControl('monthlyValue' + i, new UntypedFormControl({ value: 0, disabled: true }));
    }

    //this.hcpFormGroup.get('monthlyValue').disable();
    //this.hcpFormGroup.get('monthlyValue').patchValue(0);

    this.hcpFormGroup.addControl('cdcGeneralHeader', new UntypedFormControl([]));

    this.hcpFormGroup.get('hcpHeaderId').patchValue(0);
    this.hcpFormGroup.get('careManagementLevel').patchValue(0);
    this.hcpFormGroup.get('governmentSubsidy').patchValue(0);
    this.hcpFormGroup.get('subsidy1').patchValue(0);
    this.hcpFormGroup.get('subsidy2').patchValue(0);
    this.hcpFormGroup.get('subsidy3').patchValue(0);
    this.hcpFormGroup.get('customName').patchValue(0);
    this.hcpFormGroup.get('maritalStatusId').patchValue(0);
    this.hcpFormGroup.get('basicDailyCareFee').patchValue(0);
    this.hcpFormGroup.get('packageManagementFee').patchValue(0);
    this.hcpFormGroup.get('contingencyFee').patchValue(0);
    this.hcpFormGroup.get('paymentMethod').patchValue(0);
    this.hcpFormGroup.get('unspentPackageBalance').patchValue('');

    this.hcpFormGroup.get('maritalStatusId').disable();
    this.hcpFormGroup.get('annualValue1').disable();
    this.hcpFormGroup.get('annualValue3').disable();
    this.hcpFormGroup.get('annualValue4').disable();
    this.hcpFormGroup.get('annualValue5').disable();
    this.hcpFormGroup.get('annualValue6').disable();
    this.hcpFormGroup.get('annualValue7').disable();
    this.hcpFormGroup.get('annualValue20').disable();
    this.hcpFormGroup.get('annualValue21').disable();
  }

  getReferenceData() {
    var cdcReferenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (cdcReferenceData && cdcReferenceData !== null) {

      var refDataServiceCategories = _.sortBy(_.where(cdcReferenceData, { typeId: ReferenceDataTypes.SUPPLIER_SERVICE_CATEGORY }) as IReferenceData[], 'name');
      this.serviceCategories = refDataServiceCategories;

      var refDataServiceShedules = _.sortBy(_.where(cdcReferenceData, { typeId: ReferenceDataTypes.SUPPLIER_SERVICE_SCHEDULE }) as IReferenceData[], 'name');
      this.serviceShedules = refDataServiceShedules;

    }
  }

  getHcpPriceList() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.cdcController + this.configService.getHcpPriceList;
    const params: any = {
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.hcpHeaders = data.returnObject;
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

  getHcpFeeTypes() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.hcpController + this.configService.getHcpFeeTypes;
    const params: any = {
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.hcpFeeTypes = data.returnObject;            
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

  hcpPriceListChange(event: MatSelectChange) {

    if (event.value != "") {
      this.currentHcpFeeHeaders = this.hcpHeaders.find(x => x.id == event.value).hcpFeeHeaders;

      const now = new Date();

      let closest = null;
      let effectiveHcpFeeHeader: any = {};

      this.currentHcpFeeHeaders.forEach(function (d) {
        const date = new Date(d.feeStartDay);

        if (!closest || (date <= now && (date > new Date(closest) || date > closest))) {
          closest = d.feeStartDay;
          effectiveHcpFeeHeader = d;
        }
      });

      this.currentHcpFeeHeaderDetails = effectiveHcpFeeHeader.hcpFeeHeaderDetails;

      this.careManagementLevels = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.careManagement);
      this.governmentSubsidys = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.governmentSubsidy);
      this.subsidys1 = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.subsidy1);
      this.subsidys2 = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.subsidy2);
      this.subsidys3 = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.subsidy3);
      this.customNames = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.customName);
      this.basicDailyCareFees = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.basicDailyCareFees);
      this.packageManagementFees = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.packageManagement);
      this.contingencyFees = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.contingency);
      this.paymentMethods = this.currentHcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == HcpFeeType.paymentMethod);
    }
    else {
      this.currentHcpFeeHeaders = [];
      this.currentHcpFeeHeaderDetails = [];
      
      this.careManagementLevels = [];
      this.governmentSubsidys = [];
      this.subsidys1 = [];
      this.subsidys2 = [];
      this.subsidys3 = [];
      this.customNames = [];
      this.basicDailyCareFees = [];
      this.packageManagementFees = [];
      this.contingencyFees = [];
      this.paymentMethods = [];
    }

  }

  getMaritalStatus() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.cdcController + this.configService.getMaritalStatus;
    const params: any = {
      "userId": this.userId ? this.userId : 0,
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.hcpFormGroup.get('maritalStatusId').patchValue(data.returnObject.name);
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

  unspentPackageBalanceChange(event: MatSelectChange) {
    this.hcpFormGroup.get('annualValue1').patchValue(0);
    if(event.value == true){
      this.hcpFormGroup.get('annualValue1').enable();
    }
    else{
      this.hcpFormGroup.get('annualValue1').disable();
    }
  }

  feeHeaderDetailChange(event: MatSelectChange, feeType: number, hcpFeeHeaderDetailList: any, fortnightlyFeeElement: string, monthlyFeeElement: string) {

    let fortnightlyFee = event.value == 0 ? 0 : hcpFeeHeaderDetailList.find(x => x.id == event.value).fortnightlyFee;

    let monthlyFee = fortnightlyFee / 12;
    
    if(fortnightlyFeeElement)
      this.hcpFormGroup.get(fortnightlyFeeElement).patchValue(fortnightlyFee.toFixed(2));

    if(monthlyFeeElement)
      this.hcpFormGroup.get(monthlyFeeElement).patchValue(monthlyFee.toFixed(2));

  }

  calculateMonthlyValue(event) {
    let element = event.srcElement.nextElementSibling;
  }

  public addHandler({ sender }, isServiceGrid: boolean) {
    if (isServiceGrid) {
      this.openServiceDialog(true, null);
    }
    else {
      this.closeEditor(sender);
      this.formGroup = new UntypedFormGroup({
        'consumerGoal': new UntypedFormControl('', Validators.required),
        'resourceRequired': new UntypedFormControl('', Validators.required)
      });

      sender.addRow(this.formGroup);
    }
  }

  public editHandler({ sender, rowIndex, dataItem }, isServiceGrid: boolean) {
    if (isServiceGrid) {
      this.openServiceDialog(false, dataItem);
    }
    else {
      this.closeEditor(sender);
      this.formGroup = new UntypedFormGroup({
        'consumerGoal': new UntypedFormControl(dataItem.consumerGoal, Validators.required),
        'resourceRequired': new UntypedFormControl(dataItem.resourceRequired, Validators.required)
      });

      this.editedRowIndex = rowIndex;

      sender.editRow(rowIndex, this.formGroup);
    }

  }

  public cancelHandler({ sender, rowIndex }) {
    this.closeEditor(sender, rowIndex);
  }

  public saveHandler({ sender, rowIndex, formGroup, isNew }) {
    const item = formGroup.getRawValue();
    if (isNew) { this.goalsModel.push(item); }
    else { this.goalsModel[rowIndex] = item; }
    sender.closeRow(rowIndex);
  }

  public removeHandler({ sender, dataItem, rowIndex }, isServiceGrid: boolean) {
    if (isServiceGrid) {
      this.servicesModel.splice(rowIndex, 1);
      sender.cancelCell();
    }
    else {
      const index: number = this.goalsModel.indexOf(dataItem);
      if (index !== -1) {
        this.goalsModel.splice(index, 1);
        this.goalsModel.forEach((item, i) => { item['RowIndex'] = i + 1; })
      }
    }

  }

  private closeEditor(grid, rowIndex = this.editedRowIndex) {
    grid.closeRow(rowIndex);
    this.editedRowIndex = undefined;
    this.formGroup = undefined;
  }

  openServiceDialog(isNew: boolean, dataItem: any) {
    const dialogRef = this.dialog.open(CdcServicesDialogComponent);
    if (!isNew) {
      dialogRef.componentInstance.currentCdcGeneralHeaderService = dataItem;
    }
    dialogRef.componentInstance.isNew = isNew;
    dialogRef.componentInstance.serviceCategories = this.serviceCategories;
    dialogRef.componentInstance.serviceShedules = this.serviceShedules;

    dialogRef.afterClosed().subscribe(result => {

      if (result !== true) {
        let item: any = {};
        item = result;
        item.cdcGeneralHeaderId = typeof this.cdcGeneralHeader.id == "number" ? this.cdcGeneralHeader.id : parseInt(this.cdcGeneralHeader.id);

        if (isNew) {
          this.servicesModel.unshift(item);
        }
        else {
          Object.assign(dataItem, item);
        }
      }

    });
  }

}

export const HcpFeeType = {
  packageManagement: 1,
  careManagement: 2,
  subsidy1: 3,
  subsidy2: 4,
  subsidy3: 5,
  customName: 6,
  contingency: 7,
  hCPMisc: 8,
  paymentMethod: 9,
  basicDailyCareFees: 10,
  governmentSubsidy: 11
}
