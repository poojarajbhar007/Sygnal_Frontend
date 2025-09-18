import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import { SubsidyFormType } from '../../models/subsidy-form-type';
import { SubsidyFormUpdateComponent } from '../subsidy-form-update/subsidy-form-update.component';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';

@Component({
  selector: 'app-subsidy-rates-edit',
  templateUrl: './subsidy-rates-edit.component.html',
  styleUrls: ['./subsidy-rates-edit.component.scss']
})
export class SubsidyRatesEditComponent implements OnInit {

  public groupCode;
  public selectedTabIndex = 0;
  private submitCallback;

  private rawData = [];
  private readonly approvedStatus = 46;
  private readonly scheduledStatus = 47;
  private readonly expiredStatus = 48;

  public approvedData = [];
  public scheduledData = [];
  public expiredData = [];

  public ratesSubsidyType = SubsidyFormType.Rate;
  public schedulesSubsidyType = SubsidyFormType.Schedule;
  public historySubsidyType = SubsidyFormType.History;
  public baseUrl = '';

  public hasManageSubsidyAccess = false;

  @ViewChild('rates') subsidyRateForm: SubsidyFormUpdateComponent;
  @ViewChild('schedules') subsidySchedulesForm: SubsidyFormUpdateComponent;
  @ViewChild('subsidyGroup') subsidyGroup;

  constructor(public dialogRef: MatDialogRef<SubsidyRatesEditComponent>
    , @Inject(MAT_DIALOG_DATA) public data: any
    , private _dataService: DataService
    , private configService: Configuration
    , private notificationService: NotificationHandlerService
    , private blockUIService: UILoaderService
    , private permissionsService: NgxPermissionsService) {

    this.groupCode = data.groupCode;
    this.submitCallback = data.submitCallback;
    this.baseUrl = this.configService.subsidySupplementController;
  }

  ngOnInit(): void {
    this.loadDetails();
    this.permissionsService.hasPermission(PermissionList.ManageSubsidyManagement).then((success) => {
      this.hasManageSubsidyAccess = success;
    });
  }

  loadDetails() {
    this.blockUIService.startBlockUILoader();
    var params: any = { groupCode: this.groupCode };
    this._dataService.getAllByGet<any>(this.baseUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null && !data.isError && !_.isEmpty(data.returnObject)) {
          this.rawData = data.returnObject;
          this.processData();
        }
      },
        error => () => {
          console.error('error');
          this.notificationService.error(null);
        });
  }

  public processData() {
    this.approvedData = this.rawData.filter(s => s.statusId === this.approvedStatus);
    this.scheduledData = this.rawData.filter(s => s.statusId === this.scheduledStatus);
    this.expiredData = this.rawData.filter(s => s.statusId === this.expiredStatus);
  }

  closeDialog() {
    this.dialogRef.close();
  }
  
  getSubmitCallBack(formType: SubsidyFormType, requestObj: any) {
    if (formType == SubsidyFormType.Schedule && this.scheduledData.length == 0)
      return this.onPostCreateSubmit(requestObj);
    else
      return this.onPostUpdateSubmit(requestObj);
  }

  onPostUpdateSubmit(requestObj) {
    this._dataService.put<any>(this.baseUrl, requestObj)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.notificationService.sucess();
            if (!!this.submitCallback) {
              this.submitCallback(true);
            }
            this.dialogRef.close();
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
        }
      },
        error => () => {
          console.error('error');
          this.notificationService.error(null);
        });
  }

  onPostCreateSubmit(requestObj) {
    this._dataService.add<any>(this.baseUrl, requestObj)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.notificationService.sucess();
            if (!!this.submitCallback) {
              this.submitCallback(true);
            }
            this.dialogRef.close();
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
        }
      },
        error => () => {
          console.error('error');
          this.notificationService.error(null);
        });
  }

  onSubmit() {
    const selectedTab = this.subsidyGroup.selectedIndex;
    if (selectedTab === 0) {
      this.subsidyRateForm.triggerFormSubmit();
    }
    if (selectedTab === 1) {
      this.subsidySchedulesForm.triggerFormSubmit();
    }
  }

  onClear(){
    const selectedTab = this.subsidyGroup.selectedIndex;
    if (selectedTab === 0) {
      this.subsidyRateForm.triggerFormClear();
    }
    if (selectedTab === 1) {
      this.subsidySchedulesForm.triggerFormClear();
    }
  }

  onTabChanged(event) {
    this.selectedTabIndex = event.index;
  }
}
