import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';

@Component({
  selector: 'app-upload-history-dialog',
  templateUrl: './upload-history-dialog.component.html',
  styleUrls: ['./upload-history-dialog.component.scss']
})
export class UploadHistoryDialogComponent implements OnInit {

  public employeeItemId: number;

  public gridData: GridDataResult;
  model: any = {};

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  constructor(public dialog: MatDialogRef<UploadHistoryDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
    private storageUser: StorageUserDetailsHandlerService, public _paginationService: PaginationConfigService) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData() {
    this.getHistoryList();
  }

  getHistoryList() {

    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.employeeItemController + this.configService.getEmployeeItemDocumentApprovalHistory;
    const params: any = {
      id: this.employeeItemId
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.model = data.returnObject;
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

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.gridData = process(this.model, this.state);
  }

  viewDocument(fileUrl){
    if (!_.isEmpty(fileUrl)) {
      window.open(fileUrl, '_blank');
    }
  }

}
