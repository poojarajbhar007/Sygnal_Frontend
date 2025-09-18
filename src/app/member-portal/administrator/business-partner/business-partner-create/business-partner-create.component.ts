import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Subsidiary } from '../models/subsidiary';
import { finalize } from 'rxjs/operators';
import { Location } from '@angular/common';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';

@Component({
  selector: 'app-business-partner-create',
  templateUrl: './business-partner-create.component.html',
  styleUrls: ['./business-partner-create.component.scss']
})
export class BusinessPartnerCreateComponent implements OnInit {
    public form: FormGroup;
    public isViewMode = false;
    public subsidiaryList: Array<Subsidiary> = [];
    public refList: any;
    public id: number;

    constructor(private route: ActivatedRoute
        , private _dataService: DataService
        , private configs: Configuration
        , private blockUIService: UILoaderService
        , private notificationService: NotificationHandlerService
        , private router: Router
        , private location: Location
        , private formsHandler: FormHandlerService
    ) {
        this.route.params.subscribe(params => {
            this.id = params['id'];            
            this.isViewMode = this.route.snapshot.params['isViewMode'] === undefined ? false : this.route.snapshot.params['isViewMode'] === 'false' ? false : true;
        });
    }        
    

    ngOnInit(): void {
        this.getReferenceData();
        this.initForm();
        if (this.id != null && this.id != undefined) {
            this.isViewMode = true;
            this.form.disable();
        }
        this.loadDetails();        
    }

    loadDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.businessPartnerController + "GetDetails";
        var params: any = {
            id: this.id == null ? 0 : this.id
        };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindFormData(data.returnObject);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                this.notificationService.error(null);
            });
    }

    bindFormData(object: any) {
        this.form.get('id').patchValue(object.id);
        this.form.get('name').patchValue(object.name);
        this.form.get('subsidiaries').patchValue(object.subsidiaries);
    }

    initForm() {
        this.form = new FormGroup({
            id: new FormControl(''),
            name: new FormControl('', Validators.required),
            subsidiaries: new FormControl('', Validators.required)
        });
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/business-partner']);
    }

    save() {
        if (this.form.valid) {
            this.blockUIService.startBlockUILoader();
            const model = this.form.getRawValue();
            let saveObj = this.dataTobeSave(model);
            const url = this.configs.businessPartnerController + "Save";
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            if (this.id == null && this.id == undefined) {
                                const urllist = this.router.url.split(';');
                                const url = this.router.createUrlTree([urllist[0], { id: Number(data.returnObject) }]).toString();
                                this.location.go(url.toString());
                                this.isViewMode = false;
                                this.id = Number(data.returnObject);
                                this.form.get('id').patchValue(data.returnObject);
                            }
                            this.notificationService.sucess(null);                            
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                    error => () => {
                        this.notificationService.error(null);
                    });
        }
        else {
            this.formsHandler.formValidation(this.form);  
        }
    }

    dataTobeSave(model: any) {
        let obj = {};
        obj = model;
        obj['id'] = model.id != "" && model.id != null && model.id != undefined ? model.id : 0;
        
        return obj;
    }

    edit() {
        this.isViewMode = false;
        this.form.enable();
    }

    getReferenceData() {
        var refData = this.route.snapshot.data['referenceData']['returnObject'];
        if (refData !== null) {
            this.refList = _.sortBy(_.where(refData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[], 'name');
            this.bindSubsidiaryList();
        }
    }

    public isSubsidiarySelected(id: number): boolean {
        if (this.form.get('subsidiaries').value)
            return this.form.get('subsidiaries').value?.some(item => item.subsidiaryId === id);
        else
            return null;
    }

    bindSubsidiaryList() {
        const crntData = this;
        if (this.refList !== null && this.refList !== undefined) {
            this.refList.forEach(function (arrayItem) {
                const obj = new Subsidiary();
                obj.subsidiaryId = +arrayItem.value;
                obj.name = arrayItem.name;
                crntData.subsidiaryList.push(obj);
            });
        }
    }

}
