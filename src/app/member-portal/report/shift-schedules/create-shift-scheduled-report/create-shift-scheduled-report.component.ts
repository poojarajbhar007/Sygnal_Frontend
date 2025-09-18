import { Component, Inject, OnInit } from "@angular/core";
import { UntypedFormGroup, UntypedFormBuilder, UntypedFormControl, Validators } from "@angular/forms";
import { State } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
import { UILoaderService } from "../../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../../shared/utilities/configuration";
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import { FiltrationCategory } from '../../../roster/roster-view/base-components/scheduler/constants';
import moment from 'moment';
import { StorageHandlerService } from "../../../../../shared/services/global/storagehandler.service";
import { ClientTypes, Constants } from '../../../../../shared/constants/constant'
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { LookupDetails } from "src/shared/models/lookup-model-general";
import { FormHandlerService } from "src/shared/services/global/form-handler.service";

@Component({
    selector: 'app-shift-scheduled-report',
    templateUrl: './create-shift-scheduled-report.component.html'
})
export class CreateShiftSchedulesComponent implements OnInit {
    private submitCallback;

    public filtrationFormGroup: UntypedFormGroup;
    languageFile: any;
    public eventSchuleDetails: any;
    public state: State;
    public maxDate: any;
    public minDate: any;
    public isAllChecked: boolean;
    public clientList: any[] = [];
    public resourceList: any[] = [];
    public subsidiryList: any[] = [];
    public filterCriterion: any = { resourceDetails: [], clientDetails: [], subsidiaryDetails: [], shiftFilteringStatus: [], resourceFilteringStatus: [] };
    public shiftStatusList: any[] = [];
    public isPrivate = false;
    public clientType = ClientTypes;
    
    public clientTypes: any[] = [];
    public clientTypeCategory: any[] = [];
    
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    isFilterHeaderPanelExpanded: boolean;

    constructor(private configs: Configuration
        , private blockUIService: UILoaderService,
        private paginationService: PaginationConfigService,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService,
        private formBuilder: UntypedFormBuilder,
        private configService: Configuration,
        private storageService: StorageHandlerService,
        public _dialogRef: MatDialogRef<CreateShiftSchedulesComponent>,
        private formsHandler: FormHandlerService,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.shiftStatusList = [{ text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.ApprovedStatusLabel, id: 13 },
        { text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.UnApprovedStatusLabel, id: 8 }, { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.UnClockedOutStatusLabel, id: 7 },
        { text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.AwaitingAcceptanceStatusLabel, id: 4 }, { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.AcceptedStatusLabel, id: 5 },
        { text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.RejectedStatusLabel, id: 6 },
        { text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.UnpublishedStatusLabel, id: 12 },
        { text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.DraftStatusLabel, id: 10 },
        { text: this.languageFile.default.App.Dashboard.Roster.ShiftScheduledReport.CancelledShiftStatusLabel, id: 49 }];
        this.submitCallback = data.submitCallback;
    }
    public ngOnInit(): void {
        this.loadInitialData();
        this.filtrationFormGroup = this.formBuilder.group({
            clientTypeId: new UntypedFormControl('', Validators.required),
            clientCategories: new UntypedFormControl(),
            subsidiaryDetails: new UntypedFormControl('', [Validators.required]),
            startDate: new UntypedFormControl('', Validators.required),
            endDate: new UntypedFormControl('', Validators.required),
            shiftFilteringStatus: new UntypedFormControl('')
        });


        this.filtrationFormGroup.get('startDate').valueChanges.subscribe((value) => {
            this.minDate = value;
        })

        this.filtrationFormGroup.get('endDate').valueChanges.subscribe((value) => {
            this.maxDate = value;            
        })

        this.clientTypeCategory = this.data.clientTypeCategory;
    }

    conditionalTemplateDisplay(dataItem: any) {
        return dataItem.eventScheduleClientApprovedBillingDetails?.length > 0;
    }

    conditionalSegmentWiseQuantityTemplateDisplay(dataItem: any) {
        return dataItem.eventScheduleSlotWiseQuantityDetails?.length > 0;
    }

