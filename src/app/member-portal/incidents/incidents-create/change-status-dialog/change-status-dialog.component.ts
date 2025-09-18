import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-change-status-dialog',
  templateUrl: './change-status-dialog.component.html',
  styleUrls: ['./change-status-dialog.component.scss']
})
export class ChangeStatusDialogComponent implements OnInit {

  public selectedStatus: any;
  public headerId: any;
  public changeStatusForm: UntypedFormGroup;
  public isClientDoc: any;
  public formHeaderid: any;
  private formControlNames = ['headerStatusId'];

  public headerStatusList: LookupDetails[];
  dialogRef: any;

  constructor(public dialog: MatDialogRef<ChangeStatusDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, private formsHandler: FormHandlerService) {

  }

  ngOnInit(): void {
    this.intializeComponents();
    if(this.selectedStatus && this.selectedStatus != 0)
      this.changeStatusForm.get('headerStatusId').patchValue(this.selectedStatus);
  }

  intializeComponents() {

    this.changeStatusForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.changeStatusForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);
  }

  getHeaderStatusList() {

    this.blockUIService.startBlockUILoader();
    const endpointUrl: string = this.configService.restServerURL + this.configService.referenceData;

    this._dataService.getAllByGetWithJson<any>(endpointUrl, [{ TypeId: ReferenceDataTypes.INCIDENT_HEADER_STATUS }])
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data !== null) {

          if (!data.isError && data.returnObject !== null) {

            this.headerStatusList = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.INCIDENT_HEADER_STATUS }) as IReferenceData[], 'name');
          }
        }
        else {
          this.notificationService.error(null);
        }
      }, () => { this.notificationService.error(null); });
  }

  changeStatus() {

    if (this.changeStatusForm.valid) {

      this.blockUIService.startBlockUILoader();
      var actionUrl;
      let payload: any = {};
      var changedStatusId = Number(this.changeStatusForm.get('headerStatusId').value);

      if (this.isClientDoc) {
        payload.id = this.formHeaderid;
        payload.ClientDocumentHeaderId = this.headerId;
        payload.clientDocumentHeaderStatusId = changedStatusId;
        actionUrl = this.configService.clientController + this.configService.changeClientDocumentStatus;
      }
      else {
        payload.id = 0;
        payload.headerId = this.headerId;
        payload.headerStatusId = changedStatusId;
        this.selectedStatus = payload.headerStatusId;
        actionUrl = this.configService.incidentHeaderStatusHistoryController;
      }

      this._dataService.getAllByPost<any>(actionUrl, payload)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!data.isError && data.returnObject !== null) {
              this.selectedStatus = changedStatusId;
              this.changeStatusForm.get('headerStatusId').patchValue(this.selectedStatus);
              this.notificationService.sucess();
              this.dialog.close(changedStatusId);
            }
          }
          else {
            this.notificationService.error(null);
          }
        }, () => { this.notificationService.error(null); this.dialog.close(); });

    }
    else {
      this.formsHandler.formValidation(this.changeStatusForm);
    }
  }

  closeDialog() { this.dialogRef.close(); }
}
