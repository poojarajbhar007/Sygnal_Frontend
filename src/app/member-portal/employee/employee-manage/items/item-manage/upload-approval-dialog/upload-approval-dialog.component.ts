import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { EmployeeItem } from '../../../models/employee-item';

@Component({
  selector: 'app-upload-approval-dialog',
  templateUrl: './upload-approval-dialog.component.html',
  styleUrls: ['./upload-approval-dialog.component.scss']
})
export class UploadApprovalDialogComponent implements OnInit {

  public approvalForm: UntypedFormGroup;
  private formControlNames = ['comment'];
  public employeeItem: EmployeeItem;

  constructor(public dialog: MatDialogRef<UploadApprovalDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, private formsHandler: FormHandlerService) {

  }

  ngOnInit(): void {
    this.intializeComponents();
  }

  intializeComponents() {
    this.approvalForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.approvalForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);
  }

  approve() {
    this.approveReject(true);
  }

  reject() {
    this.approveReject(false);
  }

  approveReject(isApprove: boolean) {

    if (this.approvalForm.valid) {
      this.blockUIService.startBlockUILoader();
      this.employeeItem.isApproved = isApprove;
      this.employeeItem.comment = this.approvalForm.get('comment').value;

      const actionUrl = this.configService.employeeItemController + this.configService.approveEmployeeItem;

      this._dataService.getAllByPost<any>(actionUrl, this.employeeItem)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.notificationService.sucess( { customDisplayMsg: isApprove?"Successfully Approved": "Successfully Rejected", title: "Success"});
              this.dialog.close();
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

}