    public setStorage() {
        const rosterSearched = { filtrationFormGroupValues: this.filtrationFormGroup.getRawValue(), state: this.state };
        this.storageService.setSessionStorage('rosterReviewSearch', JSON.stringify(rosterSearched));
    }
    public resetFiltrationParams() {
        this.filtrationFormGroup.get('startDate').patchValue(null);
        this.filtrationFormGroup.get('endDate').patchValue(null);
        this.filtrationFormGroup.get('clientTypeId').setValue([-1]);
        this.filtrationFormGroup.get('clientCategories').setValue([-1]);
        this.filtrationFormGroup.get('subsidiaryDetails').setValue(this.subsidiryList);
        this.filtrationFormGroup.get('shiftFilteringStatus').setValue(this.shiftStatusList);

    }
    public conditionalSplitShiftTemplateDisplay(dataItem: any) {
        return dataItem.splitShiftDetails?.length > 0;
    }
    download() {
        if (this.filtrationFormGroup.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.backgroundTaskController + 'DownloadShiftScheduledReport';
            const Resource: [] = this.filtrationFormGroup.get('shiftFilteringStatus').value?.map(m => m.id);
            const ShiftFilteringStatusData: number[] = [];
            const ResourcesFilteringStatusData: number[] = [];

            if (Resource.length === this.shiftStatusList.length) {
                ShiftFilteringStatusData.push(-1);
                ResourcesFilteringStatusData.push(-1);
            }
            else {
                if (Resource.filter((res) => res == 13).length > 0) {
                    ShiftFilteringStatusData.push(13);
                }
                if (Resource.filter((res) => res == 8).length > 0) {
                    ShiftFilteringStatusData.push(8);
                }
                if (Resource.filter((res) => res == 10).length > 0) {
                    ShiftFilteringStatusData.push(10);
                }
                if (Resource.filter((res) => res == 12).length > 0) {
                    ShiftFilteringStatusData.push(12);
                }
                if (Resource.filter((res) => res == 49).length > 0) {
                    ShiftFilteringStatusData.push(49);
                }
                if (Resource.filter((res) => res == 7).length > 0) {
                    ResourcesFilteringStatusData.push(7);
                }
                if (Resource.filter((res) => res == 4).length > 0) {
                    ResourcesFilteringStatusData.push(4);
                }
                if (Resource.filter((res) => res == 5).length > 0) {
                    ResourcesFilteringStatusData.push(5);
                }
                if (Resource.filter((res) => res == 6).length > 0) {
                    ResourcesFilteringStatusData.push(6);
                }

            }
            const params: any = {
                ClientTypeId: this.filtrationFormGroup.get('clientTypeId').value,
                ClientTypeCategoryId: this.filtrationFormGroup.get('clientCategories').value,
                FromDate: moment(this.filtrationFormGroup.get('startDate').value).utcOffset(0, true).format(),
                ToDate: moment(this.filtrationFormGroup.get('endDate').value).utcOffset(0, true).format(),
                SubsidiaryDetails: this.filtrationFormGroup.get('subsidiaryDetails').value.length === this.subsidiryList.length ? [-1] :this.filtrationFormGroup.get('subsidiaryDetails').value?.map(c => c.subsidiaryId),
                ShiftFilteringStatus: ShiftFilteringStatusData,
                ResourceFilteringStatus: ResourcesFilteringStatusData,
            };
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!!this.submitCallback) {
                            this.submitCallback(true);
                        }
                        this._dialogRef.close();
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        } else {
            this.formsHandler.formValidation(this.filtrationFormGroup);
        }
    }

    loadInitialData() {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.shiftDetailsController +
            this.configService.getShiftDetailsfiltrationData;
        var params: any = {
            ShiftScheduledFilterCriterion: { IsAllSubsidiaries: true }
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.clientTypes = response.clientTypeDetails;
                            this.subsidiryList = response.eventSubsidiaryDetails;
                            this.filtrationFormGroup.get('subsidiaryDetails').setValue(this.subsidiryList);
                            this.filtrationFormGroup.get('shiftFilteringStatus').setValue(this.shiftStatusList);
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    handleClientCategory(value)
    {
        if(value.value == ClientTypes.private)
        {
            this.isPrivate = true;      
            this.filtrationFormGroup.get('clientCategories').setValidators([Validators.required]);
        }else{
            this.isPrivate = false;
            this.filtrationFormGroup.get('clientCategories').clearValidators();
            this.filtrationFormGroup.controls.clientCategories.reset();
        }   
    }
}