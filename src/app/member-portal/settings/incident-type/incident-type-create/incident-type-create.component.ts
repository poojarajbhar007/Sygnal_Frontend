import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import * as _ from 'underscore';
import { finalize } from 'rxjs/operators';

@Component({
    selector: 'app-incident-type-create',
    templateUrl: './incident-type-create.component.html',
    styleUrls: ['incident-type-create.component.scss']
})

export class IncidentTypeCreateComponent { 
    private formControlNames = ['name', 'isActive'];
    public incidentTypeForm: UntypedFormGroup;
    public isViewMode: string = 'false';
    public incidentTypeId: number;
    private languageFile: any;
    public formHeading: string;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {

        this.initializeFormControls();

        this.route.params.subscribe(params => {
            this.incidentTypeId = params['incidentTypeId'];
            this.isViewMode = params['isView'];
            
            if (!_.isEmpty(this.incidentTypeId)) {               
                this.loadIncidentTypeDetails();
            }
            this.formHeading = this.incidentTypeId ? this.languageFile.default.App.Dashboard.IncidentType.EditIncidentType : this.languageFile.default.App.Dashboard.IncidentType.CreateIncidentType;
        })

        if (this.isViewMode == 'true')
            this.incidentTypeForm.disable();
    }

    private initializeFormControls() {

        this.incidentTypeForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName == 'isActive')
                this.incidentTypeForm.addControl(controlName, new UntypedFormControl(true, [Validators.required]));
            else
                this.incidentTypeForm.addControl(controlName, new UntypedFormControl('', [Validators.required]));
        }, this);
        
    }
   
    loadIncidentTypeDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.incidentBuilderController + 'GetIncidentType';

        var params: any = { id: this.incidentTypeId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindSavedData(data.returnObject);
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

    bindSavedData(data: any) {
        this.incidentTypeForm.patchValue(data);
    }

    saveIncidentType() {
        this.formHandlerService.formValidation(this.incidentTypeForm);

        if (this.incidentTypeForm.valid) {

            var saveObj = this.incidentTypeForm.getRawValue();
            saveObj['id'] = this.incidentTypeId == null ? 0 : Number(this.incidentTypeId);
            const url = this.configs.incidentBuilderController;
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            if (this.incidentTypeId == null) {
                                this.incidentTypeId = data.returnObject.id;
                                this.navigateToRoute(true);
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
    }

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/settings/incident-type/add', { incidentTypeId: this.incidentTypeId, isView: false }]);
        else
            this.router.navigate(['./dashboard/settings/incident-type']);
    }

}


