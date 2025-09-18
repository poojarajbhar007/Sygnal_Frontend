import * as _ from 'underscore';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { DateAdapter } from '@angular/material/core';
import { DateFormat } from '../../../../../../../shared/constants/constant';


@Component({
  selector: 'app-hcp-fee-manage',
  templateUrl: './hcp-fee-manage.component.html',
  styleUrls: ['./hcp-fee-manage.component.scss']
})
export class HcpFeeManageComponent implements OnInit {

  @Output() showHcpFeeManageView = new EventEmitter<boolean>();
  @Input('hcpHeaderId') hcpHeaderId: number;
  @Input('hcpFeeId') hcpFeeId: number;
  isEditView: boolean = false;
  currentHcpFee: any = {};

  hcpFeeFormGroup: UntypedFormGroup;
  private formControlNames = ['feeStartDay', 'terminationNoticePeriod', 'exitFee'];
  hcpFeeTypes: LookupDetails[];
  public minDate: Date = new Date();

  models: any = [];

  public formGroup: UntypedFormGroup;
  private editedRowIndex: number;

  constructor(private _dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
      private formHandlerService: FormHandlerService,
      private dateAdapter: DateAdapter<Date>) {
      this.dateAdapter.setLocale(DateFormat);
  }

  ngOnInit(): void {
    this.initializeFormControls();
    this.getReferenceData();
    this.setupGridData();
    if (this.hcpFeeId && this.hcpFeeId > 0)
      this.getHcpFee();
  }

  private initializeFormControls() {
    this.hcpFeeFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.hcpFeeFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.enableControlls(this.hcpFeeId ? false : true);
  }

  getReferenceData() {
    var cdcReferenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (cdcReferenceData && cdcReferenceData !== null) {
      var refDataHcpFeeTypes = _.sortBy(_.where(cdcReferenceData, { typeId: ReferenceDataTypes.HCP_FEE_TYPES }) as IReferenceData[], 'name');
      this.hcpFeeTypes = refDataHcpFeeTypes;
    }
  }

  setupGridData() {

    _.each(this.hcpFeeTypes, function (feeType, i) {
      this.models.push([]);
    }, this);

  }

  getHcpFee() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.hcpController + this.configService.getHcpFee;
    const params: any = {
      "id": this.hcpFeeId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.currentHcpFee = data.returnObject;
            this.hcpFeeFormGroup.patchValue(this.currentHcpFee);
            this.models = [];
            _.each(this.hcpFeeTypes, function (feeType, i) {
              this.models.push(this.currentHcpFee.hcpFeeHeaderDetails.filter(x => x.hcpFeeTypeId == feeType.value * 1));
            }, this);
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

  saveHcpFee() {
    this.formHandlerService.formValidation(this.hcpFeeFormGroup);
    if (!this.hcpFeeFormGroup.invalid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.hcpController + this.configService.saveHcpFee;

      let formValues: any = this.hcpFeeFormGroup.getRawValue();
      let hcpFeeHeader: any = JSON.parse(JSON.stringify(this.currentHcpFee));
      hcpFeeHeader.feeStartDay = formValues.feeStartDay;
      hcpFeeHeader.terminationNoticePeriod = formValues.terminationNoticePeriod;
      hcpFeeHeader.exitFee = formValues.exitFee;
      hcpFeeHeader.hcpHeaderId = this.hcpHeaderId;
      hcpFeeHeader.hcpFeeHeaderDetails = [];
      _.each(this.models, function (hcpFeeHeaderDetails, i) {
        if(hcpFeeHeaderDetails.length > 0){
          _.each(hcpFeeHeaderDetails, function (hcpFeeHeaderDetail, i) {
            
            hcpFeeHeader.hcpFeeHeaderDetails.push(hcpFeeHeaderDetail);
          }, this);
        }
      }, this);

      this._dataService.getAllByPost<any>(actionUrl, hcpFeeHeader)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.currentHcpFee = data.returnObject;
              this.hcpFeeId = this.currentHcpFee.id;
              this.hcpFeeFormGroup.patchValue(this.currentHcpFee);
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

  editView(setEditView: boolean) {
    this.isEditView = setEditView;
    this.enableControlls(setEditView);
  }

  enableControlls(isEnable: boolean) {

    isEnable ? this.hcpFeeFormGroup.enable() : this.hcpFeeFormGroup.disable();

    if(this.hcpFeeId){
      this.hcpFeeFormGroup.get('feeStartDay').disable();
    }
  }

  navigateToPreviousStage() {
    if (this.isEditView) {
      this.isEditView = false;
    }
    else
      this.showHcpFeeManageView.emit(false);
  }

  public addHandler({ sender }, hcpFeeTypeId) {
    this.closeEditor(sender);
    this.formGroup = new UntypedFormGroup({
      'hcpFeeTypeId': new UntypedFormControl(hcpFeeTypeId),
      'description': new UntypedFormControl('', Validators.required),
      'fortnightlyFee': new UntypedFormControl(0, Validators.required)
    });

    sender.addRow(this.formGroup);
  }

  public editHandler({ sender, rowIndex, dataItem }) {
    this.closeEditor(sender);
    this.formGroup = new UntypedFormGroup({
      'hcpFeeTypeId': new UntypedFormControl(dataItem.hcpFeeTypeId),
      'description': new UntypedFormControl(dataItem.description, Validators.required),
      'fortnightlyFee': new UntypedFormControl(dataItem.fortnightlyFee, Validators.required)
    });

    this.editedRowIndex = rowIndex;

    sender.editRow(rowIndex, this.formGroup);
  }

  public cancelHandler({ sender, rowIndex }) {
    this.closeEditor(sender, rowIndex);
  }

  public saveHandler({ sender, rowIndex, formGroup, isNew }, dataIndex) {
    const item = formGroup.getRawValue();
    if (isNew) {
      this.models[dataIndex].push(item);
    }
    else {
      this.models[dataIndex][rowIndex] = item;
    }
    sender.closeRow(rowIndex);
  }

  public removeHandler({ dataItem }, dataIndex) {
    const index: number = this.models[dataIndex].indexOf(dataItem);
    if (index !== -1) {
      this.models[dataIndex].splice(index, 1);
      this.models[dataIndex].forEach((item, i) => { item['RowIndex'] = i + 1; })
    }
  }

  private closeEditor(grid, rowIndex = this.editedRowIndex) {
    grid.closeRow(rowIndex);
    this.editedRowIndex = undefined;
    this.formGroup = undefined;
  }

}
