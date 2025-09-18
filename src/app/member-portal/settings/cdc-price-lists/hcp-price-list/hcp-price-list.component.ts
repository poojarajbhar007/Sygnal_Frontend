import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-hcp-price-list',
  templateUrl: './hcp-price-list.component.html',
  styleUrls: ['./hcp-price-list.component.scss']
})
export class HcpPriceListComponent implements OnInit {

  public gridData: GridDataResult;
  model: any = {};

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  currentHcpId: number;
  showHcpManageView: boolean = false;
  showHcpFeesView: boolean = false;
  
  constructor(private router: Router,
    private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private storageUser: StorageUserDetailsHandlerService,
    public _paginationService: PaginationConfigService,
    private route: ActivatedRoute,
    private permissionsService: NgxPermissionsService) {

    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
  }

  ngOnInit(): void {
    this.loadData(); 
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.gridData = process(this.model, this.state);
  }
  
  public navigateToLink(id?: number) {
    this.showHcpFeesView = false;
    this.showHcpManageView = true;
    this.currentHcpId = id;
  }

  public navigateToFees(id?: number) {
    this.showHcpFeesView = true;
    this.showHcpManageView = false;
    this.currentHcpId = id;
  }

  loadData() {
    this.getHcpPriceList();
  }

  getHcpPriceList() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.hcpController + this.configService.getHcpHeaders;
    const params: any = {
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

  onHcpBackAction(showHcpManageView: boolean) {
    this.showHcpManageView = showHcpManageView;
    this.loadData();
  }

  onHcpFeesBackAction(showHcpFeesView: boolean) {
    this.showHcpFeesView = showHcpFeesView;
    this.loadData();
  }

}

