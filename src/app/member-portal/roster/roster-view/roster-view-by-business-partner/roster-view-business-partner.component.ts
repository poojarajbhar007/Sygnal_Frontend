import { ActivatedRoute, Router } from '@angular/router';
import { OnInit, Component, ViewChild } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, UntypedFormBuilder } from '@angular/forms';
import * as _ from 'underscore';
import * as _s from 'underscore.string';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import '@progress/kendo-date-math/tz/regions/Europe';
import '@progress/kendo-date-math/tz/regions/NorthAmerica';
import { filter, finalize } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { FiltrationCategory } from '../base-components/scheduler/constants';
import { Subject } from 'rxjs';

@Component({
    selector: 'roster-view-business-partner-view',
    templateUrl: './roster-view-business-partner.component.html'
})

export class RosterViewBusinessPartnerComponent implements OnInit {

    public rosterViewFormGroup: UntypedFormGroup;
    public businessPartnerList: any[];
    public originalBusinessPartnerList: any[];
    public filterCriterionExposedData: Subject<any> = new Subject();
    public totalNoOfRecords: Subject<number> = new Subject();
    public filterCriterion: any = { groupingId: [-1], clientId: [-1], subsidiaryId: [-1] };

    constructor(private route: ActivatedRoute, private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private formHandlerService: FormHandlerService, private formBuilder: UntypedFormBuilder,
        private rosterDialogComponent: MatDialog, private paginationService: PaginationConfigService,
        private notificationService: NotificationHandlerService, private _dataService: DataService
    ) { }

    public ngOnInit(): void {

        this.rosterViewFormGroup = new UntypedFormGroup({});
        this.rosterViewFormGroup.addControl('resourceId', new UntypedFormControl([-1]));

        this.loadInitialData();
    }

    loadInitialData() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "GetRosterFiltrationDetails";
        var params: any = {
            dataExposureCriterion: {
                isClientReferencedDataOn: false, isResourceReferencedDataOn: false, isSubsidiaryReferencedDataOn: false,
                isBusinessPartnerReferencedDataOn: true }
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.originalBusinessPartnerList = response.businessPartnerDetails;
                            this.totalNoOfRecords.next(this.originalBusinessPartnerList ? this.originalBusinessPartnerList.length : 0);
                            this.originalBusinessPartnerList.unshift({ userName: FiltrationCategory.all, userId: -1 });
                            this.businessPartnerList = this.originalBusinessPartnerList;
                        }
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    referenceDetailsRetrievalEvent(data: any) {
    }

    getFilteredEvents() {

        let filteredValues = this.rosterViewFormGroup.getRawValue();

        if (filteredValues) {

            let filteredValueBusinessPartnerDetails = _.filter(filteredValues['resourceId'], function (option) {
                return option === -1;
            });

            if (filteredValueBusinessPartnerDetails && filteredValueBusinessPartnerDetails.length > 0) {
                filteredValues['resourceId'] = [];
            }
        }
        filteredValues['clientId'] = [];
        filteredValues['subsidiaryId'] = [];
        this.filterCriterionExposedData.next(filteredValues);
    }

    resetFiltrationParams() {
        this.rosterViewFormGroup.get('resourceId').setValue([-1]);
        this.filterCriterion = { resourceId: [], clientId: [], subsidiaryId: [] };

        this.filterCriterionExposedData.next(this.filterCriterion);
    }
}