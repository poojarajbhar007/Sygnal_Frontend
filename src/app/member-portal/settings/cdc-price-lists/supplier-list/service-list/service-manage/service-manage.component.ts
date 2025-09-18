import * as _ from 'underscore';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { convertTimeToDateObj } from 'src/shared/utilities/helpers/date-helper';
import { MatSelectChange } from '@angular/material/select';

@Component({
  selector: 'app-service-manage',
  templateUrl: './service-manage.component.html',
  styleUrls: ['./service-manage.component.scss']
})
export class ServiceManageComponent implements OnInit {

  @Output() showServiceManageView = new EventEmitter<boolean>();
  @Input('supplierId') supplierId: number;
  @Input('serviceId') serviceId: number;
  isEditView: boolean = false;
  currentService: any = {};
  days: any = [];
  public serviceCategories: LookupDetails[];
  public serviceShedules: LookupDetails[];
  statusList: any[] = [{ value: true, name: "Active" },{ value: false, name: "Archived" }]

  serviceFormGroup: UntypedFormGroup;
  private formControlNames = ['name', 'supplierServiceCategoryId', 'supplierServiceScheduleId', 'sku', 'fromTime', 'toTime', 'noOfUnits', 'serviceDetails', 'isActive'];

  public gridData: GridDataResult;
  model: any = [];

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  public formGroup: UntypedFormGroup;
  private editedRowIndex: number;
  minDate: Date = new Date();

