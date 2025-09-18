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
import { RosterViewDownloadDialogComponent } from '../../../report/roster/roster-view-download-dialog/roster-view-download-dialog.component';

@Component({
    selector: 'roster-view-client-view',
    templateUrl: './roster-view-client.component.html',
    styleUrls: ['./roster-view-client.component.scss']
})

export class RosterViewClientComponent  extends FormHandlerService{

    public rosterViewFormGroup: UntypedFormGroup;
    public clientList: any[];
    public originalClientList: any[];
    public groupingId: number;
    public filterCriterionExposedData: Subject<any> = new Subject();
    public totalNoOfRecords: Subject<number> = new Subject();
    public filterCriterion: any = { groupingId: [-1], clientId: [-1], subsidiaryId: [-1] };

    constructor(private route: ActivatedRoute, private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private formHandlerService: FormHandlerService, private formBuilder: UntypedFormBuilder,
        private rosterDialogComponent: MatDialog, private paginationService: PaginationConfigService,
        private notificationService: NotificationHandlerService, private _dataService: DataService,
        private dowloadDialog: MatDialog
    ) 
    {
        super()
    }

    public ngOnInit(): void {

        this.rosterViewFormGroup = new UntypedFormGroup({});
        this.rosterViewFormGroup.addControl('resourceId', new UntypedFormControl([-1]));

        this.loadInitialData();       
    }

    openDialog() {
        if (this.rosterViewFormGroup.valid) {
            const dialogRef = this.dowloadDialog.open(RosterViewDownloadDialogComponent, { data: { 'formGroupValues': this.rosterViewFormGroup.getRawValue()}, maxWidth: '800px' });
            dialogRef.componentInstance.dialogType = 2;
            dialogRef.componentInstance.onAdd.subscribe((result) => {
                dialogRef.close();
            });

        } else this.formValidation(this.rosterViewFormGroup);
    }

    clientChangeEvent(data: any) {
        let rosterGroup = this.rosterViewFormGroup.getRawValue();
    }

    clientDisplayFn(value: any) {
        return value && typeof value === 'object' ? value.userName : value;
    }

    getSelectedClient(data: any) {
        this.groupingId = data.option.value.userId;
    }

    loadInitialData() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "GetRosterFiltrationDetails";
        var params: any = {
            dataExposureCriterion: { isClientReferencedDataOn: true, isResourceReferencedDataOn: false, isSubsidiaryReferencedDataOn: true }
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.originalClientList = response.clientDetails;
                            this.totalNoOfRecords.next(this.originalClientList ? this.originalClientList.length : 0);
                            this.originalClientList.unshift({ userName: FiltrationCategory.all, userId: -1 });
                            this.clientList = this.originalClientList;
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

            let filteredValueClientDetails = _.filter(filteredValues['resourceId'], function (option) {
                return option === -1;
            });

            if (filteredValueClientDetails && filteredValueClientDetails.length > 0) {
                filteredValues['resourceId'] = [];
            }           
        }
        filteredValues['clientId'] = [];
        filteredValues['subsidiaryId'] = [];
        filteredValues['clientTypeId'] = [];
        this.filterCriterionExposedData.next(filteredValues);
    }

    resetFiltrationParams() {
        this.rosterViewFormGroup.get('resourceId').setValue([-1]);
        //this.rosterViewFormGroup.get('clientId').setValue([-1]);
        this.filterCriterion = { resourceId: [], clientId: [], subsidiaryId: [] };

        this.filterCriterionExposedData.next(this.filterCriterion);
    }
}