import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSelectChange } from '@angular/material/select';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';

@Component({
  selector: 'app-cdc-services-dialog',
  templateUrl: './cdc-services-dialog.component.html',
  styleUrls: ['./cdc-services-dialog.component.scss']
})
export class CdcServicesDialogComponent implements OnInit {

  serviceId: number;
  currentService: any = {};
  days: any = [];
  public suppliers: any[];
  public serviceCategories: any[];
  public supplierServices: any[];
  public serviceShedules: any[];
  currentCdcGeneralHeaderService: any;
  public isNew: boolean = true;

  serviceFormGroup: UntypedFormGroup;
  private formControlNames = ['supplierId', 'supplierServiceCategoryId', 'supplierServiceId', 'supplierServiceScheduleId', 'fromTime', 'toTime', 'noOfUnits', 'serviceDetails'];

  constructor(private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    public dialog: MatDialogRef<CdcServicesDialogComponent>,
    private formHandlerService: FormHandlerService) { }

  ngOnInit(): void {
    this.initializeFormControls();
    this.getReferenceData();
  }

  private initializeFormControls() {
    this.serviceFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.serviceFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.enableControlls(this.serviceId ? false : true);
  }

  getReferenceData() {
    this.getDays();
    this.getSuppliers();
  }

  enableControlls(isEnable: boolean) {

    isEnable ? this.serviceFormGroup.enable() : this.serviceFormGroup.disable();
  }

  getSuppliers() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.supplierController + this.configService.getSuppliers;
    const params: any = {
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.suppliers = data.returnObject;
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

  getSupplierServices() {

    let supplierId = this.serviceFormGroup.get('supplierId').value;
    let supplierServiceCategoryId = this.serviceFormGroup.get('supplierServiceCategoryId').value;

    this.serviceFormGroup.get('supplierServiceId').patchValue("");
    this.serviceFormGroup.get('noOfUnits').patchValue("");
    this.serviceFormGroup.get('serviceDetails').patchValue("");
    this.serviceFormGroup.get('supplierServiceScheduleId').patchValue("");
    this.serviceFormGroup.get('fromTime').patchValue("");
    this.serviceFormGroup.get('toTime').patchValue("");
    
    if(!supplierId || !supplierServiceCategoryId)
      return;

    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.supplierController + this.configService.getSupplierServices;
    const params: any = {
      id : supplierId,
      supplierServiceCategoryId : supplierServiceCategoryId
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.supplierServices = data.returnObject;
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

  getDays() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.masterDataController + this.configService.getDays;
    const params: any = {
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.days = data.returnObject;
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

  supplierChange(event: MatSelectChange) {
    this.getSupplierServices();
  }

  supplierServiceCategoryChange(event: MatSelectChange) {
    this.getSupplierServices();
  }

  supplierServiceChange(event: MatSelectChange) {

    if(!event.value)
      return;

    this.serviceFormGroup.get('noOfUnits').patchValue(this.supplierServices.find(x => x.id == event.value).noOfUnits);
    this.serviceFormGroup.get('serviceDetails').patchValue(this.supplierServices.find(x => x.id == event.value).serviceDetails);
    this.serviceFormGroup.get('supplierServiceScheduleId').patchValue(this.supplierServices.find(x => x.id == event.value).supplierServiceScheduleId);
    this.serviceFormGroup.get('fromTime').patchValue(this.supplierServices.find(x => x.id == event.value).fromTime);
    this.serviceFormGroup.get('toTime').patchValue(this.supplierServices.find(x => x.id == event.value).toTime);
    this.serviceFormGroup.get('supplierServiceDays').patchValue(this.supplierServices.find(x => x.id == event.value).toTime);
    this.days.forEach(y => y.answerSelected = false);
    this.supplierServices.find(x => x.id == event.value).supplierServiceDays.forEach(y => this.days.find(z => z.id == y.daysId).answerSelected = true);
    
  }

  sheduleChange(event: MatSelectChange) {
    this.days.forEach(y => y.answerSelected = false);
    
    if (event.value == 1) {
        this.days.filter(x => x.id == 1 || x.id == 2 || x.id == 3 || x.id == 4 || x.id == 5).forEach(y => y.answerSelected = true);
    }
    else if (event.value == 2) {
      this.days.filter(x => x.id == 6 || x.id == 7).forEach(y => y.answerSelected = true);
    }
    else if (event.value == 3) {
      this.days.forEach(y => y.answerSelected = true);
    }
    else if (event.value == 4) {
      this.days.forEach(y => y.answerSelected = true);
    }
  }

  saveItem() {
    this.formHandlerService.formValidation(this.serviceFormGroup);

    if (this.serviceFormGroup.valid) {
      this.currentCdcGeneralHeaderService = this.serviceFormGroup.getRawValue();
      this.currentCdcGeneralHeaderService.supplierService = this.supplierServices.find(x => x.id == this.currentCdcGeneralHeaderService.supplierServiceId);
      this.currentCdcGeneralHeaderService.supplierService.supplierServiceCategory = {};
      this.currentCdcGeneralHeaderService.supplierService.supplierServiceCategory.id = this.currentCdcGeneralHeaderService.supplierServiceCategoryId;
      this.currentCdcGeneralHeaderService.supplierService.supplierServiceCategory.name = this.serviceCategories.find(x => x.value * 1 == this.currentCdcGeneralHeaderService.supplierServiceCategoryId).name;
      this.currentCdcGeneralHeaderService.frequency = 0;
      this.currentCdcGeneralHeaderService.supplier = this.suppliers.find(x => x.id == this.currentCdcGeneralHeaderService.supplierId);
      this.currentCdcGeneralHeaderService.annual = 0;
      this.currentCdcGeneralHeaderService.monthly = 0;
      
      this.dialog.close(this.currentCdcGeneralHeaderService);
    }
  }
}