  constructor(private _dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private formHandlerService: FormHandlerService,
    public _paginationService: PaginationConfigService) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
  }

  ngOnInit(): void {
    this.initializeFormControls();
    this.getReferenceData();
    if (this.supplierId && this.supplierId > 0 && this.serviceId && this.serviceId > 0)
      this.getSupplierService();
  }

  private initializeFormControls() {
    this.serviceFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      if (controlName == 'isActive')
        this.serviceFormGroup.addControl(controlName, new UntypedFormControl(true));
      else
        this.serviceFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.enableControlls(this.serviceId ? false : true);
  }

  getReferenceData() {
    var cdcReferenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (cdcReferenceData && cdcReferenceData !== null) {

      var refDataServiceCategories = _.sortBy(_.where(cdcReferenceData, { typeId: ReferenceDataTypes.SUPPLIER_SERVICE_CATEGORY }) as IReferenceData[], 'name');
      this.serviceCategories = refDataServiceCategories;

      var refDataServiceShedules = _.sortBy(_.where(cdcReferenceData, { typeId: ReferenceDataTypes.SUPPLIER_SERVICE_SCHEDULE }) as IReferenceData[], 'name');
      this.serviceShedules = refDataServiceShedules;

    }
    this.getDays();
  }

  getSupplierService() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.supplierController + this.configService.getSupplierService;
    const params: any = {
      "id": this.serviceId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.currentService = data.returnObject;
            this.currentService.fromTime = convertTimeToDateObj(this.currentService.fromTime);
            this.currentService.toTime = convertTimeToDateObj(this.currentService.toTime);
            this.serviceFormGroup.patchValue(this.currentService);
            this.days.forEach(y => {
              y.answerSelected = this.currentService.supplierServiceDays ? (this.currentService.supplierServiceDays.find(x => x.daysId == y.id) ? true : false) : false;
              this.serviceFormGroup.get('day-'+ y.id).patchValue(y.answerSelected);
            });

            this.model = this.currentService.supplierServicePrices;
            this.gridData = process(this.model, this.state);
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

            this.days.forEach(day => {
              if (this.supplierId && this.supplierId > 0 && this.serviceId && this.serviceId > 0)
                this.serviceFormGroup.addControl('day-' + day.id, new UntypedFormControl({ value: '', disabled: true }));
              else
                this.serviceFormGroup.addControl('day-' + day.id, new UntypedFormControl({ value: '', disabled: false }));

            });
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

  saveSupplierService() {
    this.formHandlerService.formValidation(this.serviceFormGroup);
    if (this.serviceFormGroup.valid) {
      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.supplierController + this.configService.saveSupplierService;

      let formValues: any = this.serviceFormGroup.getRawValue();
      let supplierService: any = JSON.parse(JSON.stringify(this.currentService));
      supplierService.supplierId = this.supplierId;
      supplierService.supplierServiceCategoryId = formValues.supplierServiceCategoryId;
      supplierService.supplierServiceScheduleId = formValues.supplierServiceScheduleId;
      
      supplierService.supplierServiceDays = [];
      this.days.forEach(y => {
        y.answerSelected = this.serviceFormGroup.get('day-'+ y.id).value;
        if(y.answerSelected){
          let supplierServiceDay: any = {};
          supplierServiceDay.supplierServiceId = supplierService.id ? supplierService.id : 0;
          supplierServiceDay.daysId = y.id;
          supplierService.supplierServiceDays.push(supplierServiceDay);
        }

      });
      
      supplierService.name = formValues.name;
      supplierService.sku = formValues.sku;
      supplierService.noOfUnits = formValues.noOfUnits;
      supplierService.fromTime = formValues.fromTime.toTimeString("HH:mm:ss").slice(0,8);
      supplierService.toTime = formValues.toTime.toTimeString("HH:mm:ss").slice(0,8);
      supplierService.serviceDetails = formValues.serviceDetails;
      supplierService.supplierServicePrices = this.model;
      supplierService.isActive = formValues.isActive;

      this._dataService.getAllByPost<any>(actionUrl, supplierService)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.currentService = data.returnObject;
              this.serviceId = this.currentService.id;
              this.currentService.fromTime = convertTimeToDateObj(this.currentService.fromTime);
              this.currentService.toTime = convertTimeToDateObj(this.currentService.toTime);
              this.serviceFormGroup.patchValue(this.currentService);
              this.model = this.currentService.supplierServicePrices;
              this.gridData = process(this.model, this.state);
              this.editView(false);

              this.notificationService.sucess(null);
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

    this.days.forEach(y => {
      this.serviceFormGroup.get('day-'+ y.id).patchValue(y.answerSelected);
    });
  }

  editView(setEditView: boolean) {
    this.isEditView = setEditView;
    this.enableControlls(setEditView);
  }

  enableControlls(isEnable: boolean) {

    isEnable ? this.serviceFormGroup.enable() : this.serviceFormGroup.disable();

    if (this.serviceId)
      this.serviceFormGroup.get('supplierServiceCategoryId').disable();
  }

  navigateToPreviousStage() {
    if (this.isEditView) {
      this.editView(false);
      this.getSupplierService();
    }
    else
      this.showServiceManageView.emit(false);
  }

  public onStateChange(state: DataStateChangeEvent) {
    this.state = state;
    this.gridData = process(this.model, this.state);
  }

  public addHandler({ sender }) {
    this.closeEditor(sender);
    this.formGroup = new UntypedFormGroup({
      'fromDay': new UntypedFormControl('', Validators.required),
      'price': new UntypedFormControl(0),
      'id': new UntypedFormControl(0),
      'isActive': new UntypedFormControl(true)
    });

    sender.addRow(this.formGroup);
  }

  public editHandler({ sender, rowIndex, dataItem }) {
    this.closeEditor(sender);
    this.formGroup = new UntypedFormGroup({
      'fromDay': dataItem.id == 0 ? new UntypedFormControl(new Date(dataItem.fromDay),Validators.required) : new UntypedFormControl({ value: new Date(dataItem.fromDay), disabled: true }),
      'price': dataItem.id == 0 ? new UntypedFormControl(dataItem.price,Validators.required) : new UntypedFormControl({ value: dataItem.price, disabled: true }),
      'id': new UntypedFormControl(dataItem.id),
      'isActive': new UntypedFormControl(dataItem.isActive)
    });

    this.editedRowIndex = rowIndex;

    sender.editRow(rowIndex, this.formGroup);
  }

  public cancelHandler({ sender, rowIndex }) {
    this.closeEditor(sender, rowIndex);
  }

  public saveHandler({ sender, rowIndex, formGroup, isNew }) {
    const item = formGroup.getRawValue();
    if (isNew) { this.model.push(item); }
    else { this.model[rowIndex] = item; }
    this.gridData = process(this.model, this.state);
    sender.closeRow(rowIndex);
  }

  public removeHandler({ dataItem }) {
    const index: number = this.model.indexOf(dataItem);
    if (index !== -1) {
      this.model.splice(index, 1);
      this.model.forEach((item, i) => { item['RowIndex'] = i + 1; })
    }
    this.gridData = process(this.model, this.state);
  }

  private closeEditor(grid, rowIndex = this.editedRowIndex) {
    grid.closeRow(rowIndex);
    this.editedRowIndex = undefined;
    this.formGroup = undefined;
  }

}
