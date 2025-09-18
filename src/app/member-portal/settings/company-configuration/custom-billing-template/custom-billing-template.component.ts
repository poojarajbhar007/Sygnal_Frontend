import { Component, Input, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { CreateCustomBillingTemplateComponent } from './create-custom-billing-template/create-custom-billing-template.component';
import { SetDefaultTemplateComponent } from './set-default-template/set-default-template.component';
import { ActivatedRoute, Router } from '@angular/router';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { DataService } from 'src/shared/services/global/data.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { State, process } from '@progress/kendo-data-query';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { finalize, map, switchMap } from "rxjs/operators";
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';

@Component({
  selector: 'app-custom-billing-template',
  templateUrl: './custom-billing-template.component.html',
  styleUrls: ['./custom-billing-template.component.scss']
})
export class CustomBillingTemplateComponent implements OnInit {

  public gridData: GridDataResult;
  public state: State;
  public paginationConfig: PagerSettings;
  public filterCriterion: any = {};
  public referenceData: any;
  public isConfigureCompanySettings: boolean;
  public isManageConfigureCompanySettings: boolean;
  public statusFilter: any[] = [{ text: 'Active', isActive: true }, { text: 'Retired', isActive: false}] ;
  @Input() privateLabel;
  @Input() iCareLabel;
  @Input() agedCareLabel;
  @Input() ndisLabel;

  constructor(private dialog: MatDialog,
    private router: Router,
    public _paginationService: PaginationConfigService,
    private configService: Configuration,
    private _dataService: DataService,
    private blockUIService: UILoaderService,
    private notificationService: NotificationHandlerService,
    private route: ActivatedRoute) {
    this.state = _paginationService.state;
    this.paginationConfig = _paginationService.paginationConfig;

  }
  ngOnInit(): void {
    this.referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    this.GetAllBillingTemplates();
  }

  openDialogCreateCustomBillingTemplate(dataItem: any = null, eventVal: any = null): void {
    const dialogRef = this.dialog.open(CreateCustomBillingTemplateComponent, {
      data: {
        referenceData: this.referenceData,
        id: (dataItem) ? dataItem.id : 0,
        isCustom: (dataItem) ? dataItem.isCustom : true,
      },
      width: '48%',
      height: '100%',
      panelClass: ['custom-dialog-wrapper', 'side-popup'],
      position: { right: '0', top: '0' }
    });
    dialogRef.afterClosed().toPromise().then((result) => {
      if (result) {
        this.GetAllBillingTemplates();
      }
    });
  }

  openDialogSetDefaultTemplate(dataItem: any = null, eventVal: any = null): void {
    const dialogRef = this.dialog.open(SetDefaultTemplateComponent, {
      data: {
        referenceData: this.referenceData,
        privateLabel: this.privateLabel,
        iCareLabel: this.iCareLabel,
        agedCareLabel: this.agedCareLabel,
        ndisLabel: this.ndisLabel
      },
      width: '48%',
      height: '100%',
      panelClass: ['custom-dialog-wrapper', 'side-popup'],
      position: { right: '0', top: '0' }
    });
    dialogRef.afterClosed().toPromise().then((result) => {
      if (result) {
        this.GetAllBillingTemplates();
      }
    });
  }



  retireCustomBillingTemplateConfirmation(billingTemplate: any) {
    let modelObject = {
      message: "Are you sure you want to retire the custom billing template? Future published shifts from today onwards will be unpublished.",
      buttonOne: "Yes",
      buttonTwo: "No"
    }
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
    dialogRef.afterClosed().toPromise().then((res) => {
      if (res) {
        this.retireCustomBillingTemplate(billingTemplate);
      }
    });
  }

  retireCustomBillingTemplate(item: any) {

    this.blockUIService.startBlockUILoader();
    const url = this.configService.companyConfigurationController + "RetireCustomBillingTemplate";

    this._dataService.add<any>(url, item)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {        
            this.GetAllBillingTemplates();
            this.notificationService.sucess({ customDisplayMsg: "Billing Template Succesfully Retired.", title: "Success" });
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
        }
      },
        error => () => {
          console.log('error');
          this.notificationService.error(null);
        });
  }


  GetAllBillingTemplates() {
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.companyConfigurationController + this.configService.getAllBillingTemplates;
    let params: any = {
      skip: this.state.skip,
      take: this.state.take,
      ...this.state
    
    }
    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {

          if (!data.isError) {
             this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total }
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

  public onCellClick(event: any): void {

  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.GetAllBillingTemplates();
  }
}
