import { Component, Input, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { ClientFilesAddDialogComponent } from '../add-dialog/client-files-add-dialog.component';
import { ActivatedRoute, Router } from '@angular/router';
import * as _ from 'underscore';
import { adjustDateForTimeOffset } from 'src/shared/utilities/helpers/date-helper';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'client-files-landing-component',
    templateUrl: './client-files-landing.component.html'
})

export class ClientFilesLandingComponent implements OnInit {

    @Input() clientId: number = 0;
    @Input() clientData: any;
    
    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public data: any;
    public formStatus = [{ name: 'Active', isActive: true }, { name: 'Inactive', isActive: false }];
    public globalSearchPlaceholder = '';

    private languageFileObject: any;

    constructor(public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private route: ActivatedRoute
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private addressAddDialogBox: MatDialog
        , private router: Router) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.languageFileObject = configService.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientFiles.join(', ');
    }

    ngOnInit(): void {
        this.retrieveClientFiles();
    }

    retrieveClientFiles() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientFileController + 'GetClientFiles';
        const params: any = { clientId: this.clientId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject;
                        _.each(this.data, function (obj) {
                            obj.createdDate = adjustDateForTimeOffset(new Date(obj.createdDate));
                        });
                        this.gridData = process(this.data, this.state);
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.data, this.state);
    }

    openDialog(dataItem : any = null, eventVal: any = null): void {
        // if(eventVal.columnIndex !== 4) {
            const dialogRef = this.addressAddDialogBox.open(
                ClientFilesAddDialogComponent,
                {
                  data: { clientId: this.clientId, dataItem: dataItem },
                  width: '48%',
                  height: '100%',
                  panelClass: ['custom-dialog-wrapper','responsive-dialog'],
                  position: { right: '0', top: '0' }
                }
              );
      
              dialogRef.componentInstance.onAdd.subscribe((result) => {
                  this.retrieveClientFiles();
                  dialogRef.close();
              });
        // }
        
    }
    

    removeFile(id) {
        const model = { 'id': id };
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientFileController + 'RemoveClientFileById';
        this._dataService.add<any>(actionUrl, id)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError)  {
                            const notificationData = {
                                customDisplayMsg: 'Successfully Deleted.',
                                title: 'Success'
                              };
                        this.notificationService.sucess(notificationData);
                        this.retrieveClientFiles();
                    }
                    else { this.notificationService.error(null); }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    openDialogEdit(dataItem = null) {
        if (dataItem != null) {
                
                    const url = this.router.serializeUrl(this.router.createUrlTree([dataItem.fileUrl]));
                    window.open(dataItem.fileUrl, '_blank');
                
                return;
            
           
        }
     
    }   

    searchFilter(event) {
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
    
        if (event.length > 0) {
            this.state.filter.logic = 'or';
            
        
            this.state.filter.filters = [
                {
                    field: "fileName",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "createdUser",
                    value: event,
                    operator: "contains"
                }
            ];
        }
    
        
        this.gridData = process(this.data, this.state);
    }
}