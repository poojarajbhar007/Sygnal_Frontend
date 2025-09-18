import { Component, OnInit } from '@angular/core';
import { AddClientAlertDialogComponent } from '../add-client-alert-dialog/add-client-alert-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { ClientAlertDetailDialogComponent } from '../client-alert-detail-dialog/client-alert-detail-dialog.component';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { State } from '@progress/kendo-data-query';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';

@Component({
  selector: 'app-client-alerts-landing',
  templateUrl: './client-alerts-landing.component.html',
  styleUrls: ['./client-alerts-landing.component.scss']
})
export class ClientAlertsLandingComponent implements OnInit {
  public gridData: GridDataResult = { data: [], total: 0 };
  public clientId: number = 0;
  public state: State = {
    skip: 0,
    take: 10
  };
  public paginationConfig: PagerSettings;
  constructor(private route: ActivatedRoute,
    private blockUIService: UILoaderService,
    private configs: Configuration,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    public _paginationService: PaginationConfigService,
    private dialog: MatDialog,) {
    this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
    this.state = _paginationService.state;
    this.paginationConfig = _paginationService.paginationConfig;
    this.state.filter.filters = [];
    this.state.filter.logic = 'and';
  }

  ngOnInit(): void {
    this.getAllAlerts();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.getAllAlerts();
  }
  public getAllAlerts() {
    this.blockUIService.startBlockUILoader();
    const url: string = this.configs.clientController + this.configs.getClientAlertsByClientId;
    const params = {
      clientId: this.clientId,
      ...this.state
    }

    this.dataService.getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
          if (data != null) {
              if (!data.isError) {
                  //Bind grid data
                  if (!_.isEmpty(data.returnObject)) {
                      this.gridData = {data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total}
                  }
              } else {
                  this.notificationService.error(null);
              }
          }
      },
      error => () => {
          this.blockUIService.stopBlockUILoader();
          console.log('error');
          this.notificationService.error(null);
      });
  }

  openDialogAddClientAlert() {
    const dialogRef = this.dialog.open(AddClientAlertDialogComponent, {
      width: "48%",
      height: "100%",
      data: {
        clientId: this.clientId
      },
      panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
      position: { right: "0", top: "0" },
    });
    dialogRef.afterClosed().subscribe(result => {
      this.getAllAlerts();
    });
  }

  openDetailDialog(event) {
    const lastColumnIndex = event.sender.columns.length - 1;
    const clickedColumnIndex = event.columnIndex;

    if (clickedColumnIndex === lastColumnIndex) {
      return;
    }
    if (event.columnIndex != 0) {
      const dialogRef = this.dialog.open(ClientAlertDetailDialogComponent, {
        width: "48%",
        height: "100%",
        data: {
          clientId: this.clientId,
          id: event.dataItem.id
        },
        panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
        position: { right: "0", top: "0" },
      });
      dialogRef.afterClosed().subscribe(result => {
        this.getAllAlerts();
      });
    }
  }

  openClientAlert(event) {
    const dialogRef = this.dialog.open(AddClientAlertDialogComponent, {
      width: "48%",
      height: "100%",
      data: {
        clientId: this.clientId,
        id: event
      },
      panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
      position: { right: "0", top: "0" },
    });
    dialogRef.afterClosed().subscribe(result => {
      this.getAllAlerts();
    });
  }

  deleteAlert(id: number) {
    const dialogRef = this.dialog.open(ClientAlertDetailDialogComponent, {
      width: "48%",
      height: "100%",
      data: {
        clientId: this.clientId,
        id: id
      },
      panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
      position: { right: "0", top: "0" },
    });
    dialogRef.afterClosed().subscribe(result => {
      this.getAllAlerts();
    });
  }
}
