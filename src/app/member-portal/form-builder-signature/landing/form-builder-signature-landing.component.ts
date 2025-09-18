import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize } from 'rxjs/operators';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { DatePipe } from '@angular/common'
import * as _ from 'underscore';
import { Constants } from '../../../../shared/constants/constant'

@Component({ templateUrl: './form-builder-signature-landing.component.html' })

export class FormBuilderSignatureLandingComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public data: any = [];
    public listFormCategory: any;
    public formCategoryListDropDown: any[] = Array();

    constructor(private route: ActivatedRoute
        , private router: Router
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private permissionsService: NgxPermissionsService
        , public datepipe: DatePipe) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.getReferenceData();
    }

    ngOnInit() { this.getData(); }

    getReferenceData() {
        const refernceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (refernceData && refernceData !== null) { this.listFormCategory = _.sortBy(_.where(refernceData, { typeId: ReferenceDataTypes.FORMCATEGORY }) as IReferenceData[], 'name'); }
        this.bindFormCategory();
    }

    bindFormCategory() {
        _.each(this.listFormCategory, function (item) {
            const obj = { 'formCategory': item.name, 'formCategoryName': item.name, 'formCategoryId': +item.value };
            this.formCategoryListDropDown.push(obj)
        }, this);
    }

    getData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderSignatureController + 'GetPendingSignatureFormHeaderAnswers';
        const params: any = {};
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject;
                        this.bind();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    bind() {
        this.data.map(x => x.formHeaderAnswerCreatedDate = this.datepipe.transform(new Date(x.formHeaderAnswerCreatedDate), Constants.DATE_TIME_FMT));
        this.gridData = process(this.data, this.state);
    }


    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.data, this.state);
    }

    navigate(formHeaderAnswerId, formHeaderId, userId) {
        this.router.navigate(['./dashboard/form-builder-signature/form-builder-signature-view', formHeaderAnswerId, formHeaderId, userId]);
        //const url = this.router.serializeUrl(
        //    this.router.createUrlTree(['./dashboard/form-builder-signature/form-builder-signature-view', formHeaderAnswerId, formHeaderId, userId])
        //);
        //window.open(url, '_blank');
    }

    navigateToBack() {
        this.router.navigate(['./dashboard/landing']);
    }

}