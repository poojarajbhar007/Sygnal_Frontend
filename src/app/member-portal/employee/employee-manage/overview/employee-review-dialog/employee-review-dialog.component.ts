import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { IReferenceData, ReferenceDataTypes } from '../../../../../../shared/models/reference-data.model';
import { LookupDetails } from '../../../../../../shared/models/lookup-model-general';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';

@Component({
    selector: 'app-employee-review-dialog-component',
    templateUrl: './employee-review-dialog.component.html',
    styleUrls: ['./employee-review-dialog.component.scss']
})
export class EmployeeReviewDialogComponent implements OnInit {

    public employeeId: any;
    public employeeReviewForm: UntypedFormGroup;

    public employeeReviewStatusList: LookupDetails[];
    private formControlNames = ['reviewStatusId'];

    constructor(public dialog: MatDialogRef<EmployeeReviewDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, private formsHandler: FormHandlerService) {

    }
    ngOnInit(): void {
        this.intializeComponents();
        this.getReviewData();
    }

    intializeComponents() {

        this.employeeReviewForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            this.employeeReviewForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
        }, this);
    }

    getReviewData() {

        this.blockUIService.startBlockUILoader();
        const endpointUrl: string = this.configService.restServerURL + this.configService.referenceData;

        this._dataService.getAllByGetWithJson<any>(endpointUrl, [{ TypeId: ReferenceDataTypes.EMPLOYEEREVIEW }])
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {

                    if (!data.isError && data.returnObject !== null) {

                        this.employeeReviewStatusList = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.EMPLOYEEREVIEW }) as IReferenceData[], 'name');
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    reviewEmployee() {

        if (this.employeeReviewForm.valid) {

            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.employeeController + 'ReviewEmployee';

            const params = {
                EmployeeId: Number(this.employeeId),
                ReviewStatusId: Number(this.employeeReviewForm.get('reviewStatusId').value)
            };

            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.notificationService.sucess();
                            this.dialog.close();
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); this.dialog.close();});

        }
        else {
            this.formsHandler.formValidation(this.employeeReviewForm);
        }
    }



}

