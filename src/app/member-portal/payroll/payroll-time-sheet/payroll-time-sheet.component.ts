import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { DataStateChangeEvent, GridDataResult, PageChangeEvent, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { ActivatedRoute } from '@angular/router';
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import { MatDialog } from '@angular/material/dialog';
import { PayrollTimeSheetTimeZoneDialogComponent } from './payroll-time-sheet-time-zone-dialog/payroll-time-sheet-time-zone-dialog.component';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { Constants } from 'src/shared/constants/constant';
import moment from 'moment';


@Component({
    selector: 'app-payroll-time-sheet',
    templateUrl: './payroll-time-sheet.component.html'
})

export class PayrollTimeSheetComponent extends FormHandlerService {

    public data: any;

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;

    public formGroup: FormGroup;

    public users = [];
    public subsidiaries = [];
    public timeZones = [];
    public minDate;
    public maxDate;

    public isUserAllSelected = false;
    public isEmployeeAllSelected = false;
    public isSubsidiaryAllSelected = false;
    public isEmployedSubsidiaryAllSelected = false;
    public isFilterHeaderPanelExpanded: boolean = false;
    public clientTypes: LookupDetails[];
    private languageFileObject: any;

    constructor(private route: ActivatedRoute
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public datepipe: DatePipe
        , public fb: FormBuilder
        , private dowloadDialog: MatDialog) {
        super()
        this.languageFileObject = configService.languageFileObject;
        this.minDate = new Date(configService.configFileObject.default.KendoDatePickerConfig.MinDate);
        this.paginationConfig = this.paginationService.updatePagination();
        this.subsidiaries = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[];
        this.subsidiaries.map(a => a.value = Number(a.value));
        this.timeZones = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.TIME_ZONE }) as IReferenceData[];
        this.timeZones.map(a => a.value = Number(a.value));
        this.clientTypes = _.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_TYPES }) as IReferenceData[], 'name');
        this.createForm();
        this.retrieveResourses();
    }

    createForm() {
        this.formGroup = this.fb.group({
            clientTypeId: new FormControl('0', [Validators.required]),
            users: new FormControl(),
            subsidiaries: new FormControl(),
            employedSubsidiaries: new FormControl(),
            employees: new FormControl(),
            fromDate: new FormControl('', [Validators.required]),
            toDate: new FormControl('', [Validators.required]),
            pageId: 1,
            pageSize: this.state.take
        });

        this.formGroup.controls['fromDate'].valueChanges.subscribe(value => {
            this.minDate = value;
        });

        this.formGroup.controls['toDate'].valueChanges.subscribe(value => {
            this.maxDate = value;
        });
    }

    retrieveResourses() {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.payrollTimeSheetController + 'GetResources';
        this._dataService.getAllByGet<any>(url, {})
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.users = [...data.returnObject];
                    }
                    else { this.notificationService.error(data.messages[0].description); }
                }
            }, error => () => { console.log('error'); this.notificationService.error(null); });
    }

    retrieve() {
        if (this.formGroup.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.payrollTimeSheetController;
            const params = { ...this.formGroup.getRawValue(), ...this.state };
            params['fromDate'] = moment(params['fromDate']).utcOffset(0, true).format();
            params['toDate'] = moment(params['toDate']).utcOffset(0, true).format();
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.data = data.returnObject;
                            this.bindData();
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
        else this.formValidation(this.formGroup);
    }

    bindData() {
        this.data.results.map(a => {
            a.startDate = this.datepipe.transform(new Date(a.startDate), Constants.DATE_FMT);
            a.endDate = this.datepipe.transform(new Date(a.endDate), Constants.DATE_FMT);
        });
        const prevState = _lodash.cloneDeep(this.state);
        this.state.skip = this.paginationService.state.skip;
        this.gridData = process(this.data.results, this.state);
        this.gridData.total = this.data.rowCount;
        this.state = prevState;
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.data.results, this.state);
        //this.gridData.total = this.data.rowCount;
    }

    public pageChange(event: PageChangeEvent): void {
        let pageId = 1;
        this.state.take = event.take;
        this.state.skip = event.skip;
        if (event.skip !== 0) { pageId = (event.skip / event.take) + 1; }
        this.formGroup.get('pageId').patchValue(pageId);
        this.formGroup.get('pageSize').patchValue(this.state.take);
        this.retrieve();
    }

    download() {
        if (this.formGroup.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.backgroundTaskController + 'DownloadPayrollTimeSheet';
            const params = { ...this.formGroup.getRawValue(), ...this.state };
            params['fromDate'] = moment(params['fromDate']).utcOffset(0, true).format();
            params['toDate'] = moment(params['toDate']).utcOffset(0, true).format();
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.data = data.returnObject;
                            this.bindData();
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
        else this.formValidation(this.formGroup);
    }

    openDialog() {
        if (this.formGroup.valid) {
            const dialogRef = this.dowloadDialog.open(PayrollTimeSheetTimeZoneDialogComponent, { data: { 'formGroup': this.formGroup, 'timeZones': this.timeZones, 'state': this.state },             width: '800px',
            height: '100%',
            position: { right: '0', top: '0' } });

            dialogRef.componentInstance.onAdd.subscribe((result) => {
                dialogRef.close();
            });

        } else this.formValidation(this.formGroup);
    }

   

    public isUserSelected(value: number): boolean {
        const values = this.formGroup.get('users').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleUserSelection(event): void {
        this.isUserAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.users.map(a => a.userId);
            this.formGroup.get('users').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('users').setValue(null);
        }
    }

    toggleUserSingleSelection(event): void {
        const selected = this.formGroup.get('users').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isUserAllSelected = (selectedLength === this.users.length);
    }

    public isEmployeeSelected(value: number): boolean {
        const values = this.formGroup.get('employees').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleEmployeeSelection(event): void {
        this.isEmployeeAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.users.map(a => a.userId);
            this.formGroup.get('employees').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('employees').setValue(null);
        }
    }

    toggleEmployeeSingleSelection(event): void {
        const selected = this.formGroup.get('employees').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isEmployeeAllSelected = (selectedLength === this.users.length);
    }

    public isSubsidiarySelected(value: number): boolean {
        const values = this.formGroup.get('subsidiaries').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleSubsidiarySelection(event): void {
        this.isSubsidiaryAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.subsidiaries.map(a => a.value);
            this.formGroup.get('subsidiaries').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('subsidiaries').setValue(null);
        }
    }

    toggleSubsidiarySingleSelection(event): void {
        const selected = this.formGroup.get('subsidiaries').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isSubsidiaryAllSelected = (selectedLength === this.subsidiaries.length);
    }

    public isEmployedSubsidiarySelected(value: number): boolean {
        const values = this.formGroup.get('employedSubsidiaries').value;
        if (values !== undefined && values !== null)
            return values.some(item => item === value);
        else return false;
    }

    public toggleEmployedSubsidiarySelection(event): void {
        this.isEmployedSubsidiaryAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAllUsers = this.subsidiaries.map(a => a.value);
            this.formGroup.get('employedSubsidiaries').setValue(selectAllUsers);
        }
        else {
            this.formGroup.get('employedSubsidiaries').setValue(null);
        }
    }

    toggleEmployedSubsidiarySingleSelection(event): void {
        const selected = this.formGroup.get('employedSubsidiaries').value;
        let selectedLength = 0;
        if (selected !== null) selectedLength = selectedLength + selected.length;
        selectedLength = selectedLength + ((event.target.checked) ? 1 : (-1));
        this.isEmployedSubsidiaryAllSelected = (selectedLength === this.subsidiaries.length);
    }

    clientTypeChange(event){

    }

    onSliderEvent() {
        this.isFilterHeaderPanelExpanded = !this.isFilterHeaderPanelExpanded;
    }

}