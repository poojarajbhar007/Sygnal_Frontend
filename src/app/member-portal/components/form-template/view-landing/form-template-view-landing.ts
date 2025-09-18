import { Component, Input, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { Location } from '@angular/common';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { finalize } from 'rxjs/operators';

@Component({
    selector: 'form-template-view-landing',
    templateUrl: './form-template-view-landing.component.html'
})

export class FormTemplateViewLandingComponent implements OnInit {

    @Input() formHeaderId: number;
    @Input() formHeaderAnswerId: number;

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
        , public paginationService: PaginationConfigService
        , private location: Location) {
        this.paginationConfig = this.paginationService.updatePagination();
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
                        this.gridData = process(this.dataList, this.state);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });

    }

    navigate(id = '', isView = true) {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['./dashboard/form-builder/form-template/form-template-create', (id === '') ? { formHeaderId: this.formHeaderId } : { formHeaderId: this.formHeaderId, id: id, isView: isView }])
        );
        window.open(url, '_blank');
    }

    navigateToBack() { this.location.back(); }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.dataList, this.state);
    }
}