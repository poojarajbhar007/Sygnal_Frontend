import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { delay, finalize, map, switchMap, tap } from 'rxjs/operators';
import { PermissionList } from '../../../../shared/models/PermissionList.model';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { LookupDetails } from '../models/lookup.model';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { from } from 'rxjs';
import { CustomValidators } from '../../../../shared/services/validators/custom-validators';
import { IncidentStatus } from './constants';
import { MatDialog } from '@angular/material/dialog';
import { ChangeStatusDialogComponent } from './change-status-dialog/change-status-dialog.component';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';

@Component({
    selector: 'incidents-create',
    templateUrl: './incidents-create.component.html'
})

export class IncidentsCreateComponent implements OnInit {

    public isViewMode: boolean = false;
    public incidentId: number;
    private formControlNames = ['incidentTypeId'];
    public incidentForm: UntypedFormGroup;
    public incidentPrimaryForm: UntypedFormGroup;
    public incidentTypes: LookupDetails[];
    public clientList: LookupDetails[];
    public employeeList: LookupDetails[];
    public subsidiaryList: LookupDetails[];
    public headerStatusList: LookupDetails[];
    public formAnswerDetailsId: number = 0;
    public primaryFormId: number = 0;
    public primaryFormDetailId: number = 0;
    public isSaveClicked: boolean = false;
    public isIncidentClosed: boolean = false;
    public headerStatusId: number = 0;
    public changeStatusAllowed: boolean = false;
    private languageFileObject: any;
    @ViewChild('multiselect') public multiselect: MultiSelectComponent;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configService: Configuration, private blockUIService: UILoaderService, 
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private configs: Configuration, private fb: UntypedFormBuilder, private confirmationDialog: MatDialog
    ) {
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {
            this.primaryFormId = this.primaryFormId ? this.primaryFormId : (params['formId'] ? params['formId'] : 0);
            this.incidentId = params['incidentId'];
        })

        this.getReferenceData();

        this.incidentPrimaryForm = new UntypedFormGroup({});
        this.incidentForm = this.fb.group({
            //incidentTypeId: ['', CustomValidators.invalidValueValidator],
            incidentAssociatedSubsidiaries: new UntypedFormControl('', Validators.required)
            //,incidentAssociatedClients: new FormControl(''),
            //incidentAssociatedEmployees: new FormControl('')
        });

        if (this.incidentId) {
            this.isViewMode = true;
            this.changeFormEnableStatus();
        }

        this.loadIncidentDetails();
        this.handlePermission();
    }

    getReferenceData() {
        var incidentRefData = this.route.snapshot.data['referenceData']['returnObject'];
        if (incidentRefData && incidentRefData !== null) {

            this.headerStatusList = _.sortBy(_.where(incidentRefData, { typeId: ReferenceDataTypes.INCIDENT_HEADER_STATUS }) as IReferenceData[], 'name');
        }
    }

    ngAfterViewInit() {
        const contains = value => s => s.name.toLowerCase().indexOf(value?.toLowerCase()) !== -1;

        this.multiselect.filterChange.bind(
            switchMap(value => from([this.subsidiaryList]).pipe(
                tap(() => this.multiselect.loading = true),
                delay(1000),
                map((data: any) => data.filter(contains(value)))
            ))
        )
            .subscribe(x => {
                this.multiselect.loading = false;
            });
    }

    public isItemSelected(itemValue: string, controlName: string): boolean {
        if (this.incidentForm.get(controlName).value)
            return this.incidentForm.get(controlName).value?.some(item => item.referenceId === itemValue);
        else
            return null;
    }

    bindInitialFormData(incidentDetails: any) {
        //this.incidentForm.get('incidentTypeId').patchValue(0);
        if (incidentDetails) {
            if (incidentDetails.dynamicFormId) {
                this.primaryFormDetailId = incidentDetails.dynamicFormDetailId;
                this.primaryFormId = incidentDetails.dynamicFormId;
                this.incidentForm.patchValue(incidentDetails);
                this.headerStatusId = incidentDetails.headerStatusId;
                if (incidentDetails.headerStatusId == IncidentStatus.Closed) {
                    this.isIncidentClosed = true;
                    this.isViewMode = true;
                    this.changeFormEnableStatus();
                }

            }
        }
    }

    loadIncidentDetails() {

        this.blockUIService.startBlockUILoader();

        const url = this.configs.incidentsController + "GetIncidentDetails";
        var params: any = {
            id: this.incidentId == null ? 0 : this.incidentId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.clientList = data.returnObject.clients;
                            this.employeeList = data.returnObject.employees;
                            this.subsidiaryList = data.returnObject.subsidiaries;
                            this.incidentTypes = data.returnObject.incidentTypes;
                            this.bindInitialFormData(data.returnObject.savedIncidentDetails);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    bindDataToBeSaved(saveData: any, isSubmitted: boolean) {
        let saveDataObj = {};
        saveData['id'] = this.incidentId;
        saveDataObj = saveData;

        const dynamicFormData = this.formHandlerService.refineFormData(this.incidentPrimaryForm.getRawValue());

        dynamicFormData['id'] = this.primaryFormDetailId;
        saveDataObj['dynamicFormResponse'] = dynamicFormData;

        return saveDataObj;
    }

    saveIncidentDetails(isSubmitted: boolean) {
        this.isSaveClicked = true;

        this.formHandlerService.formValidation(this.incidentForm);
        if (this.incidentForm.valid && this.incidentPrimaryForm.valid) {

            this.blockUIService.startBlockUILoader();
            var formData = this.incidentForm.getRawValue();

            var dataToBeSaved = this.bindDataToBeSaved(formData, isSubmitted);

            const url = this.configs.incidentsController;
            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;

                    if (data !== null) {
                        if (!data.isError) {
                            if (!_.isEmpty(data.returnObject)) {
                                this.notificationService.sucess();

                                if (!this.incidentId) {
                                    this.incidentId = data.returnObject.id;
                                    this.primaryFormDetailId = data.returnObject.dynamicFormDetailId;
                                    this.primaryFormId = data.returnObject.dynamicFormId;

                                    this.navigateToRoute(true);
                                }
                            }
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });
        } 
        else{
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.Incidents.Create.MissingMandatoryFields);
        }
        this.formValidation(this.incidentPrimaryForm);
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    changeFormEnableStatus() {
        if (this.isViewMode) {
            this.incidentForm.disable();
            this.incidentPrimaryForm.disable();
        }
        else {
            this.incidentForm.enable();
            this.incidentPrimaryForm.enable();
        }
    }

    navigateToRoute(isReRoute?: boolean) {
        if (isReRoute)
            this.router.navigate(['./dashboard/incidents/add', { incidentId: this.incidentId }]);
        else
            this.router.navigate(['./dashboard/incidents']);

    }

    changeStatus() {

        if (this.incidentId > 0) {
            const dialogRef = this.confirmationDialog.open(ChangeStatusDialogComponent,{
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            });
            dialogRef.componentInstance.headerId = this.incidentId;
            dialogRef.componentInstance.headerStatusList = this.headerStatusList;
            dialogRef.componentInstance.selectedStatus = this.headerStatusId;
            dialogRef.disableClose = true;
            dialogRef.afterClosed().subscribe(result => {
                this.headerStatusId = dialogRef.componentInstance.selectedStatus;
                if (this.headerStatusId == IncidentStatus.Closed) {
                    this.isIncidentClosed = true;
                    this.isViewMode = true;
                    this.changeFormEnableStatus();
                }
                else {
                    this.isIncidentClosed = false;
                }
            });

        }
    }

    handlePermission() {

        this.permissionsService.hasPermission(PermissionList.IncidentHeaderStatusChange).then((success) => {
            if (!success) {
                this.changeStatusAllowed = true;
            }
            else
                this.changeStatusAllowed = true;
        })
    }
}