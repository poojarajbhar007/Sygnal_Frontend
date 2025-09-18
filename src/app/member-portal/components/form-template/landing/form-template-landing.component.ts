import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';

@Component({
    selector: 'form-template-landing-component',
    templateUrl: './form-template-landing.component.html'
})

export class FormTemplateLandingComponent implements OnInit {

    public formHeaderId: number;
    public formHeaderName: string;

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;

    private dataList: [];

    constructor(private router: Router
        , private route: ActivatedRoute
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public paginationService: PaginationConfigService) {
        this.formHeaderId = this.route.snapshot.params['formHeaderId'] === undefined ? 0 : parseInt(this.route.snapshot.params['formHeaderId']);
        this.formHeaderName = this.route.snapshot.params['formHeaderName'] === undefined ? '' : this.route.snapshot.params['formHeaderName'];
        this.paginationConfig = this.paginationService.updatePagination();
        if (this.formHeaderId === 0) { this.navigateToBack(); }
    }

    ngOnInit() {
        this.retrieveData();
    }

    retrieveData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formTemplateController + 'GetAllFromHeaderTemplates';
        const params = { 'formHeaderId': this.formHeaderId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.dataList = data.returnObject;
                        _.each(this.dataList, function (obj) {
                            if(obj.isDefault == true)
                            {
                                obj.status = 'Default';
                               
                            }
                            else{
                                obj.status = '';
                            }
                        }); 
                        this.gridData = process(this.dataList, this.state);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });

    }

    navigate(id = '', isView = true) {
        this.router.navigate(['./dashboard/form-builder/form-template/form-template-create', (id === '') ? { formHeaderId: this.formHeaderId, formHeaderName: this.formHeaderName } : { formHeaderId: this.formHeaderId, formHeaderName: this.formHeaderName, id: id, isView: isView }]);
    }

    setDefault(dataItem:any) {
        _.each(this.dataList, function (obj) {
            if(dataItem.id == obj.id)
            {
                obj.status = 'Default';
               
            }
            else{
                obj.status = '';
            }
        }); 
        this.save(dataItem);       
    }
    
    save(listData:any) {
            this.blockUIService.startBlockUILoader();
            const model = listData;
            const actionUrl = this.configService.formTemplateController + "UpdateFormStatus";
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.notificationService.sucess(null);
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
    }

    navigateToBack() {
        this.router.navigate(['./dashboard/form-builder']);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.dataList, this.state);
    }

}