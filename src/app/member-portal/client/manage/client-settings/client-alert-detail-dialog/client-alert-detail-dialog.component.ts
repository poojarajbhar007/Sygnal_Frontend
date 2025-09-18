import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import moment from 'moment';
import { finalize } from 'rxjs/operators';
import { Constants } from 'src/shared/constants/constant';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-client-alert-detail-dialog',
  templateUrl: './client-alert-detail-dialog.component.html',
  styleUrls: ['./client-alert-detail-dialog.component.scss']
})
export class ClientAlertDetailDialogComponent implements OnInit {

  private languageFile: any;
  public clientAlerData: any;
  public alertCreatedDate: any;
  public alertTime: any;

  constructor(public dialogRef: MatDialogRef<ClientAlertDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private blockUIService: UILoaderService,
    private configs: Configuration,
    private _dataService: DataService,
    private notificationService: NotificationHandlerService,
    public dialog: MatDialog) {
    this.languageFile = configs.languageFileObject;
  }

  ngOnInit(): void {
    this.getCLientAlert()
  }

  public getCLientAlert() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.clientController + this.configs.getAlertDetailsById;
    const params = {
      id: this.data.id,
      clientId: this.data.clientId
    }
    this._dataService.getAllByGet<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data !== null) {
          if (!data.isError) {
            const response = data.returnObject;
            if (response) {
              this.clientAlerData = response
              this.alertCreatedDate = moment.utc(data.returnObject.createdDate).local().format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT).toString();
              this.alertTime = moment.utc(data.returnObject.createdDate).local().format(Constants.TIME_FMT).toString();
            }
          }
          else { this.notificationService.error(data.messages[0].description); }
        }
      });
  }

  public retireClientAlert() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.clientController + this.configs.retireClientAlert;
    const params = {
      id: this.data.id,
      clientId: this.data.clientId
    }
    this._dataService.put<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data !== null) {
          if (!data.isError) {
            const response = data.returnObject;
            if (response) {
              this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
              this.dialogRef.close();
            }
          }
          else { this.notificationService.error(data.messages[0].description); }
        }
      });
  }
}
